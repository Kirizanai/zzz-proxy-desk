// Android 1.8.0: auto-sync with the paired PC, real reminders (battery, Shiyu / Deadly Assault), the activity log,
// "Tus datos" and the Apoyo profile on the phone. Fake Android side: fake-android-preload.cjs.
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apktrust';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
const pc = JSON.parse(fs.readFileSync('/tmp/apkweb/transfer.json', 'utf8'));
// A brand-new agent the phone's own data does not have (id 1999) and Kafka's icon, sent by the PC (provisional).
{
  const prov = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../../app/data/assets/data/provisional.json'), 'utf8'));
  const fresh = { ...prov.agents['1651'], id: 1999, name: 'Agente Nuevo', Icon: 'Agente_Nuevo' };
  const PNG1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  pc.provisional = { agents: { 1999: fresh }, wengines: {}, icons: { 'assets/data/images/agents/thumbs/Kafka.webp': PNG1, 'assets/data/images/agents/thumbs/Agente_Nuevo.webp': PNG1, '../evil.webp': PNG1 } };
  const any6 = pc.builds.find((b) => Object.keys(b.input?.discs || {}).length === 6);
  pc.builds.push({ ...JSON.parse(JSON.stringify(any6)), agentId: '1999', input: { ...JSON.parse(JSON.stringify(any6.input)), agentId: '1999', preferredBuildType: undefined } });
}
const now = Date.now();
pc.notes = { battery: { current: 180, max: 240, restore: 60 * 360 }, fetchedAt: now, engagement: { current: 300, max: 400 }, scratch: true, video: 'done', ridu: { current: 1550, max: 2100, resetAt: now + 3 * 86400e3 } }; // full in 6 h
pc.checkin = { day: new Date(now + 8 * 3600e3).toISOString().slice(0, 10), signed: true };
pc.region = 'prod_gf_us';
const server = (utc) => utc - 5 * 3600e3; // HoYoLAB end times come as server time (UTC-5)
pc.challengeUid = '1000000001';
pc.challenges = {
  cur: { uid: '1000000001', at: now, shiyu: { kind: 'shiyu', start: server(now - 10 * 86400e3), end: server(now + 30 * 3600e3), hasData: false, summary: {}, teams: [] }, assault: { kind: 'assault', start: server(now - 5 * 86400e3), end: server(now + 50 * 3600e3), hasData: true, summary: { score: 18000 }, teams: [] }, errors: {} },
  prev: { uid: '1000000001', at: now, shiyu: { kind: 'shiyu', hasData: true, summary: { score: 20000 }, teams: [] }, assault: { kind: 'assault', hasData: true, summary: { score: 21000 }, teams: [] }, errors: {} },
};
pc.guides = { 1311: { weapons: [], sets: [{ set: 'Astral Voice', name: 'Voz astral', need: 4 }], mains: [{ slot: 'Drive4', wanted: ['ATK%'] }, { slot: 'Drive5', wanted: ['ATK%'] }, { slot: 'Drive6', wanted: ['Energy_Regen'] }], subs: [{ type: 'ATK%', name: 'Ataque' }, { type: 'ATK', name: 'Ataque' }], targets: [{ name: 'Recuperación de Energía', goal: 3.5, percent: false, key: 'energyRegen' }] } };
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
  const toasts = () => js(`[...document.querySelectorAll('.toast')].map((x) => x.textContent).join(' | ')`);
  try {
    await win.loadURL(`${base}/renderer/index.html`); await wait(3500);
    await js(`localStorage.clear(); localStorage.setItem('zzzScore.v1', JSON.stringify({ settings: { lang: 'es' } }))`);
    // 1) Paired PC: opening the app brings the builds by itself.
    await win.webContents.executeJavaScript(`window.__fakePaired = true; window.__fakeTransfer = ${JSON.stringify(JSON.stringify(pc))}`);
    await win.reload(); await wait(800);
    await js(`window.__fakePaired = true; window.__fakeTransfer = ${JSON.stringify(JSON.stringify(pc))}`);
    for (let i = 0; i < 30; i++) { await wait(300); if (await js(`(S.pcBuilds || []).length > 0`)) break; }
    check('opening the app brings the PC builds by itself', await js(`S.pcBuilds.length`) === pc.builds.length, String(await js('S.pcBuilds.length')));
    check('it says what arrived', /Llegaron \d+ builds nuevas/.test(await toasts()), await toasts());
    // Inicio on the phone: opens there, with the battery, "Hoy" and the best builds from the PC.
    await js(`S.view = 'home'; renderRoster(); render()`); await wait(900);
    const home = await js(`(() => { const m = document.querySelector('#main'); return { nav: !!document.querySelector('.tools [data-nav="home"]'), batt: m.querySelector('.dl-batt .batt-num')?.innerText || '', src: [...m.querySelectorAll('.home-src')].map((x) => x.innerText), today: m.querySelector('.home-today')?.innerText || '', builds: m.querySelectorAll('.home-builds [data-pc-agent]').length, link: !!m.querySelector('.dl-batt[data-nav-to]') }; })()`);
    check('Inicio is in the phone menu', home.nav);
    check('battery from the PC\'s last read', /^18\d/.test(home.batt.replace(/\s/g, '')) && home.src.some((x) => /Según tu PC/.test(x)) && !home.link, JSON.stringify(home));
    check('"Hoy" from the PC', /Registro de HoYoLAB/.test(home.today) && /300\/400/.test(home.today) && /1550\/2100/.test(home.today), home.today.replace(/\n/g, ' | '));
    check('best builds from the PC open read-only', home.builds > 0, String(home.builds));
    // 1.12.1: with a channel on, the chips say when the battery is full, today's activity and when Shiyu ends.
    await wait(400);
    const chips = await js(`[...document.querySelectorAll('.hg-chip')].filter((c) => !c.hidden).map((c) => c.innerText.replace(/\\n/g, ' ')).join(' | ')`);
    if (await js(`!!document.querySelector('.home-hero:not(.welcome) .hh-pity')`)) check('phone chips: battery full, activity, Shiyu ends', /Batería llena/.test(chips) && /Actividad diaria 300\/400/.test(chips) && /Shiyu termina en 1 d/.test(chips) && !/\/90/.test(chips), chips);
    else console.log('(no channel on the phone here)', chips);
    { const e = await js(`window.zzz.shiyuEnds()`); check('phone knows when Shiyu ends, from the PC\'s last read', Math.abs(e - (now + 30 * 3600e3)) < 5 * 60e3, String(e)); }
    check('Inicio on the phone: "¿Qué hay de nuevo?" is short', await js(`(() => { const c = document.querySelector('.news-home'); return !c || (c.querySelectorAll('li').length <= 2 && c.offsetHeight < 420 && !!c.querySelector('[data-news-all]') && !!c.querySelector('[data-news-ok]')); })()`));
    const lay = await js(`(() => { const row = document.querySelector('.home-row'); const cols = getComputedStyle(row).gridTemplateColumns.split(' ').length; const cut = [...document.querySelectorAll('.home-today .dl-rows li, .home-card')].some((x) => x.scrollWidth > x.clientWidth + 1); return { cols, cut }; })()`);
    const names = await js(`[...document.querySelectorAll('.hb-name, .hl-name')].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).textOverflow !== 'ellipsis').map((x) => x.textContent)`);
    check('Inicio on the phone: no name runs out of its card', !names.length, names.join(', '));
    check('Inicio on the phone: one column, nothing cut', lay.cols === 1 && !lay.cut, JSON.stringify(lay));
    await shot('t0-home.png');
    await js(`document.querySelector('.home-row').scrollIntoView()`); await wait(300); await shot('t0b-home-cards.png');
    await js(`document.querySelector('.home-row .home-card:last-child').scrollIntoView()`); await wait(300); await shot('t0c-home-last.png');
    const nw = await js(`(() => { const b = (S.pcBuilds || []).find((x) => String(x.agentId || x.result?.agent?.id) === '1999'); return { got: !!b, icon: (window.__assetOverrides || {})['assets/data/images/agents/Kafka.webp'] || '', evil: Object.keys(window.__assetOverrides || {}).some((k) => /evil/.test(k)) }; })()`);
    check('a new agent the phone did not know arrives from the PC', nw.got, JSON.stringify(nw).slice(0, 200));
    check('new agents\' icons come from the PC, nothing else', /^data:image\/png;base64,/.test(nw.icon) && !nw.evil, JSON.stringify(nw).slice(0, 200));
    check('the sync is in the activity log', await js(`window.zzz.activityGet().then((a) => a.entries.some((e) => e.purpose === 'pc' && e.ok))`));
    // 2) Reminders: nothing until turned on; then battery and the two challenges that need it.
    check('reminders are off by default', (await js(`(window.__reminders || []).length`)) === 0);
    await js(`(async () => { const remind = { battery: true, batteryAt: 230, challenges: true, days: 2, time: '00:00' }; S.store.settings = { ...S.store.settings, remind }; await window.zzz.setSettings({ settings: { remind } }); })()`); await wait(400);
    const rem = await js(`window.__reminders`);
    check('battery reminder at the right time', rem.some((x) => /230\/240/.test(x.title) && Math.abs(x.at - (now + 60 * 360e3 - 10 * 360e3)) < 120e3), JSON.stringify(rem.map((x) => [x.title, Math.round((x.at - now) / 60e3)])));
    check('Shiyu (not done) and Deadly Assault (below) are reminded', rem.filter((x) => /todavía no la hiciste|vas con 18/.test(x.body)).length === 2, JSON.stringify(rem.map((x) => x.body)));
    check('reminders come before the end', rem.every((x) => x.at > now));
    // 3) Settings: auto-sync, reminders, transparency and your data.
    await js(`S.view = 'settings'; render()`); await wait(900);
    check('auto-sync switch, on by default', await js(`document.querySelector('#setAutoSync')?.checked === true`));
    await wait(800); const nextTxt = await js(`document.querySelector('#remNext')?.innerText || ''`);
    check('reminders card lists what is coming', /230\/240/.test(nextTxt) && /Se reinicia/.test(nextTxt), nextTxt.replace(/\n/g, ' | '));
    check('privacy card: what it does and does not', await js(`document.querySelectorAll('.pv-facts li.no').length >= 2`));
    await wait(500);
    check('activity card starts closed', await js(`document.querySelector('#actDetails')?.open === false`));
    await js(`document.querySelector('#actDetails summary').click()`); await wait(300);
    check('activity card lists the sites', /Tu PC/.test(await js(`document.querySelector('#actBody')?.innerText || ''`)), (await js(`document.querySelector('#actBody')?.innerText || ''`)).slice(0, 120));
    check('your data card shows sizes', await js(`document.querySelectorAll('#myDataBody .md-list li').length`) >= 1);
    check('the phone settings have what is new in 1.12.1', /1\.12\.1/.test(await js(`document.querySelector('.news-card .news-head')?.innerText || ''`)), await js(`document.querySelector('.news-card')?.innerText || 'none'`));
    await shot('t1-settings.png');
    await js(`document.querySelector('#remSec').scrollIntoView()`); await wait(300); await shot('t2-reminders.png');
    await js(`document.querySelector('#actSec').scrollIntoView()`); await wait(300); await shot('t3-activity.png');
    // 4) Turning auto-sync off is kept.
    await js(`(() => { const c = document.querySelector('#setAutoSync'); c.checked = false; c.dispatchEvent(new Event('change')); })()`); await wait(300);
    check('auto-sync off is saved', await js(`JSON.parse(localStorage.getItem('zzzScore.v1')).settings.autoSync === false`));
    // 5) Apoyo profile from the PC's guide (Astra Yao, if the PC sent her build).
    if (pc.builds.some((b) => b.agentId === '1311')) {
      const b = await js(`window.zzz.pcBuild('1311').then((x) => ({ t: x.result.buildType, g: x.result.supportGuided }))`);
      check('a support from the PC is rated as Apoyo with its guide', b.t === 'Support' && b.g === true, JSON.stringify(b));
      // "¿Cómo se calcula?" on the phone.
      await js(`window.zzz.pcBuild('1311').then((build) => { S.showcaseDetail = { kind: 'pc', from: S.view, build, at: Date.now() }; S.view = 'showcase'; render(); })`); await wait(1500);
      await js(`window.scrollTo(0, 0); document.querySelector('#main')?.scrollTo?.(0, 0)`); await wait(300);
      const alt = await js(`document.querySelector('#profAlt')?.innerText || ''`);
      check('a PC build on the phone shows the other profiles (read-only)', /Con otros perfiles:/.test(alt) && /Crítico|Anomalía/.test(alt) && true, alt);
      await shot('t4-build-header.png');
      // The profile of a PC build can be switched on the phone (kept on the phone, also after a sync).
      const before = await js(`S.showcaseDetail.build.result.buildType`);
      const target = await js(`document.querySelector('#profAlt [data-prof]')?.dataset.prof || ''`);
      check('a PC build offers the other profiles to switch', !!target, target);
      if (target) {
        await js(`document.querySelector('#profAlt [data-prof]').click()`); await wait(1200);
        const after = await js(`S.showcaseDetail.build.result.buildType`);
        check('…and switching works on the phone', after === target && after !== before, `${before} → ${after}`);
        const again = await js(`window.zzz.pcBuild('1311').then((b) => b.result.buildType)`);
        check('…and is kept', again === target, again);
        await js(`window.zzz.setPcPref('1311', null).then((b) => { S.showcaseDetail = { ...S.showcaseDetail, build: b }; render(); })`); await wait(800);
      }
      await js(`document.querySelector('#profHelp').click()`); await wait(500);
      const ph = await js(`(() => { const m = document.querySelector('#phModal'); return { open: m && !m.hidden, on: m?.querySelector('.ph-tab.on')?.dataset.ph, w: m?.querySelector('.ph-inner').scrollWidth, cw: m?.querySelector('.ph-inner').clientWidth }; })()`);
      check('the help opens on the phone on Apoyo, without sideways scroll', ph.open && ph.on === 'Support' && ph.w <= ph.cw + 1, JSON.stringify(ph));
      await shot('t5-help.png');
      await js(`document.querySelector('#phClose').click()`); await wait(200);
      await js(`S.view = 'settings'; render()`); await wait(900);
    }
    // 6) Delete everything asks twice.
    await js(`document.querySelector('#mdWipe').click()`); await wait(200);
    check('delete asks for a second tap', await js(`!document.querySelector('#mdConfirm').hidden && !!localStorage.getItem('zzzScore.v1')`));
    await js(`document.querySelector('#mdWipe').click()`); await wait(2500);
    check('second tap deletes the data', await js(`!localStorage.getItem('zzzScore.v1') || !JSON.parse(localStorage.getItem('zzzScore.v1')).pcBuilds || !Object.keys(JSON.parse(localStorage.getItem('zzzScore.v1')).pcBuilds).length`));
  } catch (e) { console.error('ERR', e); fails++; }
  console.log(fails ? `${fails} failed` : 'all passed');
  srv.close(); app.exit(fails ? 1 : 0);
});
