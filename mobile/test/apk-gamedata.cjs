// New agents without a PC (1.10.0): the phone reads the public stat files once a week (or "Buscar ahora"), makes the
// provisional entries for what its data lacks, with their icons, and scores them. Fake Android side.
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkgame';
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
app.whenReady().then(async () => {
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const win = new BrowserWindow({ width: 390, height: 844, show: true, x: 0, y: 0, webPreferences: { preload: path.join(__dirname, 'fake-android-preload.cjs'), contextIsolation: false, sandbox: false } });
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[page]', msg.slice(0, 220)); });
  const js = (c) => win.webContents.executeJavaScript(c);
  const shot = async (n) => fs.writeFileSync(path.join(OUT, n), (await win.webContents.capturePage()).toPNG());
  const nav = async (v) => { await js(`document.querySelector('#menuBtn')?.click()`); await wait(250); await js(`document.querySelector('[data-nav="${v}"]')?.click()`); await wait(700); };
  try {
    await win.loadURL(`${base}/renderer/index.html`); await wait(3000);
    await js(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('zzzScore.v1', JSON.stringify({ settings: { lang: 'es' } }))`); await win.reload(); await wait(9000);
    // 1) On its own, a few seconds after opening (first time): the made-up agent 1999 appears.
    check('looked by itself after opening', await js(`window.__nativeLog.some((x) => x[0] === 'gameGet' && /avatars/.test(x[1]))`));
    const st = await js(`window.zzz.gameCheck()`);
    check('found the new agent (and only it: Kafka came with the app)', (st.added || []).join() === 'Tester', JSON.stringify(st));
    check('the engine knows it now', await js(`window.zzz.evaluate({ agentId: '1999', level: 60, mindscapeLevel: 0, wEngineId: null, wEngineRefinement: 1, discs: {} }).then((r) => r.agent?.id === '1999' || String(r.agent?.id) === '1999').catch(() => false)`));
    check('its icon is kept on the phone', await js(`Object.keys(JSON.parse(localStorage.getItem('zzzScore.provisional')).icons).some((k) => /thumbs\\/Tester/.test(k))`));
    check('only the thumbnail, not the big picture', !await js(`Object.keys(JSON.parse(localStorage.getItem('zzzScore.provisional')).icons).some((k) => /agents\\/Tester/.test(k))`));
    check('only the fixed public files', await js(`window.__nativeLog.filter((x) => x[0] === 'gameGet').every((x) => /^https:\\/\\/raw\\.githubusercontent\\.com\\/EnkaNetwork\\/API-docs\\/master\\/store\\/zzz\\/(avatars|weapons|locs)\\.json$/.test(x[1]))`));
    // 2) Not again until a week later.
    await js(`window.__nativeLog.length = 0`); await win.reload(); await wait(8000);
    check('not again before a week', !await js(`window.__nativeLog.some((x) => x[0] === 'gameGet')`));
    // 3) Ajustes: the card, "Buscar ahora", offline.
    await nav('settings');
    check('Ajustes has "Agentes nuevos"', /Con perfil provisional: .*Tester/.test(await js(`document.querySelector('#gdSec')?.innerText || ''`)), await js(`document.querySelector('#gdSec')?.innerText || ''`));
    await js(`window.__fakeGameOffline = true; document.querySelector('#gdCheck').click()`); await wait(1200);
    check('offline: says so and keeps what it had', /No pude leer/.test(await js(`document.querySelector('#gdSec').innerText`)) && await js(`!!JSON.parse(localStorage.getItem('zzzScore.provisional')).agents['1999']`));
    await shot('g0-settings.png');
    // 4) A PC sync keeps the phone's new agent next to the PC's.
    const pc = { app: 'zzz-score', v: 1, builds: [], provisional: { agents: {}, wengines: {}, icons: {} } };
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify(pc))}; window.zzz.transferSync().catch(() => {})`); await wait(800);
    check('a PC sync keeps the phone\'s new agent', await js(`!!JSON.parse(localStorage.getItem('zzzScore.provisional')).agents['1999']`));
  } catch (e) { console.log('FAIL crashed', e.stack); fails++; }
  console.log(fails ? `${fails} failed` : 'all passed');
  srv.close(); app.exit(fails ? 1 : 0);
});
