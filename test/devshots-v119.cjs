// PC 1.19.0 (second part): another player's build next to yours, the showcase's age note, "Comparar guías" in
// "Agentes nuevos", savings per week in the pull calculator, and the Shiyu / Deadly Assault reminder.
// run: test/run-v119.sh   (ZZZ_SHOTDIR=dir saves screenshots)
const fs = require('fs');
const path = require('path');
const FX = require('./fixtures-prydwen.cjs');
const G = require('../app/src/gacha.js');
const FG = require('./fixtures-gacha.cjs');
module.exports = async ({ win, store, saveStore, setPrydwenFetch, checkChallengeAlert, notifyLog }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code);
  const out = process.env.ZZZ_SHOTDIR;
  const shot = async (name, sel) => { if (!out) return; if (sel) await js(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'start' })`); await wait(300); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name), (await win.webContents.capturePage()).toPNG()); };
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  let fails = 0;
  const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
  const text = (sel) => js(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); return el ? el.innerText.replace(/\\s+/g, ' ').trim() : null; })()`);
  const reload = async () => { saveStore(); await wait(300); win.webContents.reload(); await wait(4500); };
  const fetched = [];
  setPrydwenFetch(async (url) => {
    fetched.push(url);
    const p = new URL(url).pathname;
    const pages = { '/zenless/characters': FX.index, '/zenless/characters/jane-doe': FX.sunbringer };
    return p in pages ? { ok: true, status: 200, url, text: async () => pages[p] } : { ok: false, status: 404, url, text: async () => '' };
  });
  try {
    await wait(5000);
    // ---- 1. Another player's showcase: the same agent with a different disc 5 and W-Engine refinement.
    const mine = store.builds['1601'];
    const theirs = JSON.parse(JSON.stringify(mine.input));
    const d5 = theirs.discs.Drive5;
    d5.mainStat = { type: 'PEN_Ratio', value: 24 };
    d5.subStats = d5.subStats.map((x, i) => (i === 0 ? { ...x, rolls: Math.min(6, (x.rolls || 1) + 2) } : x));
    theirs.wEngineRefinement = 5;
    store.showcases['1000000099'] = { builds: { 1601: { input: theirs, updatedAt: new Date().toISOString(), lastScore: null, lastGrade: null } }, player: { name: 'Jugador-Prueba', level: 60 }, fetchedAt: new Date(Date.now() - 2 * 3600e3).toISOString(), ttl: 0 };
    store.showcaseUid = '1000000099';
    await reload();
    await js(`S.view = 'builds'; renderRoster(); render()`); await wait(800);
    await js(`document.querySelector('[data-showcase-agent="1601"]').click()`); await wait(1800);
    const nav = await text('.bnav');
    check(/UID 1000000099/.test(nav) && /leído hace 2 h/.test(nav), `the showcase says when it was read (${nav})`);
    check(/solo cambia cuando la vuelve a guardar/.test(await text('.sc-note') || ''), 'the showcase note explains why it can differ from HoYoLAB');
    check(!(await js(`!!document.querySelector('#gcBox')`)), 'no guide comparison on another player\'s build');
    const vs = await text('#vsBox');
    check(/Tu build frente a la de Jugador-Prueba/.test(vs || ''), 'your build next to theirs, with their name');
    const rows = await js(`[...document.querySelectorAll('#vsBox tbody tr')].map((tr) => ({ k: tr.querySelector('th').innerText.trim(), d: tr.lastElementChild.innerText.trim(), cls: tr.lastElementChild.className }))`);
    const r5 = rows.find((r) => r.k === 'Disco 5'); const r1 = rows.find((r) => r.k === 'Disco 1'); const sc = rows.find((r) => r.k === 'Score');
    check(r1 && r1.d === '=', `same disc 1: no difference (${r1?.d})`);
    check(/^tú \+/.test(r5?.d || ''), `the difference says who is ahead (${r5?.d})`);
    check(r5 && r5.d !== '=' && /met|miss/.test(r5.cls), `disc 5 differs and is coloured (${r5?.d} ${r5?.cls})`);
    check(sc && /^(tú|Jugador-Prueba) \+|^=$/.test(sc.d), `score difference (${sc?.d})`);
    check(/R5/.test(rows.find((r) => r.k === 'W-Engine') ? await text('#vsBox tbody') : ''), 'their W-Engine refinement is shown');
    check(await js(`[...document.querySelectorAll('#vsBox .vs-stats tbody th')].some((x) => /Prob\\. Crítico|Probabilidad de Crítico/.test(x.textContent))`), 'stats in their own table');
    check(await js(`[...document.querySelectorAll('[data-vs-try]')].map((b) => b.dataset.vsTry).join()`) === 'Drive5', 'only the different disc can be tried');
    await shot('v1-vs.png', '#vsBox');
    // "Probar su disco" puts their disc 5 in Comparar, against yours, for this agent.
    await js(`document.querySelector('[data-vs-try="Drive5"]').click()`); await wait(1500);
    check(await js(`S.view === 'compare' && S.cmp.slot === 'Drive5' && S.cmp.ownerId === '1601' && S.cmp.cands[0]?.disc.mainStat.type === 'PEN_Ratio'`), 'their disc opens in Comparar as candidate B');
    check(/Jugador-Prueba/.test(await text('#cmpGrid') || ''), 'the candidate says whose disc it is');
    await shot('v2-try.png');
    // Your own build says where it came from and when.
    await js(`S.selected = '1601'; S.view = 'build'; renderRoster(); render()`); await wait(900);
    check(/HoYoLAB · hace/.test(await text('.bnav') || ''), 'your build says where it came from');
    check(!(await js(`!!document.querySelector('.sc-note')`)), 'no showcase note on a HoYoLAB build');

    // ---- 2. "Agentes nuevos": the comparison for an agent you do not have.
    store.settings.guides = { official: true, prydwen: true };
    await reload();
    const jane = await js(`(S.agents.find((a) => /Jane/.test(a.name)) || {}).id`);
    check(!!jane && !store.builds[jane], `an agent you do not have (${jane})`);
    await js(`S.planSel = '${jane}'; S.view = 'newagents'; renderRoster(); render()`);
    for (let i = 0; i < 40; i++) { await wait(500); if (await js(`!!document.querySelector('#planBody #gcBox') && !S.gc['${jane}']?.busy && !!S.gc['${jane}']?.entry`)) break; }
    const plan = await text('#planBody #gcBox');
    check(!!plan, 'the plan has the comparison');
    check(/Miraje draconiano \(S1\)/.test(plan || ''), 'Prydwen column for an agent you do not have');
    check(fetched.some((u) => /jane-doe$/.test(u)), `read its Prydwen page (${fetched.join(', ')})`);
    check(!(await js(`[...document.querySelectorAll('#planBody #gcBox .ic.ok')].length`)), 'nothing is ticked: you do not have the agent');
    await shot('v3-plan.png', '#planBody #gcBox');

    // ---- 3. Savings per week in the pull calculator.
    const histAll = {};
    for (const ts of FG.index.type_stats) {
      const n = G.BY_KEY[ts.gacha_type.replace('GACHA_TYPE_', '')].num;
      histAll[n] = [];
      const vers = ts.has_data_vers.filter((v) => v !== FG.index.cur_ver);
      for (let i = 0; i < vers.length; i += 8) histAll[n].push(FG.hist(n, vers.slice(i, i + 8)));
    }
    const norm = G.normalize({ index: FG.index, cur: FG.cur, hist: histAll }, FG.NOW);
    const live = norm.snapshot.pools.filter((p) => p.state === 'live');
    // Keep the live channels running two more weeks from now, as they were at the fixture's time.
    for (const p of live) { if (p.end) p.end = Date.now() + 14 * 86400e3; if (p.start) p.start = Date.now() - 7 * 86400e3; }
    norm.snapshot.at = Date.now();
    const pt = G.savingsPoint(norm.snapshot);
    store.signals = { ...store.signals, uid: store.hoyolab.uid, snapshot: norm.snapshot, records: norm.records, fetchedAt: Date.now(), savings: [{ t: Date.now() - 14 * 86400e3, cur: Math.max(0, pt.cur - 2000), pulls: pt.pulls }, pt] };
    await reload();
    await js(`S.view = 'signals'; renderRoster(); render()`); await wait(2000);
    const save = await text('.sg-save');
    check(/1\.?000/.test(save || '') && /por semana/.test(save || ''), `savings per week (${save})`);
    const etas = await js(`[...document.querySelectorAll('.sg-eta')].map((x) => x.innerText)`);
    check(etas.length > 0 && etas.every((x) => /a tu ritmo/.test(x)), `when each goal is reached (${etas.join(' | ')})`);
    await shot('v4-savings.png', '.sg-plan');
    // Too few days: says how many it has.
    store.signals.savings = [pt];
    await reload(); await js(`S.view = 'signals'; renderRoster(); render()`); await wait(1500);
    check(/al menos una semana/.test(await text('.sg-save') || ''), 'before a week of reads it says it is still gathering');
    check(!(await js(`document.querySelectorAll('.sg-eta').length`)), 'no dates without a rate');

    // ---- 4. Shiyu Defense / Deadly Assault reminder.
    const uid = store.hoyolab.uid;
    const serverMs = (utc) => utc + (-5) * 3600e3; // prod_gf_us: HoYoLAB gives server time (UTC-5)
    const endIn = (h) => serverMs(Date.now() + h * 3600e3);
    store.settings.challenges = { enabled: true, days: 2, time: '00:00' };
    store.notesState.chAlert = {};
    store.challenges = {
      cur: { uid, at: Date.now(), errors: {}, shiyu: { kind: 'shiyu', end: endIn(30), hasData: false, summary: {}, teams: [] }, assault: { kind: 'assault', end: endIn(30), hasData: true, summary: { score: 18000 }, teams: [] } },
      prev: { uid, at: Date.now(), errors: {}, shiyu: { kind: 'shiyu', hasData: true, summary: { score: 20000 }, teams: [] }, assault: { kind: 'assault', hasData: true, summary: { score: 21500 }, teams: [] } },
    };
    notifyLog.length = 0;
    await checkChallengeAlert();
    const n1 = notifyLog[0];
    check(notifyLog.length === 1, `one notification (${notifyLog.length})`);
    check(/Defensa Shiyu: todavía no la hiciste/.test(n1?.body || ''), `Shiyu not done (${n1?.body})`);
    check(/Asalto Mortal: vas con 18[\s.\u00a0\u202f]?000 puntos y el periodo anterior hiciste 21[\s.\u00a0\u202f]?500/.test(n1?.body || ''), 'Deadly Assault below the last period');
    await checkChallengeAlert();
    check(notifyLog.length === 1, 'only once per period');
    store.notesState.chAlert = {};
    store.challenges.cur.shiyu.end = endIn(80); store.challenges.cur.assault.end = endIn(80);
    await checkChallengeAlert();
    check(notifyLog.length === 1, 'nothing while more than 2 days are left');
    store.challenges.cur.shiyu = { ...store.challenges.cur.shiyu, end: endIn(20), hasData: true, summary: { score: 25000 } };
    store.challenges.cur.assault = { ...store.challenges.cur.assault, end: endIn(20), summary: { score: 22000 } };
    await checkChallengeAlert();
    check(notifyLog.length === 1, 'nothing when both are done and not below');
    store.settings.challenges.enabled = false; store.notesState.chAlert = {};
    store.challenges.cur.assault.summary.score = 100;
    // checkAlerts only calls it when enabled; the setting is in Ajustes
    await js(`S.view = 'settings'; renderRoster(); render()`); await wait(800);
    check(await js(`!!document.querySelector('#setChOn') && !!document.querySelector('#setChDays') && !!document.querySelector('#setChTime')`), 'the reminder has its settings card');
    await js(`(() => { const s = document.querySelector('#setChDays'); s.value = '3'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`); await wait(600);
    check(store.settings.challenges.days === 3, 'the number of days is saved');
    await shot('v5-settings.png', '#setChOn');
  } catch (e) { console.log('ERR', e.stack || e); fails++; }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  require('electron').app.exit(fails ? 1 : 0);
};
