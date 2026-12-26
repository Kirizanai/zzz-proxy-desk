// Phone: agent art framed on the head. The phone shows the smaller copies in images/agents/thumbs; the
// head must be found there too, measured overrides must still apply (same shape), and nothing stays hidden.
// run: node mobile/build.mjs /tmp/www-test && WWW=/tmp/www-test xvfb-run -a electron mobile/test/apk-art.cjs
const PROVISIONAL_IDS = Object.keys(JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../app/data/assets/data/provisional.json'), 'utf8')).agents || {});
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, '../../test/art-frames.json'), 'utf8'));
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
  try {
    await win.loadURL(`${base}/renderer/index.html`); await wait(1500);
    await js(`localStorage.clear(); localStorage.setItem('zzzScore.v1', JSON.stringify({ settings: { lang: 'es' } }))`); await win.reload();
    await wait(4000);
    const n = await js(`(() => {
      const list = [...S.agentsById.values()].filter((a) => a.icon && !${JSON.stringify(PROVISIONAL_IDS)}.includes(String(a.id))); // new agents: their art comes later (from the PC)
      const box = document.createElement('div'); box.id = 'artTest';
      box.style.cssText = 'position:fixed;inset:0;z-index:999;overflow:auto;padding:8px;background:#111';
      box.innerHTML = '<div class="bl-grid size-m">' + list.map((a) => '<button type="button" class="hb-card bl-card"><img class="hb-art" src="' + img(a.icon) + '" alt=""><span class="hb-name">' + h(a.name) + '</span></button>').join('') + '</div>'
        + list.map((a) => '<span class="ch-agent"><img src="' + img(a.icon) + '" alt=""></span>').join('');
      document.body.appendChild(box);
      return list.length;
    })()`);
    check('uses the small copies', await js(`[...document.querySelectorAll('#artTest .hb-art')].every((e) => /\\/images\\/agents\\/thumbs\\//.test(e.src))`));
    for (let i = 0; i < 60 && await js(`document.querySelectorAll('#artTest img.art-wait').length`); i++) await wait(250);
    const st = await js(`(() => { const all = [...document.querySelectorAll('#artTest img')]; return { cards: all.filter((e) => e.classList.contains('art-card')).length, faces: all.filter((e) => e.classList.contains('art-face')).length, waiting: all.filter((e) => e.classList.contains('art-wait')).length }; })()`);
    check('every card and face framed', st.cards === n && st.faces === n && st.waiting === 0, JSON.stringify({ n, ...st }));
    const frames = await js(`Object.fromEntries([...artFrames].filter(([, v]) => v && !(v instanceof Promise)).map(([k, v]) => [decodeURIComponent(k.match(ART_RE)[1]), v]))`);
    const off = Object.entries(ref).filter(([k, r]) => { const f = frames[k]; return !f || Math.abs(f.x - r.x) > 0.05 || Math.abs(f.t - r.t) > 0.03 || Math.abs(f.b - r.b) > 0.03; });
    check('same heads as on the PC (measured overrides included)', off.length === 0, off.map(([k]) => `${k} ${JSON.stringify(frames[k])} vs ${JSON.stringify(ref[k])}`).join(' | '));
    fs.writeFileSync(path.join(OUT, 'art-phone.png'), (await win.webContents.capturePage()).toPNG());
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  srv.close(); app.exit(fails ? 1 : 0);
});
