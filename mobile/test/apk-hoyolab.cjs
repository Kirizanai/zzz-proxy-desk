// HoYoLAB "Agent Details" screenshots in the Android app's web part, with a fake Android side.
// Pages come from /tmp/apkweb/pages.json (see /tmp/hyl/add-pages.cjs): hyl-discs, hyl-stats, hyl-tall, hyl-general.
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.WWW || '/tmp/www-test', OUT = process.env.OUT || '/tmp/apkshots';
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
  const click = (sel) => js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
  const nav = async (v) => { await click('#menuBtn'); await wait(250); await click(`[data-nav="${v}"]`); await wait(700); };
  const send = async (names, until) => {
    await js(`window.__fakeQueue = ${JSON.stringify(names)}`); await click('#capOpen');
    for (let i = 0; i < 40; i++) { await wait(300); if (await js(until)) break; }
    await wait(500);
  };
  const discs = () => js(`JSON.stringify(Object.fromEntries(Object.entries(S.cap.discs).map(([k, v]) => [k, v.disc.set.split(' ')[0] + ' ' + v.disc.mainStat.type + ' ' + v.disc.subStats.map((s) => s.type + '+' + (s.rolls - 1)).join(',') + (v.thumb ? ' T' : '')])))`);
  try {
    await win.loadURL(`${base}/renderer/index.html`); await wait(3500);
    await nav('capture');
    await js(`S.cap = { ...S.cap, agentId: '', wEngineId: '', discs: {}, log: [] }; renderCapture()`);

    // 1) The disc grid: six discs from one picture; the last two are cut off at the bottom.
    await send(['hyl-discs'], `Object.keys(S.cap.discs).length >= 6`);
    const d1 = JSON.parse(await discs());
    check('six discs from one picture', Object.keys(d1).length === 6, Object.keys(d1).join(' '));
    check('disc 1 subs', d1.Drive1?.startsWith('Monument HP DEF%+1,CRIT_Rate+2,HP%+1,CRIT_DMG+1'), d1.Drive1);
    check('disc 2 subs', d1.Drive2?.startsWith('Woodpecker ATK HP%+1,CRIT_Rate+1,DEF%+2,CRIT_DMG+1'), d1.Drive2);
    check('disc 4 subs', d1.Drive4?.startsWith('Woodpecker CRIT_Rate DEF%+2,CRIT_DMG+1,DEF+0,ATK%+1'), d1.Drive4);
    check('thumbnails cut per card', Object.values(d1).every((x) => x.endsWith(' T')));
    console.log('  log:', await js(`JSON.stringify(S.cap.log.slice(0, 3))`));
    await shot('h1-grid.png');

    // 2) The stats part of the same page: agent and W-Engine.
    await send(['hyl-stats'], `S.cap.agentId === '1601'`);
    check('agent from the stats screenshot', await js(`S.cap.agentId`) === '1601', await js(`S.cap.agentId + ' / ' + S.cap.log[0]`));
    check('W-Engine from the stats screenshot', String(await js(`S.cap.wEngineId`)) === '14160');
    check('discs kept when the agent arrives', await js(`Object.keys(S.cap.discs).length`) === 6);
    await wait(800);
    const score = await js(`document.querySelector('#capScore')?.innerText.replace(/\\s+/g, ' ').slice(0, 120)`);
    check('score computed', /\d/.test(score || ''), score);
    await shot('h2-agent.png');
    await js(`document.querySelectorAll('img.thumb')[2]?.scrollIntoView({ block: 'start' })`); await wait(400);
    await shot('h2b-cards.png');
    await js(`window.scrollTo(0, 0)`);

    // 3) A cut-off card does not replace a complete read of the same disc.
    await js(`(() => { const d = S.cap.discs.Drive5.disc; d.subStats = [...d.subStats, { type: 'ATK%', value: 3, rolls: 1 }]; })()`);
    await js(`S.cap.log = []`);
    await send(['hyl-discs'], `S.cap.log.length >= 6`);
    check('complete disc 5 kept', await js(`S.cap.discs.Drive5.disc.subStats.length`) === 4, await js(`S.cap.log.find((m) => /5/.test(m))`));

    // 4) A long scroll capture: agent + six discs at once, from an empty capture.
    await js(`S.cap = { ...S.cap, agentId: '', wEngineId: '', discs: {}, log: [] }; renderCapture()`);
    await send(['hyl-tall'], `Object.keys(S.cap.discs).length >= 6 && S.cap.agentId`);
    check('scroll capture: agent', await js(`S.cap.agentId`) === '1601');
    check('scroll capture: six discs', await js(`Object.keys(S.cap.discs).length`) === 6);

    // 5) The HoYoLAB home page is not a disc screen.
    await js(`S.cap.log = []`);
    await send(['hyl-general'], `S.cap.log.length >= 1`);
    check('home page rejected', await js(`Object.keys(S.cap.discs).length`) === 6, await js(`S.cap.log[0]`));

    // 6) Comparator: only the disc of the piece being compared becomes a candidate.
    await js(`(async () => { await saveCapture(); })()`); await wait(1200);
    await js(`openCompare('1601', 'Drive4')`); await wait(800);
    await js(`window.__fakeQueue = ['hyl-discs']`);
    await click('[data-open-cand="0"]');
    for (let i = 0; i < 30; i++) { await wait(300); if (await js(`!!S.cmp?.cands?.[0]`)) break; }
    await wait(1200);
    check('comparator stays on disc 4', await js(`S.cmp.slot`) === 'Drive4');
    check('comparator took disc 4 only', await js(`S.cmp.cands.filter(Boolean).length === 1 && S.cmp.cands[0].disc.slot === 'Drive4'`));
    await shot('h3-compare.png');
  } catch (e) { console.error('ERR', e); fails++; }
  console.log(fails ? `${fails} failed` : 'all passed');
  srv.close(); app.exit(fails ? 1 : 0);
});
