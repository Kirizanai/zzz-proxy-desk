// Updating the phone app keeps the person's data: the same page origin first runs the previous web bundle
// (OLD), gets builds from the PC with Signal Search, a UID showcase and a build of its own, then switches to
// the new bundle (NEW) and reloads, like Android installing the update over the old APK.
// run: OLD=/tmp/www-old NEW=/tmp/www-new xvfb-run -a electron mobile/test/apk-upgrade.cjs
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const F = require('../../test/fixtures-gacha.cjs');
const G = require('../../app/src/gacha.js');
const OLD = process.env.OLD, NEW = process.env.NEW, OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
const hist = {};
for (const ts of F.index.type_stats) { const n = G.BY_KEY[ts.gacha_type.replace('GACHA_TYPE_', '')].num; hist[n] = [F.hist(n, ts.has_data_vers.filter((v) => v !== '3.4'))]; }
const sg = G.normalize({ index: F.index, cur: F.cur, hist }, Date.now());
const pc = JSON.parse(fs.readFileSync('/tmp/apkweb/transfer.json', 'utf8'));
let root = OLD;
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const url = `http://127.0.0.1:${srv.address().port}/renderer/index.html`;
  const win = new BrowserWindow({ width: 390, height: 844, show: true, webPreferences: { preload: path.join(__dirname, 'fake-android-preload.cjs'), contextIsolation: false, sandbox: false } });
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[page]', msg.slice(0, 220)); });
  const js = (c) => win.webContents.executeJavaScript(c);
  const saved = async () => JSON.parse(await js(`localStorage.getItem('zzzScore.v1') || '{}'`));
  try {
    await win.loadURL(url); await wait(2500);
    await js(`localStorage.clear(); localStorage.setItem('zzzScore.v1', JSON.stringify({ settings: { lang: 'es', builds: { size: 'l', sort: 'name' }, updates: { check: true, skip: '9.9.9' } } }))`);
    await win.reload(); await wait(3500);
    // previous version: builds + Signal Search from the PC
    const withSignals = { ...pc, signals: { ...sg, player: { nickname: 'Proxy', uid: '1000000001' } } };
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify(withSignals))}`);
    await js(`window.zzz.transferScan()`); await wait(1500);
    // a UID showcase, and one build made on the phone
    await js(`window.zzz.fetchEnka('1000000001')`); await wait(1500);
    const old = await saved();
    const bySource = (b) => Object.values(b || {}).reduce((m, x) => ({ ...m, [x.source]: (m[x.source] || 0) + 1 }), {});
    const own = Object.values(old.builds).find((b) => b.source === 'hoyolab');
    await js(`window.zzz.saveBuild(${JSON.stringify({ ...own.input, agentId: own.input.agentId })}, 'ocr')`); await wait(800);
    const before = await saved();
    const ocrId = Object.entries(before.builds).find(([, b]) => b.source === 'ocr')?.[0];
    console.log('before:', JSON.stringify(bySource(before.builds)), 'signals', before.signals?.records?.length);

    // update: same origin, new bundle
    root = NEW;
    await win.reload(); await wait(4500);
    check('opens on Builds with the PC builds', await js(`S.view === 'builds' && S.pcBuilds.length`) === Object.values(before.builds).filter((b) => b.source === 'hoyolab').length);
    // the new layout is written on the next save
    await js(`window.zzz.setSettings({ settings: {} })`); await wait(300);
    const after = await saved();
    const hoyolabBefore = Object.entries(before.builds).filter(([, b]) => b.source === 'hoyolab');
    check('PC builds kept (as PC builds)', hoyolabBefore.every(([id, b]) => JSON.stringify(after.pcBuilds?.[id]?.input) === JSON.stringify(b.input)), `${Object.keys(after.pcBuilds || {}).length} of ${hoyolabBefore.length}`);
    check('own build kept as a phone capture', !!ocrId && JSON.stringify(after.builds?.[ocrId]?.input) === JSON.stringify(before.builds[ocrId].input));
    const enkaBefore = Object.entries(before.builds).filter(([, b]) => b.source === 'enka').map(([id]) => id);
    check('old showcase builds archived, not lost', enkaBefore.every((id) => after.legacyShowcase?.[id]), `${enkaBefore.length} showcase builds`);
    check('Signal Search records kept', after.signals?.records?.length === before.signals?.records?.length && after.signals?.player?.uid === '1000000001', `${after.signals?.records?.length}`);
    check('settings kept', after.settings?.lang === 'es' && after.settings?.builds?.size === 'l' && after.settings?.builds?.sort === 'name' && after.settings?.updates?.skip === '9.9.9');
    check('Builds shows PC builds and the capture', await js(`S.view === 'builds' && document.querySelectorAll('[data-pc-agent]').length`) === hoyolabBefore.length && await js(`document.querySelectorAll('[data-open-agent]').length`) >= 1);
    fs.writeFileSync(path.join(OUT, 'upgrade-after.png'), (await win.webContents.capturePage()).toPNG());
    // first transfer after the update: replaces only the PC copy
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify({ ...pc, builds: pc.builds.slice(0, 3) }))}`);
    await js(`window.zzz.transferScan()`); await wait(1500);
    const later = await saved();
    check('next PC transfer replaces only the PC copy', Object.keys(later.pcBuilds).length === 3 && JSON.stringify(later.builds?.[ocrId]?.input) === JSON.stringify(before.builds[ocrId].input));
    await win.reload(); await wait(3500);
    check('still there after another restart', Object.keys((await saved()).pcBuilds).length === 3 && await js(`S.builds.size`) >= 1);
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  srv.close(); app.exit(fails ? 1 : 0);
});
