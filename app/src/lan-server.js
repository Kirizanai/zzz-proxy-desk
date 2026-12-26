'use strict';
/**
 * Local-network server for one-time QR transfers and authenticated downloads by paired Android devices.
 * All other routes are refused.
 *
 * Network rules: it answers only on private home networks and Tailscale. A network that Windows marks as
 * Public (hotel, café, airport…) is ignored even if its addresses look private. Requests must also name
 * this PC in their Host header (blocks DNS-rebinding pages).
 */
const http = require('http');
const net = require('net');
const os = require('os');
const { execFile } = require('child_process');

// ---------------------------------------------------------------- which networks are trusted
// Windows network profiles: interfaces whose network is marked Public.
const profile = { publicIfaces: new Set(), known: process.platform !== 'win32', at: 0 };
let probe = defaultProbe;
let probing = null;
function defaultProbe() {
  if (process.platform !== 'win32') return Promise.resolve(new Set());
  return new Promise((resolve, reject) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      'Get-NetConnectionProfile | Select-Object InterfaceAlias,NetworkCategory | ConvertTo-Json -Compress'],
    { windowsHide: true, timeout: 10000 }, (err, stdout) => {
      if (err) return reject(err);
      let list; try { list = JSON.parse(stdout || '[]'); } catch (e) { return reject(e); }
      if (!Array.isArray(list)) list = [list];
      // NetworkCategory: 0 / "Public", 1 / "Private", 2 / "DomainAuthenticated"
      resolve(new Set(list.filter((p) => p && (p.NetworkCategory === 0 || p.NetworkCategory === 'Public')).map((p) => String(p.InterfaceAlias))));
    });
  });
}
async function refreshProfile(maxAgeMs = 120000) {
  if (Date.now() - profile.at < maxAgeMs) return profile;
  if (!probing) {
    probing = (async () => {
      try { profile.publicIfaces = await probe(); profile.known = true; } catch { profile.known = false; }
      profile.at = Date.now();
      return profile;
    })().finally(() => { probing = null; });
  }
  return probing;
}

const isTailscale = (x, y) => x === 100 && y >= 64 && y <= 127;
const isPrivate = (x, y) => x === 10 || (x === 172 && y >= 16 && y <= 31) || (x === 192 && y === 168);
// Adapters that only exist inside this PC (virtual machines, emulators, WSL): listed last.
const VIRTUAL = /virtualbox|vbox|vmware|hyper-v|vethernet|wsl|docker|mumu|bluestacks|nox|ldplayer|tap|npcap|loopback/i;

/**
 * Local addresses a phone can use: private home networks (real adapters first), then Tailscale.
 * `excluded` lists private addresses left out because Windows marks their network as Public.
 */
function networkAddresses() {
  const allowed = [], excluded = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      const [x, y] = a.address.split('.').map(Number);
      const tailscale = isTailscale(x, y);
      if (!tailscale && !isPrivate(x, y)) continue;
      if (!tailscale && profile.publicIfaces.has(name)) { excluded.push({ address: a.address, iface: name, reason: 'public' }); continue; }
      allowed.push({ address: a.address, netmask: a.netmask, iface: name, tailscale, virtual: VIRTUAL.test(name) || a.address.startsWith('192.168.56.') });
    }
  }
  allowed.sort((a, b) => (a.tailscale - b.tailscale) || (a.virtual - b.virtual));
  return { allowed, excluded, profileKnown: profile.known };
}

/**
 * Is `port` free on this exact address? On Windows another program can hold the port on one address (say the
 * Wi-Fi's) while this app holds it on 0.0.0.0; the more specific one wins, so the phone would reach the other
 * program. Binding the exact address shows it: it fails with EADDRINUSE when someone holds it.
 */
function portFreeOn(port, address) {
  return new Promise((resolve) => {
    const t = net.createServer();
    t.once('error', (e) => resolve(e.code !== 'EADDRINUSE' && e.code !== 'EACCES'));
    t.listen({ port, host: address, exclusive: true }, () => t.close(() => resolve(true)));
  });
}
/** First port from `want` (10 tries) that no other program holds on any of `addresses`; null if none. */
async function firstFreePort(want, addresses) {
  for (let pt = want; pt < want + 10; pt++) {
    let free = true;
    for (const a of addresses) if (!(await portFreeOn(pt, a))) { free = false; break; }
    if (free) return pt;
  }
  return null;
}

const plainIp = (addr) => String(addr || '').replace(/^::ffff:/, '');
const isLoopback = (ip) => ip === '::1' || ip.startsWith('127.');
const requestHost = (req) => String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
const ipv4Number = (ip) => ip.split('.').reduce((n, octet) => (n << 8) | Number(octet), 0);

