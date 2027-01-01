// PC 1.19.0: transparency (live line, activity log, your data, what it does and does not), the Apoyo profile for
// supports, W-Engine names in the app's language, "Volver a leer" and Agentes nuevos opening at once.
// run: test/run-trust.sh   (ZZZ_SHOTDIR=dir saves screenshots)
const fs = require('fs');
const path = require('path');
module.exports = async ({ win, store, saveStore, checkUpdates, setUpdateFetch }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code);
  const out = process.env.ZZZ_SHOTDIR;
  const shot = async (name, sel) => { if (!out) return; if (sel) await js(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'start' })`); await wait(300); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name), (await win.webContents.capturePage()).toPNG()); };
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  let fails = 0;
  const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
  try {
    await wait(5000);
    // 1. Every connection is noted, by site only: a request from the main process (new version check)...
    const { net } = require('electron');
    setUpdateFetch((url, opts) => net.fetch(url, opts));
    await checkUpdates({ manual: true }).catch(() => {});
    await wait(800);
    // ...and one from the window (a picture from HoYoverse's server).
    await js(`(() => { const i = new Image(); i.src = 'https://act-webstatic.hoyoverse.com/test/pic.png?uid=1000000001'; document.body.appendChild(i); })()`);
    await wait(2500);
    const a = await js(`window.zzz.activityGet()`);
    check(a.entries.some((e) => e.host === 'api.github.com' && e.purpose === 'updates'), `the new version check is in the log (${a.entries.map((e) => e.host + ':' + e.purpose).join(', ')})`);
    check(a.entries.some((e) => e.host === 'act-webstatic.hoyoverse.com' && e.purpose === 'images'), 'a picture loaded by the window is in the log');
    check(!JSON.stringify(a).includes('1000000001') && !JSON.stringify(a).includes('/test/pic'), 'only the site is kept (no path, no UID)');
    check(fs.existsSync(path.join(require('electron').app.getPath('userData'), 'activity.json')) || await (async () => { await wait(2500); return fs.existsSync(path.join(require('electron').app.getPath('userData'), 'activity.json')); })(), 'the log is saved');
    // 2. The live line in the sidebar.
    check(await js(`!document.querySelector('#netLive').hidden`), 'the sidebar says whether the app is connecting');
    await js(`document.querySelector('#netLive').click()`); await wait(700);
    check(await js(`S.view === 'settings' && document.querySelector('#actDetails')?.open === true`), '"Ver actividad" opens it');
    // 3. Settings: what it does and does not, activity and your data.
    await js(`S.view = 'home'; renderRoster(); render(); S.view = 'settings'; renderRoster(); render()`); await wait(1500);
    check(await js(`!!document.querySelector('.g-privacy') && document.querySelectorAll('.pv-facts li').length >= 6`), 'privacy group with what it does and does not');
    check(await js(`document.querySelector('#actDetails') && !document.querySelector('#actDetails').open && !document.querySelector('#actBody').innerText.trim()`), '"Actividad de red" stays closed until opened');
    await js(`document.querySelector('#actDetails summary').click()`); await wait(300);
    const act = await js(`document.querySelector('#actBody').innerText`);
    check(/api\.github\.com/.test(act) && /Aviso de versión nueva/.test(act), 'activity card lists sites and what for');
    const md = await js(`document.querySelector('#myDataBody').innerText`);
    check(/store|Builds, Señales/.test(md) && /KB|B$/m.test(md), `your data card lists what is kept, with sizes (${md.slice(0, 120).replace(/\n/g, ' | ')})`);
    check(await js(`!!document.querySelector('#mdOpen') && !!document.querySelector('#mdExport') && !!document.querySelector('#mdWipe')`), 'open, export and delete buttons');
    await shot('t1-privacy.png', '.g-privacy');
    await js(`document.querySelector('#actClear').click()`); await wait(600);
    check((await js(`window.zzz.activityGet()`)).entries.length <= 1, 'the log can be cleared');
    // 4. Apoyo profile for a support (Astra Yao), and the guide advice says where a stat comes from.
    const ev = await js(`window.zzz.evaluate({ agentId: '1311', level: 60, discs: {} })`);
    check(ev.availableBuildTypes.includes('Support'), 'supports have the Apoyo profile');
    check(await js(`profileName('Support')`) === 'Apoyo', 'shown as "Apoyo"');
    check(/disco 6/.test(await js(`t('adv.src.energyRegen')`)) && /nunca como secundario/.test(await js(`t('adv.src.energyRegen')`)), 'Energy Regen advice says it is a disc 6 main stat, not a substat');
    // 5. W-Engine names in the app's language.
    check(await js(`wName('14160')`) === 'Miraje draconiano', `W-Engine names in Spanish (${await js(`wName('14160')`)})`);
    // 6. Agentes nuevos opens without waiting for HoYoLAB.
    const tNew = await js(`(async () => { const t0 = performance.now(); S.view = 'newagents'; renderRoster(); await renderNewAgents(); return performance.now() - t0; })()`);
    check(tNew < 1500, `Agentes nuevos opens at once (${Math.round(tNew)} ms)`);
    // 6b. Build header: why this profile and the scores with the other profiles.
    const dual = await js(`[...S.builds.values()].find((b) => (b.result?.availableBuildTypes || []).length > 1 && b.result.composite.rating.grade !== 'INCOMPLETE')?.agentId`);
    if (dual) {
      await js(`S.selected = '${dual}'; S.view = 'build'; renderRoster(); render()`); await wait(1500);
      const alt = await js(`document.querySelector('#profAlt')?.innerText || ''`);
      check(/elegido por tus discos|elegido por ti|por su rol/.test(alt) && /Con otros perfiles:/.test(alt), `the header says why this profile and shows the others (${alt})`);
      await shot('t3-profiles.png', '.hero');
    }
    const skipTxt = await js(`profileWhyText({ profileWhy: 'role', buildType: 'Support', roleGuided: false, rolePlan: { name: 'Prydwen, M6, Anomaly', used: false } })`);
    check(/perfil general/.test(skipTxt) && /Prydwen, M6, Anomaly/.test(skipTxt) && /de daño/.test(skipTxt), `a damage plan is named and explained (${skipTxt})`);
    const planTxt = await js(`profileWhyText({ profileWhy: 'role', buildType: 'Defense', roleGuided: true, rolePlan: { name: 'Full SUPPORT', used: true } })`);
    check(/Defensa, por su rol/.test(planTxt) && /«Full SUPPORT»/.test(planTxt), `the plan used is named (${planTxt})`);
    const advTxt = await js(`t('adv.replace', 5, 'C', 62, 'Maestría de Anomalía', t('adv.dead', 'PV %'), 'Bono de daño') + ' || ' + t('adv.replaceRolls', 5, 'C', 62, '')`);
    check(/Busca otro con el mismo principal \(Bono de daño\) y con estos secundarios: Maestría de Anomalía/.test(advTxt) && /Lo que no le sirve: PV %/.test(advTxt) && /Ya tiene los secundarios/.test(advTxt), `disc advice says it is about substats (${advTxt})`);
    // "¿Cómo se calcula?" window: opens on the profile in use, tabs switch, Esc closes.
    if (dual) {
      await js(`S.selected = '${dual}'; S.view = 'build'; renderRoster(); render()`); await wait(1200);
      await js(`document.querySelector('#profHelp').click()`); await wait(400);
      const ph = await js(`(() => { const m = document.querySelector('#phModal'); return { open: m && !m.hidden, on: m?.querySelector('.ph-tab.on')?.dataset.ph, mine: !!m?.querySelector('.ph-mine'), rows: m?.querySelectorAll('.ph-table tr').length || 0, cur: S.builds.get('${dual}').result.buildType }; })()`);
      check(ph.open && ph.on === ph.cur && ph.mine && ph.rows >= 10, `help opens on the profile in use with this agent's discs (${JSON.stringify(ph)})`);
      await shot('t4-help.png', '.ph-inner');
      await js(`document.querySelector('[data-ph="Support"]').click()`); await wait(300);
      const sup = await js(`(() => { const m = document.querySelector('#phModal'); return { on: m.querySelector('.ph-tab.on').dataset.ph, txt: m.querySelector('.ph-body').innerText }; })()`);
      check(sup.on === 'Support' && /Breakpoints 10 %/.test(sup.txt.replace(/\s+/g, ' ')) && /Daño estimado 0 %/.test(sup.txt.replace(/\s+/g, ' ')), 'Apoyo tab shows its own weights');
      await shot('t5-help-support.png', '.ph-inner');
      await js(`document.querySelector('[data-ph="Plan"]').click()`); await wait(300);
      const pl = await js(`document.querySelector('#phModal .ph-body').innerText.replace(/\\s+/g, ' ')`);
      check(/Diferencia con el perfil normal/.test(pl) && /Muchas veces otro jugador/.test(pl) && /Daño estimado 0 %/.test(pl), 'Plan HoYoLAB tab explains how it differs');
      await shot('t5b-help-plan.png', '.ph-inner');
      await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await wait(200);
      check(await js(`document.querySelector('#phModal').hidden`), 'Esc closes the help');
    }
    // "¿Qué hay de nuevo?": on Inicio until "Entendido", always in Ajustes, "Ver todo" lists the whole version.
    await js(`localStorage.removeItem('zzzProxy.newsSeen'); S.view = 'home'; renderRoster(); render()`); await wait(1200);
    const nh = await js(`(() => { const c = document.querySelector('#homeNews .news-card'); return c ? { items: c.querySelectorAll('.news-list li').length, title: c.querySelector('h4').innerText, ver: c.querySelector('.news-head .hint').innerText } : null; })()`);
    check(nh && nh.items >= 2 && /Qué hay de nuevo/.test(nh.title) && /1\.23\.0/.test(nh.ver), `Inicio shows what is new once (${JSON.stringify(nh)})`);
    check(await js(`/1\\.19\\.0/.test(document.querySelector('#homeNews .news-skipped')?.innerText || '')`), 'a version you skipped is mentioned too');
    check(await js(`document.querySelectorAll('#homeNews li').length <= 2 && document.querySelector('#homeNews').offsetHeight < 330`), 'the card on Inicio is short (two points and "Ver más")');
    await shot('t6-news-home.png', '#homeNews');
    await js(`document.querySelector('#homeNews [data-news-all]').click()`); await wait(300);
    const na = await js(`(() => { const m = document.querySelector('#newsModal'); return { open: !m.hidden, n: m.querySelectorAll('.news-list li').length }; })()`);
    check(na.open && na.n >= 15, `"Ver todo" lists the whole version (${JSON.stringify(na)})`);
    await shot('t7-news-all.png', '.news-inner');
    await js(`document.querySelector('#newsClose').click()`); await wait(200);
    await js(`document.querySelector('#homeNews [data-news-ok]').click()`); await wait(200);
    await js(`render()`); await wait(800);
    check(await js(`!document.querySelector('#homeNews .news-card') && S.store.settings.newsSeen === NEWS.pc.version`), '"Entendido" hides it on Inicio for this version');
    await wait(500);
    check(store.settings.newsSeen === '1.23.0', '"Entendido" is saved in the settings file');
    // It stays hidden after going to another view and back, and after reopening, even without the page's storage.
    await js(`localStorage.removeItem('zzzProxy.newsSeen'); S.view = 'builds'; renderRoster(); render()`); await wait(600);
    await js(`S.view = 'home'; renderRoster(); render()`); await wait(600);
    check(await js(`!document.querySelector('#homeNews .news-card')`), 'still hidden when coming back to Inicio');
    win.webContents.reload(); await wait(5000);
    check(await js(`S.view === 'home' && !document.querySelector('#homeNews .news-card')`), 'still hidden after reopening');
    await js(`S.view = 'settings'; renderRoster(); render()`); await wait(1200);
    check(await js(`!!document.querySelector('.g-general .news-card [data-news-all]') && !document.querySelector('.g-general .news-card [data-news-ok]')`), 'Ajustes always has it');
    await js(`window.__lang = 'en'; render()`); await wait(800);
    check(/What's new/.test(await js(`document.querySelector('.g-general .news-card h4').innerText`)) && /Your year/.test(await js(`document.querySelector('.g-general .news-card').innerText`)), 'English shows the English notes');
    await js(`window.__lang = 'es'; render()`); await wait(500);
    // A brand-new agent (Kafka) that the game data does not have yet: provisional entry, real score, said so.
    const any6 = Object.values(store.builds).find((b) => Object.keys(b.input?.discs || {}).length === 6);
    store.builds['1651'] = { source: 'hoyolab', updatedAt: new Date().toISOString(), input: { ...JSON.parse(JSON.stringify(any6.input)), agentId: '1651', wEngineId: '14165', preferredBuildType: undefined } };
    saveStore(); await wait(300); win.webContents.reload(); await wait(5000);
    await js(`reloadBuilds().then(() => { S.selected = '1651'; S.view = 'build'; renderRoster(); render(); })`); await wait(1500);
    const kf = await js(`(() => { const b = S.builds.get('1651'); return b ? { score: b.result.composite.score, grade: b.result.composite.rating.grade, prov: b.result.provisional, name: document.querySelector('.hero h2')?.innerText, line: document.querySelector('#profAlt')?.innerText || '' } : null; })()`);
    check(kf && kf.score > 0 && kf.grade !== 'INCOMPLETE' && kf.prov === 'data', `Kafka is scored before the game data has her (${JSON.stringify(kf)})`);
    check(/Provisional: este agente todavía no está en los datos del juego/.test(kf?.line || ''), 'the profile line says it is provisional');
    await shot('t8-kafka.png', '.hero');
    delete store.builds['1651']; saveStore(); await wait(300); win.webContents.reload(); await wait(5000);
    // Packaged app: pictures cannot be read back (security switch). Cards are still framed from the built-in table.
    const fr = await js(`(async () => {
      const orig = CanvasRenderingContext2D.prototype.getImageData;
      CanvasRenderingContext2D.prototype.getImageData = function () { throw new DOMException('tainted', 'SecurityError'); };
      artFrames.clear();
      const b = document.createElement('button'); b.className = 'hb-card'; b.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:300px';
      b.innerHTML = '<img class="hb-art" src="../data/assets/data/images/agents/Remielle.webp" alt="">';
      document.body.appendChild(b);
      for (let i = 0; i < 40 && !b.querySelector('img').classList.contains('art-card'); i++) await new Promise((r) => setTimeout(r, 100));
      const im = b.querySelector('img'); const out = { cls: im.className, at: im.style.getPropertyValue('--at'), want: String(ART_AUTO.Remielle[2]) };
      CanvasRenderingContext2D.prototype.getImageData = orig; artFrames.clear(); b.remove();
      return out;
    })()`);
    check(/art-card/.test(fr.cls) && fr.at === fr.want, `cards are framed even when pictures cannot be read back (${JSON.stringify(fr)})`);
    check(await js(`profileName('Plan')`) === 'Plan HoYoLAB' && /plan «X» de HoYoLAB/.test(await js(`profileWhyText({ profileWhy: 'picked', buildType: 'Plan', plan: { name: 'X' } })`)), 'the plan profile is named and explained');
    check(/lo que recomienda el plan «K» de HoYoLAB/.test(await js(`profileWhyText({ profileWhy: 'only', buildType: 'Anomaly', provisional: 'data', provisionalPlan: 'K' })`)), 'a new agent following its plan says so');
    // 7. Compare: try one disc on all your agents.
    const own = await js(`[...S.builds.values()].find((b) => b.result?.discs && Object.keys(b.result.discs).length === 6)?.agentId`);
    await js(`openCompare('${own}', 'Drive4')`); await wait(1200);
    check(await js(`!!document.querySelector('#whoGo')`), 'Compare offers to try the disc on all your agents');
    await js(`document.querySelector('#whoGo').click()`);
    for (let i = 0; i < 20; i++) { await wait(400); if (await js(`document.querySelectorAll('.who-table tr').length > 1`)) break; }
    const who = await js(`[...document.querySelectorAll('.who-table tr')].slice(1).map((tr) => tr.querySelector('th').innerText)`);
    check(who.length >= 2, `agents ranked by how much the disc helps (${who.join(' | ')})`);
    await shot('t2-who.png', '#cmpWho');
  } catch (e) { console.log('ERR', e.stack || e); fails++; }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  require('electron').app.exit(fails ? 1 : 0);
};
