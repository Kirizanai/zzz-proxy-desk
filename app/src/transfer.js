'use strict';
/**
 * The PC shows a QR code and Android downloads its saved data over a trusted local network.
 *
 * The QR code carries the PC's addresses, a one-time token and a 256-bit key:
 *   zzzscore:pc?v=1&a=192.168.1.5:8765,100.70.1.2:8765&t=<token>&k=<key>
 * The phone asks for GET /api/transfer/<token>; the answer is the builds encrypted with AES-256-GCM under
 * that key (the token is the associated data):
 *   ZZT1.<iv>.<ciphertext + tag>            (base64url, no padding)
 * A new Android client can request a separate device credential inside that encrypted response.
 * Subsequent downloads use mutual HMAC challenge-response and a fresh authenticated ciphertext.
 */
const crypto = require('crypto');

const TTL_MS = 5 * 60 * 1000;
const MAX_BAD = 10;
const MAX_ADDRESSES = 4;
const CHALLENGE_TTL_MS = 30_000;
const MAX_CHALLENGES = 64;
const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const randomToken = () => b64url(crypto.randomBytes(16));
const syncBinding = (...parts) => `ZZZ-SYNC1:${parts.join(':')}`;
const syncProof = (key, ...parts) => crypto.createHmac('sha256', key).update(syncBinding(...parts), 'ascii').digest('base64url');

function sameToken(want, got) {
  return typeof got === 'string' && got.length === want.length
    && crypto.timingSafeEqual(Buffer.from(want, 'ascii'), Buffer.from(got, 'ascii'));
}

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
function createTransfer({ exportBuilds, onEnd, getPairs = () => [], savePairs, ttlMs = TTL_MS, now = () => Date.now() }) {
  let session = null;
  const challenges = new Map();

  function createPair(ua) {
    const device = /^ZZZScore-Android\/[\w.]+ \(([\w .-]{1,80})\)/.exec(ua)?.[1] || '';
    const pair = { id: randomToken(), key: b64url(crypto.randomBytes(32)), device, pairedAt: new Date(now()).toISOString() };
    try {
      savePairs([...getPairs(), pair]);
      return pair;
    } catch (e) {
      console.error('transfer pairing could not be saved', e.code || e.name);
      return null;
    }
  }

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
      const token = randomToken();
      const key = crypto.randomBytes(32);
      session = { token, key, expires: now() + ttlMs, bad: 0, timer: setTimeout(() => end('expired'), ttlMs) };
      session.timer.unref?.();
      return { text: qrText(addresses, token, key), expires: session.expires };
    },
    cancel() { end('cancelled'); },
    get active() { return !!session && now() < session.expires; },
    get hasPairs() { return getPairs().length > 0; },
    listPairs() { return getPairs().map(({ id, device, pairedAt }) => ({ id, device, pairedAt })); },
    revokePair(id) {
      const pairs = getPairs();
      const remaining = pairs.filter((pair) => pair.id !== id);
      if (remaining.length === pairs.length) return false;
      savePairs(remaining);
      for (const key of challenges.keys()) if (key.startsWith(`${id}:`)) challenges.delete(key);
      return true;
    },
    /**
     * Answer to GET /api/transfer/<token>: { status, body, after? }. `after` runs once the answer is sent.
     * `wrong` is true when an open session got a wrong token (the caller logs it).
     */
    serve(token, { ip = '', ua = '', pairing = false } = {}) {
      if (!session || now() >= session.expires) { if (session) end('expired'); return { status: 404, body: 'expired' }; }
      if (!sameToken(session.token, token)) {
        if (++session.bad >= MAX_BAD) end('blocked');
        return { status: 404, body: 'expired', wrong: true };
      }
      if (session.used) return { status: 404, body: 'expired' };
      const plain = exportBuilds();
      let count = 0;
      try { count = JSON.parse(plain).builds.length; } catch { /* count is informative */ }
      const pair = pairing && savePairs ? createPair(ua) : null;
      const payload = pair ? `ZZP1.${pair.id}.${pair.key}\n${plain}` : plain;
      const body = encrypt(payload, session.key, session.token);
      const done = { count, ip, ua, paired: !!pair };
      session.used = true;
      clearTimeout(session.timer);
      const s = session;
      return { status: 200, body, after: () => { if (session === s) end('done', done); } };
    },
    serveSync(id, action, nonce, proof) {
      const refused = { status: 404, body: 'unpaired' };
      const pair = getPairs().find((row) => row.id === id);
      if (!pair || typeof pair.key !== 'string' || typeof proof !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(proof)) return refused;
      const key = Buffer.from(pair.key, 'base64url');
      if (key.length !== 32) return refused;
      const address = `${id}:${nonce}`;
      const t = now();
      const open = challenges.get(address);
      if (action === 'hello') {
        if (!sameToken(syncProof(key, 'hello', id, nonce), proof)) return refused;
        for (const [name, value] of challenges) if (t >= value.expires) challenges.delete(name);
        if (challenges.size >= MAX_CHALLENGES && !challenges.has(address)) return refused;
        const challenge = open && t < open.expires ? open : { nonce: randomToken(), expires: t + CHALLENGE_TTL_MS };
        challenges.set(address, challenge);
        return { status: 200, body: `ZZC1.${challenge.nonce}.${syncProof(key, 'challenge', id, nonce, challenge.nonce)}` };
      }
      if (action !== 'builds' || !open || t >= open.expires
        || !sameToken(syncProof(key, 'builds', id, nonce, open.nonce), proof)) return refused;
      challenges.delete(address);
      return { status: 200, body: encrypt(exportBuilds(), key, syncBinding('builds', id, nonce, open.nonce)) };
    },
  };
}

module.exports = { createTransfer, encrypt, decrypt, qrText, TTL_MS, MAX_BAD };
