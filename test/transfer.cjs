// "Pasar builds al celular" end to end: the PC side (transfer.js + lan-server.js) against the Android
// download code (PcTransfer.java, compiled and run with the JDK).
// usage: node test/transfer.cjs
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { execFileSync, execFile } = require('child_process');
const { createTransfer, decrypt } = require('../app/src/transfer');
const lanMod = require('../app/src/lan-server');
const { createLanServer, networkAddresses } = lanMod;

const ROOT = path.join(__dirname, '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'xfer-'));
execFileSync('javac', ['-d', out, path.join(ROOT, 'mobile/repo/app/src/main/java/com/nano/zzzscore/PcTransfer.java'), path.join(ROOT, 'mobile/test/PcTransferCli.java')]);
// Asynchronous: the server runs in this same process and must keep answering while Java waits.
const java = (...args) => new Promise((resolve, reject) => execFile('java', ['-cp', out, 'com.nano.zzzscore.PcTransferCli', ...args], { encoding: 'utf8' }, (e, so) => (e ? reject(e) : resolve(so.trim()))));

const builds = Array.from({ length: 45 }, (_, i) => ({ agentId: String(1001 + i * 10), source: 'hoyolab', updatedAt: '2026-12-05T18:00:00.000Z',
  input: { agentId: String(1001 + i * 10), level: 60, mindscapeLevel: 2, wEngineId: '14160', wEngineRefinement: 1, discs: { Drive1: { slot: 'Drive1', set: 'Monument of the Star', rarity: 'S', level: 15, mainStat: { type: 'HP', value: 2200 }, subStats: [{ type: 'CRIT_Rate', value: 7.2, rolls: 3 }] } } } }));
const exported = JSON.stringify({ app: 'zzz-score', v: 1, at: 'x', builds });
let currentExport = exported;
let pairs = [];
let clock = Date.now();
const ends = [];
const options = {
  exportBuilds: () => currentExport,
  getPairs: () => pairs,
  savePairs: (next) => { pairs = next; },
  onEnd: (state, info) => ends.push({ state, info }),
  now: () => clock,
};
const transfer = createTransfer(options);
const rejected = [];
const server = createLanServer({ transfer, onRejected: (x) => rejected.push(x) });
const restarted = createTransfer(options);
const restartedServer = createLanServer({ transfer: restarted });
const legacy = createTransfer({ exportBuilds: () => exported });
const legacyServer = createLanServer({ transfer: legacy });
const get = (port, p, { host = '127.0.0.1', headers = {} } = {}) => new Promise((resolve) => http.get({ host, port, path: p, headers }, (r) => { let b = ''; r.on('data', (c) => { b += c; }); r.on('end', () => resolve({ status: r.statusCode, body: b })); }).on('error', (e) => resolve({ status: 0, error: e.code })));
let pass = 0;
const ok = (name, cond, extra = '') => { assert.ok(cond, `${name} ${extra}`); pass++; console.log(`PASS ${name}`); };

(async () => {
  const [port, samePort] = await Promise.all([server.start(18765), server.start(18765)]);
  ok('concurrent starts share one LAN listener', port === samePort);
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
  const k = crypto.randomBytes(32);
  ok('node decrypts its own format', decrypt(require('../app/src/transfer').encrypt('hola', k, 'tok'), k, 'tok') === 'hola');

  // An old phone has used the v1 QR above without creating reusable trust.
  ok('legacy QR use did not pair a device', pairs.length === 0);
  const code = new URLSearchParams(transfer.start([addr]).text.split('?')[1]);
  const paired = await get(port, `/api/transfer/${code.get('t')}`, {
    headers: { 'X-ZZZ-Pairing': '1', 'User-Agent': 'ZZZScore-Android/test (Test Phone)' },
  });
  const [credential, json] = decrypt(paired.body, Buffer.from(code.get('k'), 'base64url'), code.get('t')).split('\n');
  ok('new phone negotiates a paired credential inside the encrypted QR response', /^ZZP1\.[\w-]{22}\.[\w-]{43}$/.test(credential) && json === exported);
  const [, pairId, rawPairKey] = credential.split('.');
  const pairKey = Buffer.from(rawPairKey, 'base64url');
  ok('PC exposes device metadata without its credential', transfer.listPairs().length === 1
    && transfer.listPairs()[0].device === 'Test Phone' && !('key' in transfer.listPairs()[0]));

  const nonce = 'N'.repeat(22);
  const proof = (action, ...tail) => crypto.createHmac('sha256', pairKey).update(['ZZZ-SYNC1', action, pairId, nonce, ...tail].join(':')).digest('base64url');
  const syncGet = (action, headers = {}) => get(port, `/api/sync/${pairId}/${action}/${nonce}`, { headers });
  ok('pair ID alone is insufficient to obtain a challenge', (await syncGet('hello')).status === 404);
  ok('paired route rejects a forged Host header', (await syncGet('hello', { 'X-ZZZ-Proof': proof('hello'), Host: 'unrelated.ts.net' })).status === 0);
  const hello = await syncGet('hello', { 'X-ZZZ-Proof': proof('hello') });
  const [format, challenge, identityProof] = hello.body.split('.');
  ok('client can verify PC identity', hello.status === 200 && format === 'ZZC1' && identityProof === proof('challenge', challenge));
  const buildHeaders = { 'X-ZZZ-Proof': proof('builds', challenge) };
  const download = await syncGet('builds', buildHeaders);
  ok('authenticated sync encrypts the export', download.status === 200
    && decrypt(download.body, pairKey, `ZZZ-SYNC1:builds:${pairId}:${nonce}:${challenge}`) === exported);
  ok('a captured pull proof cannot be reused', (await syncGet('builds', buildHeaders)).status === 404);
  const replayHello = await syncGet('hello', { 'X-ZZZ-Proof': proof('hello') });
  ok('replaying hello cannot recreate a spent challenge', replayHello.body.split('.')[1] !== challenge
    && (await syncGet('builds', buildHeaders)).status === 404);
  clock += 31_000;
  ok('an unused challenge expires', (await syncGet('builds', { 'X-ZZZ-Proof': proof('builds', replayHello.body.split('.')[1]) })).status === 404);

  // Use the Java client to enroll, discard the process, and pull again from a restarted PC on another port.
  const androidQr = transfer.start([addr]);
  const enrollment = (await java('pair', androidQr.text)).split(/\r?\n/);
  ok('android keeps a paired credential separate from the imported payload', enrollment[0] === `OK ${exported}` && enrollment[1]?.startsWith('PAIR '));
  const saved = enrollment[1].slice('PAIR '.length);
  server.stop();
  const restartedPort = await restartedServer.start(8765);
  ok('PC bind can move to its normal port range', restartedPort !== port);
  currentExport = JSON.stringify({ app: 'zzz-score', v: 1, builds: builds.slice(0, 2) });
  ok('android pulls current data after both apps restart and PC port changes', await java('sync', saved) === `OK ${currentExport}`);
  ok('pairing can repeatedly pull data', await java('sync', saved) === `OK ${currentExport}`);
  const savedId = saved.split('|')[0];
  ok('revocation is durable and targeted', restarted.revokePair(savedId) && !restarted.revokePair(savedId)
    && restarted.listPairs().length === 1 && restarted.listPairs()[0].id === pairId);
  ok('revoked Android device cannot download again', await java('sync', saved) === 'FAIL unpaired');
  ok('stored credentials cannot direct the native client to a public host', await java('sync', saved.replace(/127\.0\.0\.1/g, '8.8.8.8')) === 'FAIL badqr');

  const legacyPort = await legacyServer.start(18788);
  const legacyQr = legacy.start([`127.0.0.1:${legacyPort}`]);
  ok('new Android client still imports a one-time QR from a PC without pairing', await java('pair', legacyQr.text) === `OK ${exported}`);
  ok('legacy fallback still consumes the QR', await java('pair', legacyQr.text) === 'FAIL expired');

  const privateInterface = Object.entries(realIf()).flatMap(([name, addresses]) => addresses.map((address) => ({ name, ...address })))
    .find((a) => a.family === 'IPv4' && !a.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address));
  if (privateInterface) {
    const route = `/api/sync/${pairId}/hello/${nonce}`;
    const options = { host: privateInterface.address, headers: { 'X-ZZZ-Proof': proof('hello') } };
    lanMod._setProfileProbe(async () => new Set());
    ok('paired route serves a trusted private subnet', (await get(restartedPort, route, options)).status === 200);
    lanMod._setProfileProbe(async () => new Set([privateInterface.name]));
    ok('paired listener drops traffic after network switches to Public', (await get(restartedPort, route, options)).status === 0);
    lanMod._setProfileProbe(async () => { throw new Error('profile lookup unavailable'); });
    ok('paired listener drops traffic when network trust cannot be checked', (await get(restartedPort, route, options)).status === 0);
    lanMod._setProfileProbe(null);
  }

  console.log(`${pass} passed`);
})().catch((e) => { console.error('FAIL', e.message); process.exitCode = 1; }).finally(() => {
  server.stop();
  restartedServer.stop();
  legacyServer.stop();
  fs.rmSync(out, { recursive: true, force: true });
});
