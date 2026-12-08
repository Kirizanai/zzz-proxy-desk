// Señales (Signal Search) on the PC: reading the official tool (simulated with real-shaped replies), local copy,
// view, share card, CSV/JSON export, alerts (new S, close to pity, channel ending) and Settings. Spanish and English.
// run: ZZZ_USERDATA=/tmp/ud11 ZZZ_DEVSCRIPT=$PWD/test/devshots-v11.cjs ZZZ_SHOTDIR=/tmp/shots11 electron app
const fs = require('fs'), path = require('path'), os = require('os');
const electron = require('electron');
const hoyo = require('../app/src/hoyolab.js');
const F = require('./fixtures-gacha.cjs');
module.exports = async ({ app, win, store, fetchSignals, checkSignalAlerts, saveStore }) => {
  const out = process.env.ZZZ_SHOTDIR;
  // HoYoLAB portraits: served from ZZZ_FACES (stand-in pictures) if given, otherwise refused at once, so the
  // app falls back to its own pictures as it does offline.
  electron.session.defaultSession.protocol.handle('https', async (req) => {
    const u = new URL(req.url);
    if (u.hostname !== 'act-webstatic.hoyoverse.com') return electron.net.fetch(req, { bypassCustomProtocolHandlers: true });
    const f = process.env.ZZZ_FACES && path.join(process.env.ZZZ_FACES, path.basename(u.pathname));
    if (f && fs.existsSync(f)) return new Response(fs.readFileSync(f), { headers: { 'content-type': 'image/png' } });
    return new Response('', { status: 404 });
  });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (c) => win.webContents.executeJavaScript(c);
  const shot = async (n) => { await wait(250); fs.writeFileSync(path.join(out, n), (await win.webContents.capturePage()).toPNG()); };
  let fails = 0;
  // If the app was already in the middle of its own automatic Señales read, fetchSignals hands back that read,
  // which started before the test changed the fixtures: then read once more.
  const fetchNow = async () => { const before = asked.index; const r = await fetchSignals({ reason: 'test' }); return asked.index === before ? fetchSignals({ reason: 'test' }) : r; };
  const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
  // notifications are counted instead of shown
  const shown = [];
  electron.Notification.isSupported = () => true;
  electron.Notification.prototype.show = function () { shown.push(`${this.title} | ${this.body}`); };
  // simulated official tool
  let index = JSON.parse(JSON.stringify(F.index)); let cur = JSON.parse(JSON.stringify(F.cur));
  const asked = { index: 0, cur: 0, hist: [] };
  hoyo.status = async () => ({ connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60 });
  hoyo.gachaIndex = async () => { asked.index++; return JSON.parse(JSON.stringify(index)); };
  hoyo.gachaCurrent = async (_st, n) => { asked.cur++; return JSON.parse(JSON.stringify(cur[n] || { list: [] })); };
  hoyo.gachaHistory = async (_st, n, vers) => { asked.hist.push(`${n}:${vers.join(',')}`); return F.hist(Number(n), vers); };
  hoyo.notes = async () => { throw Object.assign(new Error('offline'), { retcode: -1 }); };
  try {
    store.hoyolab = { connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60 };
    store.signals = { records: [], histDone: {}, poolTotals: {}, alerts: {} };
    await wait(2000);

    // first read: everything, no alerts for old S-Ranks
    await fetchNow();
    const sg = store.signals;
    check('first read keeps every S-Rank', sg.records.length === 143, sg.records.length);
    check('first read asks every channel and past version', asked.index === 1 && asked.cur === 6 && asked.hist.length >= 10, JSON.stringify(asked).slice(0, 200));
    check('no alerts for old S-Ranks', !shown.some((x) => /S nueva|New S/.test(x)), shown.join(' / '));
    // second read: only the latest past version again
    asked.hist = [];
    await fetchNow();
    check('second read re-asks only the most recent past version', asked.hist.length === 5 && asked.hist.every((x) => x.split(':')[1].split(',').length === 1), asked.hist.join(' '));

    // view
    await js(`S.view = 'signals'; renderRoster(); render();`); await wait(900);
    const txt = await js(`document.querySelector('#main').innerText.replace(/\\s+/g, ' ')`);
    check('channels shown', /Canal exclusivo/.test(txt) && /Canal amplificado/.test(txt) && /Canal Bangbú/.test(txt) && /Canal estable/.test(txt));
    check('totals and resources', /6\.731|6,731|6731/.test(txt) && /Policromías/.test(txt) && /Boopones/.test(txt));
    check('pity and next S', /S garantizada en máximo 65/.test(txt) && /Próxima S: 50\/50/.test(txt));
    check('luck and 50/50', /15 de 44 \(34 %\)/.test(txt) && /Menos suerte que el promedio/.test(txt));
    check('planner', /22/.test(txt) && /Te faltan 43 tiradas/.test(txt) && /Te faltan 133 tiradas/.test(txt), txt.match(/Te faltan[^)]*\)/g)?.join(' / '));
    check('live channel countdown and upcoming', /termina en \d+ d/.test(txt) && /Próximos canales/.test(txt));
    await shot('s1-top.png');
    await js(`document.querySelector('.sg-plan').scrollIntoView({ block: 'start' })`); await shot('s2-planner.png');
    await js(`document.querySelector('#sgHist').scrollIntoView({ block: 'start' })`); await shot('s3-history.png');
    // grid of faces (default): every S of the channel, pity colour, pull number, 50/50 mark
    check('upcoming agent/W-Engine names come from the names list, not the id', await js(`sgItem({ kind: 'agent', id: '1651' }).name === 'Kafka' && /^(Réquiem arácnido|Requiem Araneae)$/.test(sgItem({ kind: 'wengine', id: '14165' }).name) && sgItem({ kind: 'agent', id: '9999' }).name === '9999'`));
    const cardW = await js(`Math.min(...[...document.querySelectorAll('.sg-grid > *')].map((c) => c.getBoundingClientRect().width))`);
    check('channel cards keep their width (not squeezed by the face grid)', cardW >= 280, cardW);
    const tiles = await js(`document.querySelectorAll('#sgHist .sgt').length`);
    check('grid is the default and shows the channel', tiles === 73, tiles);
    check('grid tile parts', await js(`(() => { const t = document.querySelector('#sgHist .sgt'); return !!t.querySelector('.sgt-face') && /^\\d+$/.test(t.querySelector('.sgt-pity').textContent) && /^#\\d+$/.test(t.querySelector('.sgt-no').textContent) && /^(lo|mid|hi)$/.test([...t.classList].find((c) => c !== 'sgt')); })()`));
    check('agent faces: HoYoLAB portrait, own picture if offline', await js(`[...document.querySelectorAll('#sgHist img.sgt-face.agent')].every((i) => i.dataset.fallback && (/role_square_avatar_\\d+\\.png$/.test(i.getAttribute('src')) || (i.dataset.fellBack === '1' && i.getAttribute('src') === i.dataset.fallback)))`));
    check('50/50 marks', await js(`document.querySelectorAll('#sgHist .sgt-mark.won').length`) === 15 && await js(`document.querySelectorAll('#sgHist .sgt-mark.lost').length`) === 29);
    await js(`document.querySelector('#sgSort').value = 'pityLow'; document.querySelector('#sgSort').dispatchEvent(new Event('change'))`); await wait(200);
    const pities = await js(`[...document.querySelectorAll('#sgHist .sgt-pity')].map((b) => +b.textContent)`);
    check('sort by lowest pity', pities.every((p, i) => !i || pities[i - 1] <= p), pities.slice(0, 6).join(','));
    check('sort is remembered', await js(`S.store.settings.signals.histSort`) === 'pityLow');
    await js(`document.querySelector('[data-sg-filter="lost"]').click()`); await wait(200);
    check('filter: only lost 50/50', await js(`(() => { const t = [...document.querySelectorAll('#sgHist .sgt')]; return t.length === 29 && t.every((x) => x.querySelector('.sgt-mark.lost')); })()`));
    await shot('s3b-grid.png');
    await js(`document.querySelector('[data-sg-filter="all"]').click()`); await wait(150);
    await js(`document.querySelector('#sgSort').value = 'new'; document.querySelector('#sgSort').dispatchEvent(new Event('change'))`); await wait(150);
    // list view (the previous one), remembered too
    await js(`document.querySelector('[data-sg-view="list"]').click()`); await wait(200);
    check('list view kept', await js(`document.querySelectorAll('.sg-rec').length`) === 30 && await js(`S.store.settings.signals.histView`) === 'list');
    await js(`document.querySelector('#sgMore').click()`); await wait(200);
    check('show more', await js(`document.querySelectorAll('.sg-rec').length`) === 73);
    await js(`document.querySelector('[data-sg-tab="WEAPON_UP"]').click()`); await wait(200);
    check('W-Engine tab', await js(`document.querySelectorAll('.sg-rec').length`) === 30 && /Perdiste el 75\/25/.test(await js(`document.querySelector('#sgHist').innerText`)));
    await js(`document.querySelector('[data-sg-tab="CHARACTER_UP"]').click()`); await wait(200);
    // agent row opens the build or the plan
    await js(`document.querySelector('[data-sg-agent="1601"]').click()`); await wait(500);
    check('S-Rank row opens the agent plan', await js(`S.view`) === 'newagents' && await js(`S.planSel`) === '1601');
    await js(`S.view = 'signals'; render();`); await wait(400);

    // share card
    await js(`document.querySelector('#sgShare').click()`); await wait(1200);
    check('share card shown', await js(`!document.querySelector('#sgShareModal').hidden && /6\\.?731|6,731/.test(document.querySelector('#sgCard').innerText)`));
    check('UID hidden by default', await js(`/100•+001/.test(document.querySelector('#sgCard').innerText)`));
    await shot('s4-share-all.png');
    await js(`(() => { const s = document.querySelector('#sgcCh'); s.value = 'CHARACTER_UP'; s.dispatchEvent(new Event('change')); })()`); await wait(800);
    await shot('s5-share-exclusive.png');
    const cap = await js(`(async () => { const r = document.querySelector('#sgCard').getBoundingClientRect(); return (await window.zzz.shareCapture({ x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) })).length; })()`);
    check('share card captures as an image', cap > 20000, cap);
    await js(`document.querySelector('#sgcClose').click()`); await wait(200);

    // export
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sg-'));
    let savePath = path.join(tmp, 'x.csv');
    electron.dialog.showSaveDialog = async () => ({ canceled: false, filePath: savePath });
    await js(`window.zzz.signalsExport('csv')`);
    const csv = fs.readFileSync(savePath, 'utf8');
    check('CSV export', csv.split('\r\n').filter(Boolean).length === 144 && /^﻿Canal,Versión,Fecha/.test(csv) && /Canal exclusivo,1\.0,/.test(csv), csv.slice(0, 120));
    savePath = path.join(tmp, 'x.json');
    await js(`window.zzz.signalsExport('json')`);
    const j = JSON.parse(fs.readFileSync(savePath, 'utf8'));
    check('JSON export', j.kind === 'signal-search' && j.records.length === 143 && j.records[0].pity === 71);

    // alert: a new S-Rank that lost the 50/50
    shown.length = 0;
    const ex = index.type_stats.find((x) => x.gacha_type === 'GACHA_TYPE_CHARACTER_UP');
    ex.total_count = '4975'; ex.s_count = '74'; ex.next_s_cur_times = 25; ex.new_s_max_times = 65;
    cur[2].list[0].cur_records.unshift({ item_id: '1211', name: 'Rina', icon: '', item_type: 'ItemType_Avatar', rarity: 'S', is_up: false, up_tag: 'UP_TAG_NONE', count: '49', record_time: String(Math.floor(Date.now() / 1000) - 3600), sort: '4950' });
    await fetchNow();
    check('new S alert says the next one is guaranteed', shown.some((x) => /¡S nueva: Rina!/.test(x) && /tirada 49/.test(x) && /UP segura/.test(x)), shown.join(' / '));
    await js(`render()`); await wait(300);
    check('view now says guaranteed', /Próxima S: UP segura/.test(await js(`document.querySelector('.sg-ch').innerText`)));

    // alert: close to the guaranteed S
    shown.length = 0;
    ex.next_s_cur_times = 84; ex.new_s_max_times = 6; ex.total_count = '5034';
    await fetchNow();
    check('pity alert', shown.some((x) => /cerca de la S garantizada/.test(x) && /6 tiradas/.test(x) && /destacada/.test(x)), shown.join(' / '));
    shown.length = 0; checkSignalAlerts();
    check('pity alert only once', !shown.length);

    // alert: the live channel ends in 2 days, featured not obtained, pulled during the banner
    shown.length = 0;
    const end = Math.floor(Date.now() / 1000) + 2 * 86400;
    const w = index.type_stats.find((x) => x.gacha_type === 'GACHA_TYPE_WEAPON_UP');
    cur[3].list[0] = { ...cur[3].list[0], start_ts: Math.floor(Date.now() / 1000) - 10 * 86400, end_ts: end, cur_item_list: [{ ...cur[3].list[0].cur_item_list[0], item_id: '14165' }], cur_records: [] };
    await fetchNow();
    w.total_count = '1400';
    await fetchNow();
    check('channel ending alert', shown.some((x) => /el canal termina en 2 días/.test(x) && /Aún no lo tienes/.test(x)), shown.join(' / '));

    // Settings
    await js(`S.platform = 'win32'; S.view = 'settings'; render();`); await wait(600); // show the Windows-only options
    const st = await js(`document.querySelector('#main').innerText`);
    check('Settings: Señales section', /Avisar cuando te salga una S/.test(st) && /tiradas o menos para la S garantizada/.test(st));
    await js(`(() => { const c = document.querySelector('#setStartup'); if (!c.checked) c.click(); })()`); await wait(300);
    await js(`(() => { const i = document.querySelector('#setDelay'); i.value = '12'; i.dispatchEvent(new Event('change')); })()`); await wait(400);
    check('start delay saved', store.settings.startDelay === 12, store.settings.startDelay);
    await js(`document.querySelector('#setDelayRow').scrollIntoView({ block: 'center' })`); await shot('s6-settings-delay.png');
    await js(`document.querySelector('#setSgNew').scrollIntoView({ block: 'center' })`); await shot('s7-settings-signals.png');
    await js(`(() => { const c = document.querySelector('#setStartup'); if (c.checked) c.click(); })()`); await wait(200);
    store.settings.startDelay = 0;

    // English
    await js(`document.querySelector('[data-lang="en"]').click()`); await wait(800);
    await js(`S.view = 'signals'; renderRoster(); render();`); await wait(800);
    const en = await js(`document.querySelector('#main').innerText.replace(/\\s+/g, ' ')`);
    check('English view', /Exclusive Channel/.test(en) && /Pull calculator/.test(en) && /S-Rank history/.test(en) && /Next S: guaranteed featured/.test(en));
    await shot('s8-english.png');
    await js(`document.querySelector('#sgShare').click()`); await wait(1200); await shot('s9-share-en.png');
    await js(`document.querySelector('#sgcClose').click()`);
    await js(`document.querySelector('[data-nav="settings"]').click()`); await wait(300);
    await js(`document.querySelector('[data-lang="es"]').click()`); await wait(500);
  } catch (e) { fails++; console.log('FAIL exception', e.stack); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  setTimeout(() => app.exit(fails ? 1 : 0), 300);
};
