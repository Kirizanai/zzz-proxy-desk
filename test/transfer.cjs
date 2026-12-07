// "Pasar builds al celular" end to end: the PC side (transfer.js + lan-server.js) against the Android
// download code (PcTransfer.java, compiled and run with the JDK).
// usage: node test/transfer.cjs
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync, execFile } = require('child_process');
const { createTransfer, decrypt } = require('../app/src/transfer');
const lanMod = require('../app/src/lan-server');
const { createLanServer, networkAddresses } = lanMod;

const ROOT = path.join(__dirname, '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'xfer-'));
execFileSync('javac', ['-d', out, path.join(ROOT, 'mobile/repo/app/src/main/java/com/nano/zzzscore/PcTransfer.java'), path.join(ROOT, 'mobile/test/PcTransferCli.java')]);
// Asynchronous: the server runs in this same process and must keep answering while Java waits.
const java = (qr) => new Promise((resolve, reject) => execFile('java', ['-cp', out, 'com.nano.zzzscore.PcTransferCli', qr], { encoding: 'utf8' }, (e, so) => (e ? reject(e) : resolve(so.trim()))));

const builds = Array.from({ length: 45 }, (_, i) => ({ agentId: String(1001 + i * 10), source: 'hoyolab', updatedAt: '2026-12-05T18:00:00.000Z',
  input: { agentId: String(1001 + i * 10), level: 60, mindscapeLevel: 2, wEngineId: '14160', wEngineRefinement: 1, discs: { Drive1: { slot: 'Drive1', set: 'Monument of the Star', rarity: 'S', level: 15, mainStat: { type: 'HP', value: 2200 }, subStats: [{ type: 'CRIT_Rate', value: 7.2, rolls: 3 }] } } } }));
const exported = JSON.stringify({ app: 'zzz-score', v: 1, at: 'x', builds });
const ends = [];
const transfer = createTransfer({ exportBuilds: () => exported, onEnd: (state, info) => ends.push({ state, info }) });
const rejected = [];
const server = createLanServer({ transfer, onRejected: (x) => rejected.push(x) });
const get = (port, p, { host = '127.0.0.1', headers = {} } = {}) => new Promise((resolve) => http.get({ host, port, path: p, headers }, (r) => { let b = ''; r.on('data', (c) => { b += c; }); r.on('end', () => resolve({ status: r.statusCode, body: b })); }).on('error', (e) => resolve({ status: 0, error: e.code })));
let pass = 0;
const ok = (name, cond, extra = '') => { assert.ok(cond, `${name} ${extra}`); pass++; console.log(`PASS ${name}`); };

(async () => {
  const port = await server.start(18765);
  const addr = `127.0.0.1:${port}`;

  // 1) The phone gets exactly what the PC exported, and the session ends as "done".
  let s = transfer.start([addr]);
  ok('qr text format', /^zzzscore:pc\?v=1&a=127\.0\.0\.1:\d+&t=[\w-]{22}&k=[\w-]{43}$/.test(s.text), s.text);
  let r = await java(s.text);
  ok('android gets the builds', r === `OK ${exported}`, r.slice(0, 80));
  await new Promise((res) => setTimeout(res, 100));
  ok('session ends as done with the count and phone', ends.at(-1)?.state === 'done' && ends.at(-1).info.count === 45 && /Test Phone/.test(ends.at(-1).info.ua));

  // 2) The same code a second time: refused.
  r = await java(s.text);
  ok('code works only once', r === 'FAIL expired', r);

  // 3) Right token, wrong key (someone else's answer or an altered one): refused by the tag check.
  s = transfer.start([addr]);
  const wrongKey = s.text.replace(/k=[\w-]{43}/, `k=${'A'.repeat(43)}`);
  r = await java(wrongKey);
  ok('wrong key fails the tag check', r === 'FAIL corrupt', r);

  // 4) Not a ZZZ Score code, or an address outside home networks.
  ok('other QR codes are refused', await java('https://example.com') === 'FAIL badqr');
  ok('public addresses are refused', await java(s.text.replace(/a=[^&]+/, 'a=8.8.8.8:8765')) === 'FAIL badqr');
  ok('missing key is refused', await java(s.text.replace(/&k=[\w-]+/, '')) === 'FAIL badqr');

  // 5) Nothing listening there.
  const t2 = transfer.start([addr]);
  r = await java(t2.text.replace(`:${port}`, ':18799'));
  ok('no PC at the address', r === 'FAIL unreachable', r);

  // 6) The server answers nothing but the transfer, and only requests that name this PC.
  ok('nothing else is served', (await get(port, '/renderer/index.html')).status === 404 && (await get(port, '/')).status === 404);
  ok('DNS-rebinding host dropped', (await get(port, `/api/transfer/${'x'.repeat(22)}`, { headers: { Host: `evil.example:${port}` } })).status === 0);
  ok('Tailscale name accepted', (await get(port, `/api/transfer/${'x'.repeat(22)}`, { headers: { Host: `mypc.tail1234.ts.net:${port}` } })).status === 404);
  const outside = Object.values(os.networkInterfaces()).flat().find((a) => a.family === 'IPv4' && !a.internal && !/^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(a.address));
  if (outside) ok(`request on a non-home address (${outside.address}) dropped`, (await get(port, `/api/transfer/${'x'.repeat(22)}`, { host: outside.address, headers: { Host: outside.address } })).status === 0);

  // 7) Ten wrong tokens end the session.
  for (let i = 0; i < 10; i++) await get(port, `/api/transfer/${'x'.repeat(22)}`);
  ok('session blocked after ten wrong tokens', ends.at(-1)?.state === 'blocked' && !transfer.active && rejected.length >= 10);
  ok('blocked code no longer works', await java(t2.text) === 'FAIL expired');

  // 8) Expiry.
  const quick = createTransfer({ exportBuilds: () => exported, onEnd: (st) => ends.push({ state: st }), ttlMs: 50 });
  quick.start([addr]);
  await new Promise((res) => setTimeout(res, 120));
  ok('session expires', ends.at(-1)?.state === 'expired' && !quick.active);

  // 9) Which addresses go in the code: home networks first, virtual adapters after, Public networks never.
  const realIf = os.networkInterfaces;
  os.networkInterfaces = () => ({ 'VirtualBox Host-Only Network': [{ address: '192.168.56.1', family: 'IPv4', internal: false }], 'vEthernet (WSL)': [{ address: '172.20.48.1', family: 'IPv4', internal: false }],
    'Wi-Fi': [{ address: '192.168.1.50', family: 'IPv4', internal: false }], Ethernet: [{ address: '192.168.0.20', family: 'IPv4', internal: false }], Tailscale: [{ address: '100.101.102.103', family: 'IPv4', internal: false }] });
  lanMod._setProfileProbe(async () => new Set(['Ethernet']));
  await lanMod.refreshProfile(0);
  let net = networkAddresses();
  ok('real adapters first, virtual after, Tailscale last', net.allowed.map((a) => a.iface).join() === 'Wi-Fi,VirtualBox Host-Only Network,vEthernet (WSL),Tailscale', net.allowed.map((a) => a.iface).join());
  ok('Public network left out', net.excluded.length === 1 && net.excluded[0].iface === 'Ethernet' && net.excluded[0].reason === 'public');
  lanMod._setProfileProbe(async () => { throw new Error('powershell blocked'); });
  await lanMod.refreshProfile(0);
  net = networkAddresses();
  ok('unknown Windows profile is reported', net.profileKnown === false);
  os.networkInterfaces = realIf;
  lanMod._setProfileProbe(null);

  // 10) Node round trip of the format.
  const k = require('crypto').randomBytes(32);
  ok('node decrypts its own format', decrypt(require('../app/src/transfer').encrypt('hola', k, 'tok'), k, 'tok') === 'hola');

  server.stop();
  fs.rmSync(out, { recursive: true, force: true });
  console.log(`${pass} passed`);
})().catch((e) => { console.error('FAIL', e.message); server.stop(); process.exit(1); });
