// "Traer builds de la PC" in the Android app's web part, with a fake Android side.
// The PC's export comes from /tmp/apkweb/transfer.json (same JSON the PC sends).
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
const exported = fs.readFileSync('/tmp/apkweb/transfer.json', 'utf8');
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
  const toasts = () => js(`[...document.querySelectorAll('.toast')].map((x) => x.textContent).join(' | ')`);
  const nav = async (v) => { await js(`document.querySelector('#menuBtn')?.click()`); await wait(250); await js(`document.querySelector('[data-nav="${v}"]')?.click()`); await wait(700); };
  try {
    await win.loadURL(`${base}/renderer/index.html`); await wait(3500);
    await js(`localStorage.clear()`); await win.reload(); await wait(3500);
    await shot('t0-empty.png');

    // 1) Empty phone: the button on the welcome screen brings the PC's builds and opens one.
    check('welcome screen offers the PC', await js(`!!document.querySelector('[data-go="xfer"]')`));
    await js(`window.__fakeTransfer = ${JSON.stringify(exported)}`);
    await js(`document.querySelector('[data-go="xfer"]').click()`);
    for (let i = 0; i < 30; i++) { await wait(300); if (await js(`(S.pcBuilds || []).length > 0`)) break; }
    await wait(800);
    const n = JSON.parse(exported).builds.length;
    // PC builds are kept apart from the phone's own captures (since Android 1.7.0) and shown as their own group.
    check('all builds arrived as PC builds', await js(`S.pcBuilds.length`) === n && await js(`S.builds.size`) === 0, `${await js('S.pcBuilds.length')} of ${n}`);
    check('Builds shows the PC group', await js(`S.view === 'builds' && document.querySelectorAll('[data-pc-agent]').length`) === n);
    check('toast says how many', /Llegaron \d+ builds|\d+ builds arrived/.test(await toasts()), await toasts());
    const pc = JSON.parse(exported).builds.find((b) => b.agentId === '1601');
    if (pc) {
      const phone = await js(`JSON.stringify(JSON.parse(localStorage.getItem('zzzScore.v1')).pcBuilds['1601'].input.discs.Drive5)`);
      check('a disc arrives unchanged', JSON.stringify(pc.input.discs.Drive5) === phone);
    }
    check('kept after a restart', await (async () => { await win.reload(); await wait(3500); return js(`S.pcBuilds.length`); })() === n);
    await shot('t1-imported.png');

    // 2) From Settings, a second time: everything counts as updated.
    await nav('settings');
    check('settings section is there', await js(`!!document.querySelector('#xferScan')`));
    await shot('t2-settings.png');
    await js(`window.__fakeTransfer = ${JSON.stringify(exported)}`); // the restart cleared it
    await js(`document.querySelector('#xferScan').click()`); await wait(1500);
    check('second time: nothing new, says it is up to date', /ya están al día|are up to date/.test(await toasts()), await toasts());

    // 3) Errors become plain messages; cancelling the scanner says nothing.
    for (const [code, re] of [['unreachable', /No encontré la PC|Could not reach/], ['expired', /ya se usó o venció|already used/], ['badqr', /no es de ZZZ - Proxy Desk|not a ZZZ - Proxy Desk/], ['corrupt', /dañados|damaged/]]) {
      await js(`document.querySelectorAll('.toast').forEach((x) => x.remove()); window.__fakeTransferFail = '${code}'`);
      await js(`document.querySelector('#xferScan').click()`); await wait(900);
      check(`error ${code}`, re.test(await toasts()), await toasts());
    }
    await js(`document.querySelectorAll('.toast').forEach((x) => x.remove()); window.__fakeTransferFail = 'cancelled'`);
    await js(`document.querySelector('#xferScan').click()`); await wait(900);
    check('cancel is silent', (await toasts()) === '', await toasts());
    check('button usable again', await js(`!document.querySelector('#xferScan').disabled`));

    // 4) Bad data never gets in.
    await js(`window.__fakeTransferFail = null; window.__fakeTransfer = '{"app":"other","v":1,"builds":[]}'`);
    await js(`document.querySelectorAll('.toast').forEach((x) => x.remove()); document.querySelector('#xferScan').click()`); await wait(900);
    check('foreign data refused', /dañados|damaged/.test(await toasts()), await toasts());
    await js(`window.__fakeTransfer = JSON.stringify({ app: 'zzz-score', v: 1, builds: [{ agentId: '1601', input: { agentId: '1601<img src=x onerror=alert(1)>', discs: {} } }, { input: { agentId: '9999' } }] })`);
    await js(`document.querySelectorAll('.toast').forEach((x) => x.remove()); document.querySelector('#xferScan').click()`); await wait(900);
    check('bad builds refused', /no traía builds|no builds this version/.test(await toasts()), await toasts());
    check('nothing changed', await js(`S.pcBuilds.length`) === n);
  } catch (e) { console.error('ERR', e); fails++; }
  console.log(fails ? `${fails} failed` : 'all passed');
  srv.close(); app.exit(fails ? 1 : 0);
});
