// Señales on the phone: the PC sends its Signal Search records with the builds; the phone checks them field by
// field, shows the same view, shares the card through Android and exports CSV/JSON. Fake Android side.
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const G = require('../../app/src/gacha.js');
const F = require('../../test/fixtures-gacha.cjs');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkshots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
// what the PC sends: its builds plus the Signal Search state
const hist = {};
for (const ts of F.index.type_stats) { const n = G.BY_KEY[ts.gacha_type.replace('GACHA_TYPE_', '')].num; hist[n] = [F.hist(n, ts.has_data_vers.filter((v) => v !== '3.4'))]; }
const sg = G.normalize({ index: F.index, cur: F.cur, hist }, Date.now());
const pc = JSON.parse(fs.readFileSync('/tmp/apkweb/transfer.json', 'utf8'));
const withSignals = JSON.stringify({ ...pc, signals: { ...sg, player: { nickname: 'Proxy', uid: '1000000001' } } });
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

    // empty: Señales explains how to bring them
    await nav('signals');
    check('menu has Señales', await js(`S.view`) === 'signals');
    check('empty view offers HoYoLAB here and the PC', /Conecta HoYoLAB aquí en el celular|Connect HoYoLAB here on the phone/.test(await js(`document.querySelector('#main').innerText`)) && await js(`!!document.querySelector('#main [data-go="xfer"]') && !!document.querySelector('#main [data-go="hoyo"]')`));
    await shot('g0-empty.png');

    // import with the builds
    await js(`window.__fakeTransfer = ${JSON.stringify(withSignals)}`);
    await js(`document.querySelector('#main [data-go="xfer"]').click()`); await wait(2500);
    check('toast says the signals came', /También llegaron tus señales: 143 S|Your signals came too: 143/.test(await toasts()), await toasts());
    await nav('signals'); await wait(500);
    const txt = await js(`document.querySelector('#main').innerText.replace(/\\s+/g, ' ')`);
    check('view shows the channels', /Canal exclusivo|Exclusive Channel/.test(txt) && /Calculadora de tiradas|Pull calculator/.test(txt) && /Historial de S|S-Rank history/.test(txt));
    check('no refresh button on the phone', await js(`!document.querySelector('#sgRefresh') && !document.querySelector('#sgOpen')`));
    await shot('g1-signals.png');
    await js(`document.querySelector('.sg-plan').scrollIntoView()`); await wait(200); await shot('g2-planner.png');
    await js(`document.querySelector('#sgHist').scrollIntoView()`); await wait(200); await shot('g3-history.png');

    // year summary: the slide is scaled to fit the phone and Android shares it
    await js(`window.scrollTo(0, 0); document.querySelector('#sgYear').click()`); await wait(2000);
    const yr = await js(`(() => { const b = document.querySelector('#yrSlide').firstElementChild.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, vw: innerWidth, vh: innerHeight }; })()`);
    check('year slide fits the phone screen', yr.x >= 0 && yr.y >= 0 && yr.x + yr.w <= yr.vw + 1 && yr.y + yr.h <= yr.vh + 1 && yr.w > yr.vw * 0.8, JSON.stringify(yr));
    await shot('g3b-year.png');
    const yrIs = await js(require('../../test/layout-check.cjs')('#yrModal'));
    const yrBox = await js(`(() => { const a = document.querySelector('#yrModal .modal-actions').getBoundingClientRect(); const o = document.querySelector('#yrModal .yr-opts').getBoundingClientRect(); return { actionsBottom: Math.round(a.bottom), optsTop: Math.round(o.top), vh: innerHeight }; })()`);
    check('year on the phone: the buttons are on screen', yrBox.actionsBottom <= yrBox.vh && yrBox.optsTop >= 0, JSON.stringify(yrBox));
    check('year on the phone: filters, picture and buttons fit without overlaps', yrIs.length === 0, yrIs.slice(0, 5).join(' | '));
    // 1.12.0: seven pictures; the guess question fits over the picture; story mode fits the phone.
    const YRL = require('../../test/layout-check.cjs')('#yrModal');
    check('a finger reaches the picture and the buttons', await js(`(() => { const hit = (el) => { if (!el) return false; el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!x && (el === x || el.contains(x)); }; return hit(document.querySelector('#yrSlide')) && hit(document.querySelector('#yrVideo')) && hit(document.querySelector('#yrSave')); })()`));
    const nSl = await js(`document.querySelectorAll('#yrModal .yr-dots button').length`);
    check('year on the phone: seven pictures', nSl === 7, String(nSl));
    let asked = 0;
    for (let i = 1; i < nSl; i++) {
      await js(`document.querySelector('#yrModal .next').click()`); await wait(1700);
      if (await js(`!!document.querySelector('#yrSlide .yr-guess')`)) {
        asked++; const gi = await js(YRL); check(`year on the phone: question ${i + 1} fits`, gi.length === 0, gi.slice(0, 4).join(' | '));
        await shot(`g3b-guess-${i + 1}.png`); await js(`document.querySelector('.yr-g-opt').click()`); await wait(1700);
      }
      const li = await js(YRL); check(`year on the phone: picture ${i + 1} fits`, li.length === 0, li.slice(0, 4).join(' | '));
      await shot(`g3b-year-${i + 1}.png`);
    }
    check('year on the phone: guess before month and 50/50', asked === 2, String(asked));
    await js(`document.querySelectorAll('#yrModal .yr-dots button')[0].click(); document.querySelector('#yrStory').click()`); await wait(800);
    const sb = await js(`(() => { const b = document.querySelector('#yrSlide').firstElementChild.getBoundingClientRect(); const p = document.querySelector('.yr-prog').getBoundingClientRect(); return { top: Math.round(p.top), bottom: Math.round(b.bottom), right: Math.round(b.right), vw: innerWidth, vh: innerHeight }; })()`);
    check('story mode fits the phone', sb.top >= 0 && sb.bottom <= sb.vh && sb.right <= sb.vw, JSON.stringify(sb));
    await shot('g3b-story.png');
    await js(`(() => { const el = document.querySelector('#yrSlide'); const r = el.getBoundingClientRect(); const o = { bubbles: true, clientX: r.right - 20, clientY: r.top + 100, pointerType: 'touch' }; el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); })()`); await wait(700);
    check('story: tapping the right side goes on', await js(`document.querySelector('.yr-prog span.now') === document.querySelectorAll('.yr-prog span')[1]`));
    await js(`document.querySelector('#yrStoryX').click()`); await wait(300);
    // 1.12.0: video for reels on the phone (Android's photos of the page, the person's own audio, share menu).
    await js(`document.querySelector('#yrVideo').click()`); await wait(800);
    check('video panel opens', await js(`!document.querySelector('#yrVPanel').hidden && !!document.querySelector('#yvGo')`));
    { const li = await js(YRL); check('video panel fits the phone', li.length === 0, li.slice(0, 4).join(' | ')); await shot('g3f-video.png'); }
    await js(`document.querySelector('#yvPick').click()`); await wait(900);
    check('picked audio is remembered', await js(`/gacha\.wav/.test(document.querySelector('#yrVPanel').textContent) && document.querySelector('input[value="mine"]').checked`));
    await js(`document.querySelector('#yvGo').click()`);
    let vdone = false;
    for (let i = 0; i < 240 && !vdone; i++) { await wait(1000); vdone = await js(`!!window.__videoBytes || /No se pudo|could not/i.test(document.querySelector('.yr-vprog p')?.textContent || '')`); }
    const vr = await js(`({ n: window.__videoBytes || 0, head: window.__videoHead || '', msg: document.querySelector('.yr-vprog p')?.textContent || '', frames: window.__nativeLog.filter((x) => x[0] === 'captureFrame').length, audio: window.__nativeLog.some((x) => x[0] === 'audioRead'), stage: !!document.querySelector('#yvStage') })`);
    check('the phone makes an MP4 and saves it to the gallery', vr.n > 10000 && vr.head === 'ftyp' && /galería|gallery/i.test(vr.msg) && await js(`window.__nativeLog.some((x) => x[0] === 'videoSave') && !window.__nativeLog.some((x) => x[0] === 'videoShare')`), JSON.stringify(vr));
    check('pictures are Android photos of the page, with your audio', vr.frames >= 12 && vr.audio && !vr.stage, JSON.stringify(vr));
    await shot('g3g-video-done.png');
    await js(`document.querySelector('#yvCancel').click()`); await wait(300);
    await js(`document.querySelectorAll('#yrModal .yr-dots button')[0].click()`); await wait(500);
    await js(`window.__nativeLog = []; document.querySelector('#yrSave').click()`); await wait(500);
    const ylog = await js(`JSON.stringify(window.__nativeLog)`);
    check('Android shares the year slide', /captureRect/.test(ylog) && /shareCaptured","ZZZ-(resumen|recap)-\d{4}-1"/.test(ylog), ylog);
    await js(`document.querySelector('#yrClose').click()`); await wait(300);

    // 1.12.0: channel calendar, Inicio greeting and chips, Ajustes → Aspecto fit the phone
    const LY = require('../../test/layout-check.cjs')();
    await js(`window.scrollTo(0, 0)`);
    if (await js(`!!document.querySelector('.sg-tl')`)) { await js(`document.querySelector('.sg-tl').scrollIntoView()`); await wait(300); const li = await js(LY); check('calendar fits the phone', li.length === 0, li.slice(0, 4).join(' | ')); await shot('g3c-calendar.png'); }
    await nav('home'); await wait(600);
    check('Inicio greets on the phone', await js(`!!document.querySelector('.hg-hi')`));
    { const li = await js(LY); check('Inicio fits the phone', li.length === 0, li.slice(0, 4).join(' | ')); await shot('g3d-home.png'); }
    // 1.12.1: the channel banner on the phone: art on top (face and upper body), text below it, not over it.
    if (await js(`!!document.querySelector('.home-hero .hh-art')`)) {
      await js(`(() => { const mk = (c) => { const k = document.createElement('canvas'); k.width = 500; k.height = 1400; const g = k.getContext('2d'); g.fillStyle = c; g.beginPath(); g.arc(250, 150, 80, 0, 7); g.fill(); g.fillRect(120, 300, 260, 500); g.fillStyle = '#333'; g.fillRect(130, 800, 240, 580); return k.toDataURL(); };
        document.querySelectorAll('.home-hero .hh-art').forEach((im, i) => { im.classList.add('full'); im.src = mk(i ? '#78aaf0' : '#e678aa'); }); })()`);
      await wait(500); await js(`document.querySelector('.home-hero').scrollIntoView()`); await wait(300);
      const hb = await js(`(() => { const a = document.querySelector('.home-hero .hh-arts').getBoundingClientRect(), tx = document.querySelector('.home-hero h2').getBoundingClientRect(), hero = document.querySelector('.home-hero').getBoundingClientRect(); return { artBottom: Math.round(a.bottom), titleTop: Math.round(tx.top), artH: Math.round(a.height), heroW: Math.round(hero.width), artW: Math.round(a.width) }; })()`);
      check('phone banner: art on top, title below it', hb.artH >= 200 && hb.titleTop >= hb.artBottom - 70 && hb.artW === hb.heroW - 4, JSON.stringify(hb));
      const li = await js(LY); check('phone banner fits', li.length === 0, li.slice(0, 4).join(' | '));
      await shot('g3d-hero.png');
    }
    await nav('settings'); await wait(600);
    await js(`document.querySelector('#lookSec').scrollIntoView(); document.querySelector('[data-theme-pick="ice"]').click()`); await wait(700);
    check('theme on the phone is saved', await js(`JSON.parse(localStorage.getItem('zzzScore.v1')).settings.look.theme === 'ice' && getComputedStyle(document.documentElement).getPropertyValue('--neon').trim() === '#7fe3f0'`));
    { await js(`document.querySelector('#lookSec').scrollIntoView()`); const li = await js(LY); check('Aspecto fits the phone', li.length === 0, li.slice(0, 4).join(' | ')); await shot('g3e-look.png'); }
    await js(`document.querySelector('[data-theme-pick="neon"]').click()`); await wait(500);
    await nav('signals'); await wait(500);

    // share: the card fits on the screen and Android gets its rectangle in device pixels
    await js(`window.scrollTo(0, 0); document.querySelector('#sgShare').click()`); await wait(1500);
    const r = await js(`(() => { const b = document.querySelector('#sgCard').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, vw: innerWidth, vh: innerHeight }; })()`);
    check('share card fits the phone screen', r.x >= 0 && r.y >= 0 && r.x + r.w <= r.vw + 1 && r.y + r.h <= r.vh + 1, JSON.stringify(r));
    await shot('g4-share.png');
    check('one share button on the phone', await js(`!document.querySelector('#sgcCopy') && /Compartir imagen|Share image/.test(document.querySelector('#sgcSave').textContent)`));
    await js(`window.__nativeLog = []; document.querySelector('#sgcSave').click()`); await wait(400);
    const log = await js(`JSON.stringify(window.__nativeLog)`);
    check('Android draws the card and opens the share menu', /captureRect/.test(log) && /shareCaptured","ZZZ-senales-todo"/.test(log), log);
    await js(`document.querySelector('#sgcClose').click()`); await wait(200);

    // export goes to Android's share menu as a file
    await js(`window.__nativeLog = []; document.querySelector('[data-sg-export="csv"]').click()`); await wait(500);
    const csv = await js(`window.__sharedText || ''`);
    check('CSV export shared', /shareText","ZZZ-senales-\d{4}-\d\d-\d\d\.csv","text\/csv"/.test(await js(`JSON.stringify(window.__nativeLog)`)) && csv.split('\r\n').filter(Boolean).length === 144, csv.slice(0, 80));
    await js(`document.querySelector('[data-sg-export="json"]').click()`); await wait(500);
    check('JSON export shared', JSON.parse(await js(`window.__sharedText`)).records.length === 143);

    // kept after a restart
    await win.reload(); await wait(3500); await nav('signals');
    check('kept after a restart', /Canal exclusivo|Exclusive Channel/.test(await js(`document.querySelector('#main').innerText`)));

    // hostile data from a fake "PC": cleaned field by field
    const evil = JSON.parse(withSignals);
    evil.builds = [];
    evil.signals.records = [{ ch: 'CHARACTER_UP', sort: 9999, id: '1601', name: '<img src=x onerror=alert(1)>', icon: 'javascript:alert(1)', kind: 'agent', pity: 500, time: Date.now() }, { ch: 'EVIL', sort: 1, id: '1' }];
    evil.signals.player = { nickname: '<b>x</b>', uid: 'abc' };
    await js(`window.__fakeTransfer = ${JSON.stringify(JSON.stringify(evil))}; document.querySelectorAll('.toast').forEach((x) => x.remove())`);
    await js(`window.__nativeLog = []; window.zzz.transferScan().then((x) => window.__r = x).catch((e) => window.__r = String(e))`); await wait(1500);
    const st = await js(`JSON.parse(localStorage.getItem('zzzScore.v1')).signals`);
    const bad = st.records.find((x) => x.sort === 9999);
    check('hostile record cleaned', bad && bad.icon === null && bad.pity === 100 && !st.records.some((x) => x.ch === 'EVIL'), JSON.stringify(bad));
    // A transfer with no valid owner is not mixed into another account's records (since Android 1.7.0).
    check('records of an unknown owner are not mixed in', st.records.length === 1 && st.player.uid === '', st.records.length);
    check('bad UID dropped', st.player.uid === '', JSON.stringify(st.player));
    await nav('signals');
    check('no markup rendered', await js(`!document.querySelector('#main img[src="x"]') && !document.querySelector('#main b b')`));
  } catch (e) { console.error('ERR', e); fails++; }
  console.log(fails ? `${fails} failed` : 'all passed');
  srv.close(); app.exit(fails ? 1 : 0);
});
