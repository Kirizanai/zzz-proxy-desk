// Layout review of the screens new in PC 1.22.0, in Spanish and in English, wide and narrow: nothing overflows
// its box, sticks out of its container or overlaps its neighbours. Saves screenshots to look at (ZZZ_SHOTDIR).
// run: test/run-review.sh
const fs = require('fs');
const path = require('path');
const FX = require('./fixtures-prydwen.cjs');
module.exports = async ({ win, store, saveStore, setPrydwenFetch }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code);
  const out = process.env.ZZZ_SHOTDIR;
  const shot = async (name, sel) => { if (!out) return; if (sel) await js(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'start' })`); await wait(300); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name), (await win.webContents.capturePage()).toPNG()); };
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  let fails = 0;
  const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
  const pages = { '/zenless/characters': FX.index, '/zenless/characters/sunbringer': FX.sunbringer };
  setPrydwenFetch(async (url) => { const p = new URL(url).pathname; return p in pages ? { ok: true, status: 200, url, text: async () => pages[p] } : { ok: false, status: 404, url, text: async () => '' }; });
  // Looks for: text cut or spilling out of its own box, elements sticking out of their container, and
  // neighbours in a row that overlap. Scrolling containers (tables) are allowed to be wider than the page.
  const LAYOUT = require('./layout-check.cjs')();
  const layout = async (what) => { const is = await js(LAYOUT); check(is.length === 0, `${what}: nothing spills, sticks out or overlaps${is.length ? ' — ' + is.slice(0, 6).join(' | ') : ''}`); };
  const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
  const size = async (w, h) => { win.setContentSize(w, h); await wait(700); };
  try {
    await wait(5000);
    const seeded = store.legacyShowcase?.builds || {};
    const U = '1000000123';
    // Builds of every origin: HoYoLAB (seeded), from your showcase (one off the showcase now), screenshots.
    const ids = Object.keys(seeded);
    store.showcases = { [U]: { player: { name: 'Nano', level: 60 }, fetchedAt: ago(1), ttl: 60, builds: Object.fromEntries(ids.slice(0, 2).map((id) => [id, { input: seeded[id].input, updatedAt: ago(48), lastScore: seeded[id].lastScore, lastGrade: seeded[id].lastGrade }])) } };
    store.showcaseUid = U; store.uid = U; store.myUid = U;
    store.builds[ids[0]] = { source: 'uid', uid: U, input: seeded[ids[0]].input, updatedAt: ago(48), lastScore: seeded[ids[0]].lastScore, lastGrade: seeded[ids[0]].lastGrade, inShowcase: true };
    store.builds[ids[2]] = { source: 'uid', uid: U, input: seeded[ids[2]].input, updatedAt: ago(300), lastScore: seeded[ids[2]].lastScore, lastGrade: seeded[ids[2]].lastGrade, inShowcase: false };
    store.builds[ids[1]] = { source: 'ocr', input: seeded[ids[1]].input, updatedAt: ago(5), lastScore: seeded[ids[1]].lastScore, lastGrade: seeded[ids[1]].lastGrade };
    store.settings.guides = { official: true, prydwen: true };
    saveStore(); win.webContents.reload(); await wait(5500);

    for (const lang of (process.env.REVIEW_LANGS ? process.env.REVIEW_LANGS.split(',') : ['es', 'en'])) {
      await js(`window.__lang = '${lang}'; applyStatic()`);
      for (const [w, h] of (process.env.REVIEW_SIZES ? JSON.parse(process.env.REVIEW_SIZES) : [[1360, 900], [1100, 900]])) {
        const tag = `${lang}-${w}`;
        await size(w, h);
        // Builds: every size of card, the delete button, your showcase's note.
        for (const sz of ['s', 'm', 'l']) {
          await js(`blSetPref({ size: '${sz}' }); S.view = 'builds'; renderRoster(); render()`); await wait(700);
          await layout(`${tag} Builds (${sz} cards)`);
        }
        check(await js(`!!document.querySelector('#blDelHoyo') && /\\(\\d+\\)/.test(document.querySelector('#blDelHoyo').textContent)`), `${tag} the HoYoLAB delete button is there`);
        await shot(`r-${tag}-builds.png`);
        await shot(`r-${tag}-showcase.png`, '.bl-showcase');
        // The delete button asking again, and "No es mi cuenta" asking again: longer labels.
        await js(`document.querySelector('#blDelHoyo').click(); document.querySelector('[data-showcase-mine="0"]').click()`); await wait(300);
        await layout(`${tag} Builds while asking to confirm`);
        await shot(`r-${tag}-confirm.png`, '.bl-tools');
        await js(`S.view = 'builds'; render()`); await wait(400);
        // Someone else's showcase (cards and "Es mi cuenta").
        await js(`S.showcase = { ...S.showcase, mine: false }; render()`); await wait(500);
        await layout(`${tag} someone else's showcase`);
        await shot(`r-${tag}-other.png`, '.bl-showcase');
        await js(`S.showcase = { ...S.showcase, mine: true }`);
        // A build from your showcase that left it: label and note.
        await js(`S.selected = '${ids[2]}'; S.view = 'build'; renderRoster(); render()`); await wait(900);
        await js(`window.scrollTo(0, 0); document.querySelector('#main').scrollTop = 0`); await shot(`r-${tag}-build-top.png`);
        await layout(`${tag} build off the showcase`);
        await shot(`r-${tag}-build-out.png`);
        // Comparar guías with reasons open in both columns (a W-Engine and a set).
        await js(`S.selected = '1601'; S.view = 'build'; renderRoster(); render()`); await wait(2500);
        await js(`(() => { document.querySelectorAll('#gcBox [data-gc-why][aria-expanded="true"]').forEach((x) => x.click()); const b = [...document.querySelectorAll('#gcBox [data-gc-why]')]; b[0]?.click(); b[b.length - 1]?.click(); const s = document.querySelector('#gcBox tbody tr:nth-child(2) [data-gc-why]'); s?.click(); })()`); await wait(1500);
        check(await js(`document.querySelectorAll('#gcBox .gc-why').length >= 2`), `${tag} reasons open`);
        await layout(`${tag} Comparar guías with reasons open`);
        await shot(`r-${tag}-why.png`, '#gcBox');
        // Settings: the version card.
        await js(`S.view = 'settings'; renderRoster(); render()`); await wait(900);
        await layout(`${tag} Settings`);
        await shot(`r-${tag}-settings.png`, '#updSec');
      }
    }
    await size(1360, 900);
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  require('electron').app.exit(fails ? 1 : 0);
};
