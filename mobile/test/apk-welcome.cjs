// First launch on a phone: the welcome screen's "Use my UID" must show the UID box before typing.
const { app, BrowserWindow, session } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW, OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
app.whenReady().then(async () => {
  await session.defaultSession.clearStorageData(); // fresh install: no saved builds
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const win = new BrowserWindow({ width: 390, height: 844, show: true, webPreferences: { preload: path.join(__dirname, 'fake-android-preload.cjs'), contextIsolation: false, sandbox: false } });
  const js = (c) => win.webContents.executeJavaScript(c);
  try {
    await win.loadURL(`http://127.0.0.1:${srv.address().port}/renderer/index.html`); await wait(3000);
    console.log('welcome buttons:', await js(`[...document.querySelectorAll('.empty [data-go]')].map((b) => b.dataset.go + ':' + b.textContent).join(' | ')`));
    console.log('welcome text:', (await js(`document.querySelector('.empty p').textContent`)).slice(0, 90));
    await js(`document.querySelector('[data-go="uid"]').click()`); await wait(500);
    const st = JSON.parse(await js(`JSON.stringify((() => { const b = document.querySelector('#uidInput'); const r = b.getBoundingClientRect(); return { drawerOpen: document.body.classList.contains('nav-open'), focused: document.activeElement === b, visible: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth && r.width > 50, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }; })())`));
    console.log('after "Use my UID":', JSON.stringify(st));
    fs.writeFileSync(path.join(OUT, 'w1-uid-focused.png'), (await win.webContents.capturePage()).toPNG());
    await win.webContents.insertText('1000000001'); await wait(200);
    console.log('typed value visible in box:', await js(`document.querySelector('#uidInput').value`));
    await js(`document.querySelector('#uidForm').requestSubmit()`); await wait(2500);
    console.log('after import:', await js(`[...document.querySelectorAll('.agent-row')].length + ' agents | ' + document.querySelector('#uidStatus').innerText`));
  } catch (e) { console.error('TEST ERROR', e); }
  srv.close(); app.exit(0);
});
