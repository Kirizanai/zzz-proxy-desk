// HoYoLAB signed in on the phone itself (1.10.0), with a fake Android side (fake-android-preload.cjs): sign in,
// builds, battery, Señales, challenges, the most recent read between phone and PC, closing the session, an expired
// session, "Borrar mis datos". The fake answers carry a made-up secret next to the data: it must never be kept.
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkhoyo';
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
  const toasts = () => js(`[...document.querySelectorAll('.toast')].map((x) => x.textContent).join(' | ')`);
  const nav = async (v) => { await js(`document.querySelector('#menuBtn')?.click()`); await wait(250); await js(`document.querySelector('[data-nav="${v}"]')?.click()`); await wait(700); };
  const stored = () => js(`localStorage.getItem('zzzScore.v1') || ''`);
  const until = async (cond, ms = 9000) => { for (let i = 0; i < ms / 200; i++) { if (await js(cond)) return true; await wait(200); } return false; };
  try {
    await win.loadURL(`${base}/renderer/index.html`); await wait(3500);
    await js(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('zzzScore.v1', JSON.stringify({ settings: { lang: 'es' } }))`); await win.reload(); await wait(3500);

    // 1) A new phone: the welcome screen, Inicio and Ajustes offer HoYoLAB here and the PC.
    check('welcome screen offers HoYoLAB on the phone', await js(`!!document.querySelector('.empty [data-go="hoyo"]')`));
    await nav('settings');
    check('Ajustes has "HoYoLAB en el celular" with Conectar', await js(`!!document.querySelector('#hoyoApk [data-go="hoyo"]')`));
    check('…and says to sign in only on your own phone', /solo en tu propio teléfono/.test(await js(`document.querySelector('#hoyoApk').innerText`)));
    await shot('h0-settings.png');

    // 1b) The paired PC has HoYoLAB connected: HoYoLAB keeps one web session, so the phone warns first.
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify({ app: 'zzz-score', v: 1, builds: [], hoyoConnected: true }))}; window.zzz.transferSync().catch(() => {})`); await wait(1200);
    await nav('settings');
    check('Ajustes warns that the PC has HoYoLAB connected', /Tu PC tiene HoYoLAB conectado/.test(await js(`document.querySelector('#hoyoApk')?.innerText || ''`)));
    await js(`document.querySelector('#hoyoApk [data-go="hoyo"]').click()`); await wait(400);
    check('…and so does the sign-in notice', await js(`!!document.querySelector('#hnPc')`));
    await js(`document.querySelector('#hnCancel').click()`); await wait(300);
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify({ app: 'zzz-score', v: 1, builds: [], hoyoConnected: false }))}; window.zzz.transferSync().catch(() => {})`); await wait(1200);
    await nav('settings');
    check('without HoYoLAB on the PC: the plain recommendation', /¿Usas la PC\?/.test(await js(`document.querySelector('#hoyoApk')?.innerText || ''`)));

    // 2) Sign in: the phone's own notice (no automatic check-in option), then the builds come in.
    await js(`document.querySelector('#hoyoApk [data-go="hoyo"]').click()`); await wait(400);
    const notice = await js(`document.querySelector('#hoyoNotice .hn-list')?.innerText || ''`);
    check('the notice is the phone one', /solo en tu propio teléfono/.test(notice) && /no reclama recompensas/i.test(notice) && /Google/.test(notice), notice.slice(0, 120));
    check('no automatic check-in option on the phone', await js(`!document.querySelector('#hnCheckin')`));
    await shot('h1-notice.png');
    await js(`document.querySelector('#hnGo').click()`);
    check('builds arrive from HoYoLAB', await until(`S.builds.has('1601')`), await toasts());
    const b = JSON.parse(await stored()).builds?.['1601'];
    await nav('settings');
    check('kept as your own build, marked as read on the phone', b?.source === 'hoyolab' && b.phone === true);
    check('Ajustes shows the account (UID hidden in the middle)', await until(`/Proxy/.test(document.querySelector('#hoyoApk')?.innerText || '') && /10•+01/.test(document.querySelector('#hoyoApk')?.innerText || '')`));
    check('the plan arrived (Comparar guías / Plan profile)', await js(`!!JSON.parse(localStorage.getItem('zzzScore.v1')).phoneGuides['1601']`));
    await win.reload(); await wait(3500);
    check('after a restart it is still your own build (not moved to the PC group)', await js(`S.builds.has('1601') && !(S.pcBuilds || []).some((c) => c.agentId === '1601')`));

    // 3) Battery and "Hoy" read on the phone.
    check('battery read on the phone', await until(`S.notes?.connected && S.notes.fromPc === false`));
    await nav('home'); await wait(500);
    check('Inicio says it was read from HoYoLAB', /Leído de HoYoLAB/.test(await js(`document.querySelector('#main').innerText`)));
    await shot('h2-home.png');

    // 4) Señales and challenges.
    await js(`window.zzz.signalsFetch()`);
    check('Señales read on the phone', await until(`!!S.signals?.view || !!JSON.parse(localStorage.getItem('zzzScore.v1')).signals?.snapshot`, 15000));
    const ch = await js(`window.zzz.getChallenges({ force: true })`);
    check('Shiyu and Deadly Assault read on the phone', !!ch?.shiyu && !!ch?.assault, JSON.stringify(ch?.errors || {}));

    // 5) Only reads from the fixed list, never anything that changes the account.
    const ops = await js(`[...new Set(window.__nativeLog.filter((x) => x[0] === 'hoyoCall').map((x) => x[1]))]`);
    const allowed = ['status', 'basicList', 'details', 'notes', 'checkinInfo', 'checkinHome', 'gachaIndex', 'gachaCurrent', 'gachaHistory', 'shiyu', 'assault'];
    check('only reads from the fixed list', ops.every((o) => allowed.includes(o)), ops.join(','));
    check('claiming the check-in is not possible on the phone', /no está disponible/i.test(await js(`window.zzz.claimCheckin().then(() => 'claimed', (e) => e.message)`)));

    // 6) The session never reaches what the app keeps or exports.
    const exp = await (async () => { await js(`window.__sharedText = ''; window.zzz.myDataExport()`); await wait(400); return js(`window.__sharedText || ''`); })();
    check('the made-up secret is in no saved data', !/FAKESECRET|ltoken|cookie_token|ltuid|account_id/.test(await stored()));
    check('…nor in "Exportar mis datos"', exp.length > 100 && !/FAKESECRET|ltoken|cookie_token|ltuid|account_id/.test(exp));
    check('…nor in the activity log (site only)', !/FAKESECRET|\?|uid=/.test(await js(`JSON.stringify(localStorage.getItem('zzzScore.activity') || '')`)));

    // 7) The PC's data: the most recent battery read wins.
    const pcOld = { app: 'zzz-score', v: 1, builds: [], notes: { battery: { current: 10, max: 240, restore: 9000 }, fetchedAt: Date.now() - 86400e3 }, region: 'prod_gf_eu' };
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify(pcOld))}; window.zzz.transferSync().catch(() => {})`); await wait(800);
    check('an older PC read does not replace the phone\'s', await js(`JSON.parse(localStorage.getItem('zzzScore.v1')).notes.src === 'phone'`));
    const pcNew = { ...pcOld, notes: { ...pcOld.notes, fetchedAt: Date.now() + 1000 } };
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify(pcNew))}; window.zzz.transferSync().catch(() => {})`); await wait(800);
    check('a newer PC read does', await js(`(() => { const n = JSON.parse(localStorage.getItem('zzzScore.v1')).notes; return n.src !== 'phone' && n.battery.current === 10; })()`));
    check('…and the region stays the signed-in account\'s', await js(`JSON.parse(localStorage.getItem('zzzScore.v1')).region === 'prod_gf_us'`));

    // 8) An expired session: the phone forgets it and says so.
    await js(`window.__fakeHoyo.fail = { notes: 10001 }; window.zzz.fetchNotes()`); await wait(800);
    check('expired session: closed and the native session deleted', await js(`!JSON.parse(localStorage.getItem('zzzScore.v1')).hoyo.connected && window.__nativeLog.some((x) => x[0] === 'hoyoLogout')`));
    await nav('settings');
    check('Ajustes offers to connect again, with the reason', await js(`!!document.querySelector('#hoyoApk [data-go="hoyo"]') && /se cerró/.test(document.querySelector('#hoyoApk').innerText)`));
    check('your builds stay', await js(`S.builds.has('1601')`));

    // 9) Sign in again and "Desconectar".
    await js(`window.__fakeHoyo.fail = null; document.querySelector('#hoyoApk [data-go="hoyo"]').click()`); await wait(300);
    await js(`document.querySelector('#hnGo').click()`);
    check('signed in again', await until(`!!document.querySelector('#hoyoApkOut')`));
    await wait(1500);
    await js(`window.__nativeLog.length = 0; document.querySelector('#hoyoApkOut').click()`); await wait(600);
    check('"Desconectar" deletes the native session', await js(`window.__nativeLog.some((x) => x[0] === 'hoyoLogout')`));
    check('…the phone\'s own reads are put away', await js(`(() => { const s = JSON.parse(localStorage.getItem('zzzScore.v1')); return !s.hoyo.connected && s.notes?.src !== 'phone' && !Object.keys(s.phoneGuides).length; })()`));
    check('…and says so', /Borré la sesión de este teléfono/.test(await toasts()), await toasts());
    await shot('h3-out.png');

    // 10) Closed by itself (30 days): the app notices it when it opens.
    await js(`(() => { const s = JSON.parse(localStorage.getItem('zzzScore.v1')); s.hoyo = { connected: true, uid: '1000000001', region: 'prod_gf_us', lastSync: new Date().toISOString() }; localStorage.setItem('zzzScore.v1', JSON.stringify(s)); })()`);
    await win.reload(); await wait(3500);
    await js(`window.__fakeHoyo = { session: false }`);
    await wait(2500);
    check('a session closed by Android is forgotten when the app opens', await until(`!JSON.parse(localStorage.getItem('zzzScore.v1')).hoyo.connected`, 6000));

    // 11) Cancelling the sign-in window says so, without an error.
    await nav('settings');
    await js(`window.__fakeHoyo = { cancel: true }; document.querySelectorAll('.toast').forEach((x) => x.remove()); document.querySelector('#hoyoApk [data-go="hoyo"]').click()`); await wait(300);
    await js(`document.querySelector('#hnGo').click()`); await wait(800);
    check('closing the sign-in window: a plain message', /No se completó el inicio de sesión/.test(await toasts()), await toasts());

    // 12) "Borrar mis datos" also closes HoYoLAB.
    await js(`sessionStorage.removeItem('fakeHoyoLogout'); window.zzz.myDataWipe()`).catch(() => {}); await wait(3500);
    check('"Borrar mis datos" closes HoYoLAB too', !!(await js(`sessionStorage.getItem('fakeHoyoLogout')`)));
  } catch (e) {
    console.log('FAIL crashed', e.stack); fails++;
  }
  console.log(fails ? `${fails} failed` : 'all passed');
  srv.close(); app.exit(fails ? 1 : 0);
});
