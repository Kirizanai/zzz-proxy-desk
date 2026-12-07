'use strict';
/**
 * "Pasar builds al celular": the PC shows a QR code and the Android app downloads the saved builds over
 * the home Wi-Fi, through the phone-mode server.
 *
 * The QR code carries the PC's addresses, a one-time token and a 256-bit key:
 *   zzzscore:pc?v=1&a=192.168.1.5:8765,100.70.1.2:8765&t=<token>&k=<key>
 * The phone asks for GET /api/transfer/<token>; the answer is the builds encrypted with AES-256-GCM under
 * that key (the token is the associated data):
 *   ZZT1.<iv>.<ciphertext + tag>            (base64url, no padding)
 * The key never travels over the network, so the plain-HTTP connection reveals nothing and a forged
 * answer fails the tag check. A session lasts 5 minutes, serves one download and ends after
 * MAX_BAD wrong tokens.
 */
const crypto = require('crypto');

const TTL_MS = 5 * 60 * 1000;
const MAX_BAD = 10;
const MAX_ADDRESSES = 4;
const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** QR text for these addresses ("ip:port"), token and key. */
function qrText(addresses, token, key) {
  return `zzzscore:pc?v=1&a=${addresses.slice(0, MAX_ADDRESSES).join(',')}&t=${token}&k=${b64url(key)}`;
}

function encrypt(plain, key, token) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  c.setAAD(Buffer.from(token, 'ascii'));
  const body = Buffer.concat([c.update(Buffer.from(plain, 'utf8')), c.final(), c.getAuthTag()]);
  return `ZZT1.${b64url(iv)}.${b64url(body)}`;
}

/** Reverse of encrypt (tests and tools). Throws on a wrong key, token or altered data. */
function decrypt(text, key, token) {
  const m = /^ZZT1\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(text));
  if (!m) throw new Error('format');
  const iv = Buffer.from(m[1], 'base64url');
  const body = Buffer.from(m[2], 'base64url');
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAAD(Buffer.from(token, 'ascii'));
  d.setAuthTag(body.subarray(body.length - 16));
  return Buffer.concat([d.update(body.subarray(0, body.length - 16)), d.final()]).toString('utf8');
}

/**
 * exportBuilds(): the JSON text to send (built when the phone asks, so it is current).
 * onEnd(state, info): 'done' { count, ip, ua } | 'expired' | 'blocked' | 'cancelled'.
 */
function createTransfer({ exportBuilds, onEnd, ttlMs = TTL_MS, now = () => Date.now() }) {
  let session = null;

  function end(state, info = {}) {
    if (!session) return;
    clearTimeout(session.timer);
    session = null;
    try { onEnd?.(state, info); } catch (e) { console.error('transfer end', e); }
  }

  return {
    /** New session for these "ip:port" addresses; replaces any open one. Returns { text, expires }. */
    start(addresses) {
      if (session) end('cancelled');
      const token = b64url(crypto.randomBytes(16));
      const key = crypto.randomBytes(32);
      session = { token, key, expires: now() + ttlMs, bad: 0, timer: setTimeout(() => end('expired'), ttlMs) };
      session.timer.unref?.();
      return { text: qrText(addresses, token, key), expires: session.expires };
    },
    cancel() { end('cancelled'); },
    get active() { return !!session && now() < session.expires; },
    /**
     * Answer to GET /api/transfer/<token>: { status, body, after? }. `after` runs once the answer is sent.
     * `wrong` is true when an open session got a wrong token (the caller logs it).
     */
    serve(token, { ip = '', ua = '' } = {}) {
      if (!session || now() >= session.expires) { if (session) end('expired'); return { status: 404, body: 'expired' }; }
      const want = Buffer.from(session.token);
      const got = Buffer.from(String(token || ''));
      if (got.length !== want.length || !crypto.timingSafeEqual(want, got)) {
        if (++session.bad >= MAX_BAD) end('blocked');
        return { status: 404, body: 'expired', wrong: true };
      }
      if (session.used) return { status: 404, body: 'expired' };
      const plain = exportBuilds();
      let count = 0;
      try { count = JSON.parse(plain).builds.length; } catch { /* count is informative */ }
      const body = encrypt(plain, session.key, session.token);
      const done = { count, ip, ua };
      session.used = true;
      clearTimeout(session.timer);
      const s = session;
      return { status: 200, body, after: () => { if (session === s) end('done', done); } };
    },
  };
}

module.exports = { createTransfer, encrypt, decrypt, qrText, TTL_MS, MAX_BAD };