/** transfer from transfer.js. onRejected({ ip }): a wrong QR token came in. */
function createLanServer({ transfer, onRejected }) {
  let server = null;
  let port = null;
  let starting = null;
  let generation = 0;
  let trusted = new Set();
  const refreshTrusted = () => { trusted = new Set(networkAddresses().allowed.map((a) => a.address)); };
  const baseHeaders = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' };

  // Only requests that arrived on a trusted address (or this PC itself) and that name this PC.
  function requestAllowed(req) {
    const local = plainIp(req.socket.localAddress);
    if (!isLoopback(local) && !trusted.has(local)) return false;
    const host = requestHost(req);
    const me = os.hostname().toLowerCase();
    return host === 'localhost' || isLoopback(host) || host === local || trusted.has(host)
      || host === me || host === `${me}.local` || host.endsWith('.ts.net');
  }

  async function syncAllowed(req, ip) {
    const local = plainIp(req.socket.localAddress);
    if (requestHost(req) !== local) return false;
    if (isLoopback(local)) return isLoopback(ip);
    if (!net.isIPv4(ip)) return false;
    await refreshProfile(5000);
    const iface = networkAddresses().allowed.find((a) => a.address === local);
    if (!iface) return false;
    const [x, y] = ip.split('.').map(Number);
    if (iface.tailscale) return isTailscale(x, y);
    if (!profile.known || !isPrivate(x, y) || !net.isIPv4(iface.netmask)) return false;
    const mask = ipv4Number(iface.netmask);
    return (ipv4Number(ip) & mask) === (ipv4Number(local) & mask);
  }

  async function handle(req, res) {
    const pathname = new URL(req.url, 'http://local').pathname;
    const sync = /^\/api\/sync\/([A-Za-z0-9_-]{22})\/(hello|builds)\/([A-Za-z0-9_-]{22})$/.exec(pathname);
    const ip = plainIp(req.socket.remoteAddress);
    let r;
    if (sync && req.method === 'GET' && transfer.serveSync) {
      if (!await syncAllowed(req, ip)) { req.socket.destroy(); return; }
      if (req.socket.destroyed || res.destroyed) return;
      r = transfer.serveSync(sync[1], sync[2], sync[3], req.headers['x-zzz-proof']);
    } else {
      if (!requestAllowed(req)) { req.socket.destroy(); return; }
      const m = /^\/api\/transfer\/([A-Za-z0-9_-]{1,64})$/.exec(pathname);
      if (!m || req.method !== 'GET') { res.writeHead(404, baseHeaders); res.end(); return; }
      r = transfer.serve(m[1], {
        ip, ua: String(req.headers['user-agent'] || '').slice(0, 300), pairing: req.headers['x-zzz-pairing'] === '1',
      });
    }
    if (r.wrong) { try { onRejected?.({ ip }); } catch { /* logging only */ } }
    res.writeHead(r.status, { ...baseHeaders, 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': Buffer.byteLength(r.body), Connection: 'close' });
    if (r.after) { let ran = false; const once = () => { if (!ran) { ran = true; r.after(); } }; res.on('finish', once); res.on('close', once); }
    res.end(r.body);
  }

  async function listen(wantPort, ticket) {
    await refreshProfile(0);
    const mine = networkAddresses().allowed.map((a) => a.address);
    for (let pt = wantPort; pt < wantPort + 10; pt++) {
      let free = true;
      for (const a of mine) if (!(await portFreeOn(pt, a))) { free = false; break; }
      if (ticket !== generation) throw new Error('LAN listener start cancelled');
      if (!free) continue;
      try {
        const bound = await new Promise((resolve, reject) => {
          const s = http.createServer((req, res) => {
            handle(req, res).catch(() => {
              if (res.headersSent) { res.destroy(); return; }
              res.writeHead(500, baseHeaders); res.end();
            });
          });
          // A request is one short GET: slow or idle connections are closed instead of holding the server.
          s.headersTimeout = 5_000;
          s.requestTimeout = 10_000;
          s.keepAliveTimeout = 1_000;
          s.setTimeout(30_000, (sock) => sock.destroy());
          s.once('error', reject);
          s.listen(pt, '0.0.0.0', () => resolve(s));
        });
        if (ticket !== generation) {
          bound.close();
          throw new Error('LAN listener start cancelled');
        }
        server = bound;
        port = bound.address().port;
        refreshTrusted();
        return port;
      } catch (e) { if (e.code !== 'EADDRINUSE') throw e; }
    }
    throw new Error('no free port');
  }

  return {
    async start(wantPort = 8765) {
      if (server) return port;
      if (starting) return starting;
      const pending = listen(wantPort, generation);
      starting = pending;
      try { return await pending; } finally { if (starting === pending) starting = null; }
    },
    stop() {
      generation++;
      starting = null;
      if (server) { server.close(); server.closeAllConnections?.(); }
      server = null; port = null;
    },
    /** Re-reads the allowed networks now. */
    refresh() { refreshTrusted(); },
    get running() { return !!server; },
    get port() { return port; },
  };
}

module.exports = {
  portFreeOn, firstFreePort,
  createLanServer, networkAddresses, refreshProfile,
  _setProfileProbe(fn) { probe = fn || defaultProbe; profile.at = 0; }, // tests
};
