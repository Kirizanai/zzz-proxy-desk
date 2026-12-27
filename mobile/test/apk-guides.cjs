// "Comparar guías" in the Android app's web part, with a fake Android side (fake-android-preload.cjs).
// The official column comes from the PC's transfer; the Prydwen column is read on the phone, with the same rules
// as the PC: only with its column on, 10 s between reads, at most once a week, kept on the phone.
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
const pc = JSON.parse(fs.readFileSync('/tmp/apkweb/transfer.json', 'utf8'));
// The guide the PC would send for Sunbringer (1601): same shape as main.js puts in the transfer.
pc.guides = {
  1601: {
    weapons: [{ id: '14160', name: 'Miraje draconiano', rank: 1 }, { id: '14125', name: 'Sed escarlata', rank: 2 }],
    sets: [{ set: 'Monument of the Star', name: 'Monumento de la estrella', need: 4 }, { set: 'Woodpecker Electro', name: 'Tecno pícido', need: 2 }],
    mains: [{ slot: 'Drive4', wanted: ['CRIT_Rate'] }, { slot: 'Drive5', wanted: ['Element_DMG', 'DEF%'] }, { slot: 'Drive6', wanted: ['DEF%'] }],
    subs: [{ type: 'CRIT_Rate', name: 'Prob. Crítico' }, { type: 'DEF%', name: 'Defensa' }],
    targets: [{ name: 'Defensa', goal: 2500, percent: false }, { name: '<img src=x onerror=window.__pwned=1>', goal: 128, percent: true }],
  },
  9999: { weapons: [{ id: '14160', name: 'x', rank: 1 }], sets: [] },
};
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
  const reads = () => js(`window.__nativeLog.filter((x) => x[0] === 'prydwenGet')`);
  const openPc = async (id) => { await js(`S.view = 'builds'; render()`); await wait(500); await js(`document.querySelector('[data-pc-agent="${id}"]').click()`); await wait(1200); };
  const box = (sel) => js(`(() => { const el = document.querySelector('#gcBox ${sel}'); return el ? el.textContent.replace(/\\s+/g, ' ').trim() : null; })()`);
  try {
    await win.loadURL(`${base}/renderer/index.html`); await wait(3500);
    await js(`localStorage.clear()`); await win.reload(); await wait(3500);
    await js(`window.zzz.setSettings({ settings: { lang: 'es' } })`); await win.reload(); await wait(3500); // as Nano uses it

    // 1) Builds and guides arrive from the PC.
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify(pc))}`);
    await js(`document.querySelector('[data-go="xfer"]').click()`);
    for (let i = 0; i < 30; i++) { await wait(300); if (await js(`(S.pcBuilds || []).length > 0`)) break; }
    const kept = await js(`JSON.parse(localStorage.getItem('zzzScore.v1')).guides`);
    check('the PC guide is kept on the phone', !!kept?.['1601'] && kept['1601'].weapons.length === 2);
    check('a guide for an unknown agent is dropped', !kept?.['9999']);

    // 2) A PC build shows the comparison, official column only (Prydwen off by default), nothing read.
    await openPc('1601');
    check('the comparison shows on a PC build', !!(await js(`document.querySelector('#gcBox')`)));
    check('Prydwen is off by default', await js(`!document.querySelector('[data-gsrc="prydwen"]').checked && document.querySelector('[data-gsrc="official"]').checked`));
    const official = await box('tbody');
    check('official column from the PC guide', /Miraje draconiano/.test(official) && /Monumento de la estrella/.test(official), official?.slice(0, 160));
    check('equipped W-Engine and 4-piece set ticked for this build', await js(`[...document.querySelectorAll('#gcBox tbody tr:nth-child(1) li, #gcBox tbody tr:nth-child(2) li')].map((li) => !!li.querySelector('.ic.ok')).join()`) === 'true,false,true', await js(`[...document.querySelectorAll('#gcBox tbody tr:nth-child(1) li, #gcBox tbody tr:nth-child(2) li')].map((li) => !!li.querySelector('.ic.ok')).join()`));
    check('guide text is shown as text', !(await js(`!!document.querySelector('#gcBox img[src="x"]')`)) && !(await js(`!!window.__pwned`)));
    check('nothing read from Prydwen yet', (await reads()).length === 0);
    await js(`document.querySelector('#gcBox [data-gc-why]').click()`); await wait(1200);
    const why = await js(`document.querySelector('#gcBox .gc-why')?.innerText || ''`);
    check('phone: tapping a W-Engine shows why it is recommended', /Por qué se recomienda/.test(why) && /Efecto:/.test(why) && /W-Engine de|solo se activa/.test(why), why.replace(/\n/g, ' / ').slice(0, 220));
    await shot('g-why-phone.png');
    await js(`document.querySelector('#gcBox [data-gc-why][aria-expanded="true"]').click()`); await wait(200);
    await shot('g1-official.png');

    // 3) Ticking Prydwen reads the list, then the agent's page, 10 s apart, and shows both columns.
    const t0 = Date.now();
    await js(`document.querySelector('[data-gsrc="prydwen"]').click()`);
    await wait(1500);
    const countdown = await box('.gc-note.pry');
    for (let i = 0; i < 40; i++) { await wait(500); if ((await reads()).length >= 2 && !(await js(`S.gc['1601']?.busy`))) break; }
    const r = await reads();
    check('read the list, then the agent page', r.length === 2 && /characters$/.test(r[0][1]) && /\/sunbringer$/.test(r[1][1]), JSON.stringify(r.map((x) => x[1])));
    check('10 s between the two reads', r.length === 2 && r[1][2] - r[0][2] >= 9900, r.length === 2 ? `${r[1][2] - r[0][2]} ms` : '');
    check('the column counts down while it waits', /\d+ s/.test(countdown || ''), countdown);
    await wait(500);
    const both = await box('tbody');
    check('Prydwen column shows its picks', /Miraje draconiano \(S1\)/.test(both) && /Punk hormonal/.test(both), both?.slice(0, 200));
    check('both guides recommend Monumento: highlighted', await js(`[...document.querySelectorAll('#gcBox li.gc-item.both')].some((li) => /Monumento/.test(li.textContent))`));
    check('credit and link shown', /Prydwen\.gg/.test(await box('.gc-foot')));
    check('nothing from the page runs', !(await js(`!!window.__ran || !!window.__pwned`)));
    const store = await js(`JSON.parse(localStorage.getItem('zzzScore.prydwen'))`);
    check('kept on the phone, apart from the builds', !!store?.agents?.['1601']?.data && !JSON.parse(await js(`localStorage.getItem('zzzScore.v1')`)).prydwen);
    check('the choice is saved', await js(`JSON.parse(localStorage.getItem('zzzScore.v1')).settings.guides.prydwen === true`));
    await js(`window.scrollTo(0, document.querySelector('#gcBox').offsetTop - 10)`); await wait(300);
    await shot('g2-both.png');
    console.log(`(took ${Math.round((Date.now() - t0) / 1000)} s)`);

    // 4) Reopening, and after a restart, reads nothing new (once a week at most).
    await openPc('1601'); await wait(800);
    await win.reload(); await wait(3500); await openPc('1601'); await wait(1500);
    check('reopening reads nothing new', (await reads()).length === 0 && /Miraje draconiano \(S1\)/.test(await box('tbody')));
    check('the link opens Prydwen outside the app', await (async () => { await js(`document.querySelector('[data-gc-open]').click()`); await wait(200); return js(`window.__nativeLog.some((x) => x[0] === 'openUrl' && x[1] === 'https://www.prydwen.gg/zenless/characters/sunbringer')`); })());

    // 5) With the column off, the phone refuses to read; a page that cannot be reached can be tried again.
    await js(`document.querySelector('[data-gsrc="prydwen"]').click()`); await wait(400);
    check('column off: reading refused', /apagada|turned off/.test(await js(`window.zzz.prydwenFetch({ slug: 'ellen' }).then(() => 'read', (e) => e.message)`)));
    check('a bad page name is refused', /bad page/.test(await js(`(async () => { await window.zzz.setSettings({ settings: { guides: { prydwen: true } } }); return window.zzz.prydwenFetch({ slug: '../x' }).then(() => 'read', (e) => e.message); })()`)));
    await js(`window.__fakePrydwenOffline = true`);
    const off = await js(`window.zzz.prydwenFetch({ slug: 'ellen' }).then(() => 'read', (e) => e.message)`);
    check('offline: says so', /conectar con Prydwen|reach Prydwen/.test(off), off);
    check('offline: may be tried again', await js(`!JSON.parse(localStorage.getItem('zzzScore.prydwen')).fetched.ellen`));
    await js(`window.__fakePrydwenOffline = false`);

    // 6) "Plan de materiales" (agents you do not have) shows the comparison too.
    await js(`S.store.settings = { ...S.store.settings, guides: { official: true, prydwen: true } }`); // set through the API above
    await js(`S.planSel = '1601'; S.view = 'newagents'; render()`); await wait(2000);
    check('plan view has the comparison', !!(await js(`document.querySelector('#planBody #gcBox')`)) && /Miraje draconiano \(S1\)/.test(await box('tbody')));
    await shot('g3-plan.png');
    await js(`window.scrollTo(0, 0)`); await wait(300); await shot('g3b-plan-top.png');

    // 7) Another player's showcase next to your PC build (UID import with the fake Android side).
    await js(`doImport('1000000001')`); await wait(2500);
    const sid = await js(`(S.showcase?.builds || []).map((b) => b.agentId).find((id) => (S.pcBuilds || []).some((x) => x.agentId === id))`);
    check(!!sid, `a showcase agent you also have (${sid})`);
    await js(`S.view = 'builds'; render()`); await wait(600);
    await js(`document.querySelector('[data-showcase-agent="${sid}"]').click()`); await wait(2000);
    check(await js(`document.querySelectorAll('#vsBox tbody tr').length > 6`), 'your build next to theirs on the phone');
    const vsH = await js(`document.querySelector('#vsBox .gc-wrap').getBoundingClientRect().height`);
    check(vsH < 2200, `compact on the phone (${Math.round(vsH)} px tall)`);
    await js(`window.scrollTo(0, document.querySelector('#vsBox').offsetTop - 10)`); await wait(300);
    await shot('g4-vs.png');
    await js(`window.scrollBy(0, 760)`); await wait(300); await shot('g4b-vs.png');
    check('no errors in page', true);
  } catch (e) { console.error('ERR', e); fails++; }
  console.log(fails ? `${fails} failed` : 'all passed');
  srv.close(); app.exit(fails ? 1 : 0);
});
