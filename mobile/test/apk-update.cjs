// New version notice on the phone: Android asks GitHub's Releases (fixed address, fake here); the card shows at the
// top of Builds (also when there are no builds yet), links to the release page through Android and can be skipped;
// Ajustes shows the state, checks now, shows a skipped version again and turns the notice off. No Android notification.
// run: node mobile/build.mjs /tmp/www-test && WWW=/tmp/www-test xvfb-run -a electron mobile/test/apk-update.cjs
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/build-info.json'), 'utf8')).version;
const [ma, mi] = version.split('.').map(Number);
const next = `${ma}.${mi + 1}.0`;
const rel = (tag, body = '') => ({ tag_name: tag, draft: false, prerelease: false, published_at: new Date(Date.now() - 26 * 3600e3).toISOString(), body });
const releases = JSON.stringify([rel('pc-v99.0.0', '### Novedades\n- solo PC'), rel(`android-v${next}`, '### Novedades\n- Aviso de versión nueva en el celular\n- Otra mejora'), rel(`android-v${version}`)]);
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
    await js(`window.__fakeRelease = { status: 200, body: ${JSON.stringify(releases)} }`);
    await wait(8000);
    check('checks by itself after opening', await js(`window.__nativeLog.some((x) => x[0] === 'latestRelease')`));
    check('picks the Android release, not the PC one', await js(`S.update?.latest?.version`) === next && await js(`S.update.latest.tag`) === `android-v${next}`);
    check('no builds yet: card above the welcome', await js(`!!document.querySelector('#blUpd #updCard') && !!document.querySelector('.empty')`));
    await shot('u1-empty.png');

    await js(`window.__fakeTransfer = ${JSON.stringify(fs.readFileSync('/tmp/apkweb/transfer.json', 'utf8'))}`);
    await js(`document.querySelector('#main [data-go="xfer"]').click()`); await wait(2500);
    await nav('builds');
    check('Builds: card on top', await js(`!!document.querySelector('#blUpd #updCard') && document.querySelectorAll('.bl-card').length > 3`));
    check('card: title and Novedades', await js(`document.querySelector('#updCard h4').textContent.includes('${next}') && [...document.querySelectorAll('#updCard li')].map((l) => l.textContent).join('|') === 'Aviso de versión nueva en el celular|Otra mejora'`));
    check('card: APK hint', /instálalo encima/.test(await js(`document.querySelector('#updCard .upd-how').textContent`)));
    check('card fits the phone width', await js(`(() => { const b = document.querySelector('#updCard').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 1; })()`));
    await shot('u2-builds.png');
    await js(`window.__nativeLog = []; document.querySelector('#updCard [data-upd-open]').click()`); await wait(300);
    check('"Ver en GitHub" goes through Android', JSON.stringify(await js(`window.__nativeLog`)) === JSON.stringify([['openUrl', `https://github.com/Kirizanai/zzz-proxy-desk/releases/tag/android-v${next}`]]));
    check('no Android notification method used', !(await js(`JSON.stringify(window.__nativeLog)`)).includes('notif'));

    await js(`document.querySelector('#updCard [data-upd-skip]').click()`); await wait(500);
    check('skip: card gone', await js(`!document.querySelector('#updCard')`));
    check('skip: saved on the phone', (await saved()).settings?.updates?.skip === next);

    await nav('settings');
    check('Ajustes: card with the state', await js(`!!document.querySelector('#updSec')`) && /elegiste omitirla/.test(await js(`document.querySelector('#updLine').textContent`)));
    await js(`document.querySelector('#updUnskip').click()`); await wait(400);
    check('Ajustes: show again', (await saved()).settings?.updates?.skip === '' && /ya salió la/.test(await js(`document.querySelector('#updLine').textContent`)));
    await shot('u3-settings.png');
    await js(`window.__fakeRelease = { status: 403, body: '{"message":"API rate limit exceeded"}' }`);
    await js(`document.querySelector('#updNow').click()`); await wait(800);
    check('failed check is recorded', (await saved()).updates?.error === 'network');
    await js(`window.__fakeRelease = { status: 200, body: ${JSON.stringify(JSON.stringify([rel(`android-v${version}`)]))} }`);
    await js(`document.querySelector('#updNow').click()`); await wait(800);
    check('up to date', /Tienes la última versión/.test(await js(`document.querySelector('#updLine').textContent`)));
    check('up to date: a toast says so', /Ya tienes la última versión/.test(await js(`[...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' | ')`)));
    await js(`document.querySelector('#updToggle').click()`); await wait(300);
    check('turn off: saved', (await saved()).settings?.updates?.check === false);
    const n = await js(`window.__nativeLog.filter((x) => x[0] === 'latestRelease').length`);
    await js(`window.__fakeRelease = { status: 200, body: ${JSON.stringify(releases)} }; document.dispatchEvent(new Event('visibilitychange'))`); await wait(500);
    check('turned off: no automatic check', await js(`window.__nativeLog.filter((x) => x[0] === 'latestRelease').length`) === n);
    await nav('builds');
    check('turned off: no card', await js(`!document.querySelector('#updCard')`));
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  srv.close(); app.exit(fails ? 1 : 0);
});
