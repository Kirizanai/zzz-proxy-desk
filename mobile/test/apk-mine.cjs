// "Es mi cuenta" on the phone: the UID showcase's agents move into the phone's own builds, one per agent; agents
// taken off the showcase stay marked; "No es mi cuenta" takes back only those; PC builds from your showcase keep
// their label after a sync.
// run: node mobile/build.mjs /tmp/www-test && WWW=/tmp/www-test xvfb-run -a electron mobile/test/apk-mine.cjs
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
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
  const saved = () => js(`JSON.parse(localStorage.getItem('zzzScore.v1') || '{}')`);
  try {
    await win.loadURL(`${base}/renderer/index.html`); await wait(1500);
    await js(`localStorage.clear(); localStorage.setItem('zzzScore.v1', JSON.stringify({ settings: { lang: 'es' } }))`); await win.reload();
    await wait(6000);
    await js(`doImport('1000000001')`); await wait(2500);
    await nav('builds');
    check('showcase group with "Es mi cuenta"', await js(`!!document.querySelector('[data-showcase-mine="1"]')`) && await js(`document.querySelectorAll('[data-showcase-agent]').length`) >= 2);
    await shot('mine1.png');
    await js(`document.querySelector('[data-showcase-mine="1"]').click()`); await wait(1500);
    let s = await saved();
    const ids = Object.keys(s.builds || {});
    check('the agents are now the phone\'s own builds', ids.length >= 2 && ids.every((id) => s.builds[id].source === 'uid' && s.builds[id].uid === '1000000001'), ids.join(','));
    check('the UID is saved as yours', s.myUid === '1000000001');
    check('the showcase cards are not repeated', !(await js(`!!document.querySelector('[data-showcase-agent]')`)) && /tus builds/.test(await js(`document.querySelector('.bl-showcase')?.innerText || ''`)));
    check('cards say "Tu escaparate"', await js(`[...document.querySelectorAll('[data-open-agent] .bl-src')].some((x) => /Tu escaparate/.test(x.textContent))`));
    await shot('mine2.png');
    // Saved state survives a restart (loadState must not move them away like the old showcase builds).
    await win.reload(); await wait(6000); s = await saved();
    check('they stay after the app restarts', Object.values(s.builds || {}).filter((b) => b.source === 'uid').length === ids.length);
    // One agent taken off the showcase in the game.
    const gone = ids[0];
    await js(`(() => { const st = JSON.parse(localStorage.getItem('zzzScore.v1')); delete st.showcases['1000000001'].builds['${gone}']; localStorage.setItem('zzzScore.v1', JSON.stringify(st)); })()`);
    await win.reload(); await wait(6000);
    await js(`window.zzz.showcaseMine('1000000001', true).then(() => reloadBuilds())`); await wait(600);
    s = await saved();
    check('an agent taken off the showcase stays, marked', s.builds[gone]?.source === 'uid' && s.builds[gone].inShowcase === false);
    await nav('builds');
    check('its card says so', /fuera del escaparate/.test(await js(`document.querySelector('[data-open-agent="${gone}"] .bl-tag')?.textContent || ''`)));
    // "No es mi cuenta", twice.
    await js(`document.querySelector('[data-showcase-mine="0"]').click()`); await wait(300);
    await js(`document.querySelector('[data-showcase-mine="0"]').click()`); await wait(1500);
    s = await saved();
    check('"No es mi cuenta" removes only those builds', !s.myUid && !Object.values(s.builds || {}).some((b) => b.source === 'uid'));
    // "Borrar las de HoYoLAB": the phone's own HoYoLAB builds go, after a second tap; the PC's stay.
    await js(`(() => { const st = JSON.parse(localStorage.getItem('zzzScore.v1')); const src = Object.values(st.showcases['1000000001'].builds)[0]; st.builds = { [src.input.agentId]: { ...src, source: 'hoyolab', phone: true } }; localStorage.setItem('zzzScore.v1', JSON.stringify(st)); })()`);
    await win.reload(); await wait(6000); await nav('builds');
    check('phone: button counts its own HoYoLAB builds', /Borrar las de HoYoLAB del celular \(1\)/.test(await js(`document.querySelector('#blDelHoyo')?.textContent || ''`)));
    await js(`document.querySelector('#blDelHoyo').click()`); await wait(300);
    await js(`document.querySelector('#blDelHoyo').click()`); await wait(1500);
    s = await saved();
    check('phone: HoYoLAB builds deleted', !Object.values(s.builds || {}).some((b) => b.source === 'hoyolab'));
    // A PC build from your showcase keeps its label on the phone.
    const pc = JSON.parse(fs.readFileSync('/tmp/apkweb/transfer.json', 'utf8'));
    pc.builds[0].source = 'uid';
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify(pc))}`);
    await js(`window.zzz.transferSync()`); await wait(2500);
    s = await saved();
    check('a PC build from your showcase keeps its origin', s.pcBuilds?.[pc.builds[0].input.agentId]?.source === 'uid');
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  srv.close(); app.exit(fails ? 1 : 0);
});
