// PC 1.22.0: "Es mi cuenta" on the UID showcase. Its agents become your builds (one per agent, the newest
// wins), agents taken off the showcase stay marked, and "No es mi cuenta" takes back only what came from it.
// run: test/run-mine.sh   (ZZZ_SHOTDIR=dir saves screenshots)
const fs = require('fs');
const path = require('path');
module.exports = async ({ win, store, saveStore }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code);
  const out = process.env.ZZZ_SHOTDIR;
  const shot = async (name) => { if (!out) return; await wait(300); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name), (await win.webContents.capturePage()).toPNG()); };
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  let fails = 0;
  const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
  const text = (sel) => js(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); return el ? el.innerText.replace(/\\s+/g, ' ').trim() : null; })()`);
  const toasts = () => js(`[...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).join(' | ')`);
  const reload = async () => { saveStore(); await wait(300); win.webContents.reload(); await wait(4500); };
  const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
  try {
    await wait(5000);
    const seeded = store.legacyShowcase?.builds || {};
    const [X, Y, W] = ['1091', '1191', '1221'];
    check([X, Y, W].every((id) => seeded[id]?.input), 'three seeded agents to work with');
    const inp = (id) => JSON.parse(JSON.stringify(seeded[id].input));
    const other = (id) => { const i = inp(id); i.wEngineRefinement = (i.wEngineRefinement || 1) % 5 + 1; return i; };
    const U = '1000000123';
    // The showcase saw all three 2 days ago. Y was redone from screenshots an hour ago (newer: it stays);
    // W from screenshots 10 days ago (older: the showcase replaces it); X is not in your builds yet.
    store.showcases = { [U]: { player: { name: 'Nano', level: 60 }, fetchedAt: ago(1), ttl: 60, builds: Object.fromEntries([X, Y, W].map((id) => [id, { input: inp(id), updatedAt: ago(48), lastScore: seeded[id].lastScore, lastGrade: seeded[id].lastGrade }])) } };
    store.showcaseUid = U; store.uid = U;
    store.builds = { [Y]: { source: 'ocr', input: other(Y), updatedAt: ago(1), lastScore: 50, lastGrade: 'B' }, [W]: { source: 'ocr', input: other(W), updatedAt: ago(240), lastScore: 40, lastGrade: 'C' } };
    await reload();
    await js(`S.view = 'builds'; render()`); await wait(600);
    check(await js(`!!document.querySelector('[data-showcase-mine="1"]')`), 'the showcase has an "Es mi cuenta" button');
    check(/Es mi cuenta/.test(await text('.bl-showcase') || '') && /se quedan aunque/.test(await text('.bl-showcase') || ''), 'it says what the button does');
    await shot('m1-showcase.png');

    await js(`document.querySelector('[data-showcase-mine="1"]').click()`); await wait(1500);
    check(store.myUid === U, 'the UID is saved as yours');
    check(store.builds[X]?.source === 'uid' && store.builds[X].uid === U, 'a new agent moves into your builds');
    check(store.builds[W]?.source === 'uid', 'an older build is replaced by the newer showcase one');
    check(store.builds[Y]?.source === 'ocr', 'a newer build of yours stays');
    check(Object.keys(store.builds).length === 3, `no duplicates: one build per agent (${Object.keys(store.builds).length})`);
    check(/2 builds pasaron a tus builds/.test(await toasts()), `a toast says how many moved (${await toasts()})`);
    check(/Escaparate de tu cuenta/i.test(await text('.bl-showcase') || '') && !(await js(`!!document.querySelector('[data-showcase-agent]')`)), 'the showcase no longer repeats the cards: it says they are in your builds');
    check(await js(`!!document.querySelector('[data-open-agent="${X}"]')`) && /Tu escaparate/.test(await text(`[data-open-agent="${X}"] .bl-src`) || ''), 'the moved agent is in your list, labelled "Tu escaparate"');
    check(await js(`[...document.querySelectorAll('.bl-chip')].some((c) => /Tu escaparate/.test(c.textContent))`), 'the origin filter offers "Tu escaparate"');
    await shot('m2-mine.png');

    // Opening it: when it last changed, and the showcase note.
    await js(`document.querySelector('[data-open-agent="${X}"]').click()`); await wait(1200);
    check(/Tu escaparate · último cambio el \d+\/12\/2026/.test(await text('#main') || ''), `the build says when it last changed (${(await text('#main') || '').match(/Tu escaparate[^.]{0,40}/)?.[0]})`);
    check(/viene de tu escaparate/.test(await text('.sc-note') || ''), 'the showcase note is shown');

    // X taken off the showcase in the game; reading it again keeps X, marked.
    delete store.showcases[U].builds[X];
    await js(`window.zzz.showcaseMine('${U}', true)`); await wait(300);
    check(store.builds[X]?.source === 'uid' && store.builds[X].inShowcase === false, 'an agent taken off the showcase stays, marked');
    await js(`(async () => { await reloadBuilds(); S.view = 'build'; S.selected = '${X}'; render(); })()`); await wait(1000);
    check(/ya no está en tu escaparate/.test(await text('#main') || ''), 'its page says it is no longer in the showcase');
    await js(`S.view = 'builds'; render()`); await wait(600);
    check(/fuera del escaparate/i.test(await text(`[data-open-agent="${X}"] .bl-tag`) || ''), 'its card says so too');
    await shot('m3-out.png');

    // A changed agent on a later read replaces the one that came from the showcase, with the new date.
    store.showcases[U].builds[W] = { input: other(W), updatedAt: ago(0.1), lastScore: 77, lastGrade: 'A' };
    await js(`window.zzz.showcaseMine('${U}', true)`); await wait(300);
    check(store.builds[W].lastScore === 77 && Date.now() - Date.parse(store.builds[W].updatedAt) < 3600e3, 'a later change updates the build and its date');

    // "No es mi cuenta": asks once more, then removes only what came from that showcase.
    await js(`document.querySelector('[data-showcase-mine="0"]').click()`); await wait(300);
    check(/Toca otra vez/.test(await text('[data-showcase-mine="0"]') || '') && store.myUid === U, 'taking it back asks again first');
    await js(`document.querySelector('[data-showcase-mine="0"]').click()`); await wait(1500);
    check(store.myUid === '' && !store.builds[X] && !store.builds[W] && store.builds[Y]?.source === 'ocr', 'only the builds from that showcase are removed');
    check(await js(`!!document.querySelector('[data-showcase-agent]')`) && await js(`!!document.querySelector('[data-showcase-mine="1"]')`), 'the showcase is shown as someone else\'s again');

    // English
    await js(`window.__lang = 'en'; render()`); await wait(400);
    check(/This is my account/.test(await text('.bl-showcase') || ''), 'English button');
    await js(`window.__lang = 'es'; render()`); await wait(300);

    // "Borrar las de HoYoLAB": all of them at once, after a second tap; other builds stay.
    store.builds[X] = { source: 'hoyolab', input: inp(X), updatedAt: ago(2), lastScore: 60, lastGrade: 'A' };
    store.builds[W] = { source: 'hoyolab', input: inp(W), updatedAt: ago(2), lastScore: 61, lastGrade: 'A' };
    await js(`reloadBuilds().then(() => { S.view = 'builds'; render(); })`); await wait(800);
    check(/Borrar las de HoYoLAB \(2\)/.test(await text('#blDelHoyo') || ''), `the button counts the HoYoLAB builds (${await text('#blDelHoyo')})`);
    await js(`document.querySelector('#blDelHoyo').click()`); await wait(300);
    check(/Toca otra vez/.test(await text('#blDelHoyo') || '') && !!store.builds[X], 'it asks again first and deletes nothing yet');
    await js(`document.querySelector('#blDelHoyo').click()`); await wait(1200);
    check(!store.builds[X] && !store.builds[W] && store.builds[Y]?.source === 'ocr', 'only the HoYoLAB builds are deleted');
    check(/Vuelven al darle a Sincronizar/.test(await toasts()), 'the toast says Sincronizar brings them back');
    check(!(await js(`!!document.querySelector('#blDelHoyo')`)), 'no button when there are none');
    await shot('m4-del-hoyo.png');
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  win.webContents.executeJavaScript('0').finally(() => require('electron').app.exit(fails ? 1 : 0));
};
