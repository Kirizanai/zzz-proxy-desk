// Layout review on the phone (390 px wide), Spanish and English: Builds with "Es mi cuenta" and the HoYoLAB delete
// button, a PC build with "Por qué se recomienda" open, and Ajustes. Nothing spills, sticks out or overlaps.
// run: node mobile/build.mjs /tmp/www-test && WWW=/tmp/www-test xvfb-run -a electron mobile/test/apk-review.cjs
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
const pc = JSON.parse(fs.readFileSync('/tmp/apkweb/transfer.json', 'utf8'));
pc.guides = { 1601: {
  weapons: [{ id: '14160', name: 'Miraje draconiano', rank: 1 }, { id: '14125', name: 'Sed escarlata', rank: 2 }],
  sets: [{ set: 'Monument of the Star', name: 'Monumento de la estrella', need: 4 }, { set: 'Woodpecker Electro', name: 'Tecno pícido', need: 2 }],
  mains: [{ slot: 'Drive4', wanted: ['CRIT_Rate'] }], subs: [{ type: 'CRIT_Rate', name: 'Prob. Crítico' }], targets: [],
} };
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
  const LAYOUT = require('../../test/layout-check.cjs')();
  const layout = async (what) => { const is = await js(LAYOUT); check(what + ': nothing spills, sticks out or overlaps', is.length === 0, is.slice(0, 6).join(' | ')); };
  try {
    await win.loadURL(`${base}/renderer/index.html`); await wait(1500);
    await js(`localStorage.clear(); localStorage.setItem('zzzScore.v1', JSON.stringify({ settings: { lang: 'es', guides: { official: true, prydwen: false } } }))`); await win.reload();
    await wait(6000);
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify(pc))}`);
    await js(`window.zzz.transferSync()`); await wait(3000);
    await js(`doImport('1000000001')`); await wait(2500);
    await js(`window.zzz.showcaseMine('1000000001', true).then(() => reloadBuilds())`); await wait(800);
    // One of your showcase builds is off the showcase now, and one HoYoLAB build read on the phone.
    await js(`(() => { const st = JSON.parse(localStorage.getItem('zzzScore.v1')); const ids = Object.keys(st.builds); st.builds[ids[0]].inShowcase = false; st.builds[ids[1]] = { ...st.builds[ids[1]], source: 'hoyolab', phone: true }; localStorage.setItem('zzzScore.v1', JSON.stringify(st)); })()`);
    await win.reload(); await wait(6000);
    for (const lang of ['es', 'en']) {
      await js(`window.__lang = '${lang}'; applyStatic(); renderUidStatus(); renderRoster(); render()`); await wait(600);
      for (const sz of ['s', 'm', 'l']) {
        await js(`blSetPref({ size: '${sz}' }); S.view = 'builds'; render()`); await wait(700);
        await layout(`${lang} Builds (${sz} cards)`);
      }
      await shot(`rv-${lang}-builds.png`);
      await js(`document.querySelector('#blDelHoyo')?.click(); document.querySelector('[data-showcase-mine="0"]')?.click()`); await wait(300);
      await layout(`${lang} Builds while asking to confirm`);
      await js(`document.querySelector('.bl-tools')?.scrollIntoView()`); await shot(`rv-${lang}-confirm.png`);
      await js(`S.view = 'builds'; render()`); await wait(300);
      await js(`document.querySelector('.bl-showcase')?.scrollIntoView()`); await shot(`rv-${lang}-showcase.png`);
      // A PC build: Comparar guías with a W-Engine and a set open.
      await js(`S.view = 'builds'; render()`); await wait(500);
      await js(`document.querySelector('[data-pc-agent="1601"]')?.click()`); await wait(2500);
      await js(`(() => { document.querySelectorAll('#gcBox [data-gc-why][aria-expanded="true"]').forEach((x) => x.click()); const b = [...document.querySelectorAll('#gcBox [data-gc-why]')]; b[0]?.click(); b[2]?.click(); })()`); await wait(1500);
      check(`${lang} reasons open on the phone`, await js(`document.querySelectorAll('#gcBox .gc-why').length >= 2`));
      await layout(`${lang} Comparar guías with reasons open`);
      await js(`document.querySelector('.cols')?.scrollIntoView()`); await shot(`rv-${lang}-cols.png`);
      await js(`document.querySelector('#gcBox')?.scrollIntoView()`); await shot(`rv-${lang}-why.png`);
      await js(`document.querySelector('#gcBox .gc-why:last-of-type')?.scrollIntoView()`); await shot(`rv-${lang}-why2.png`);
      await js(`S.view = 'settings'; render()`); await wait(900);
      await layout(`${lang} Ajustes`);
      await js(`document.querySelector('#updSec')?.scrollIntoView()`); await shot(`rv-${lang}-settings.png`);
    }
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  srv.close(); app.exit(fails ? 1 : 0);
});
