// PC 1.19.0: "Comparar guías" (official HoYoLAB guide vs Prydwen). Prydwen is mocked with hand-written pages
// (test/fixtures-prydwen.cjs). Checks: nothing is read while the Prydwen column is off; turning it on reads the
// agents list and the agent's page once; the cache holds for a week; page text is shown escaped; the columns
// follow the checkboxes and are saved; a page with no build says so; only Prydwen's agents pages are fetched.
// run: test/run-guides.sh   (ZZZ_SHOTDIR=dir saves screenshots)
const fs = require('fs');
const path = require('path');
const FX = require('./fixtures-prydwen.cjs');
const { isAllowedExternal } = require('../app/src/safe-input.js');
module.exports = async ({ app, win, store, saveStore, setPrydwenFetch }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code);
  const out = process.env.ZZZ_SHOTDIR;
  const shot = async (name) => { if (out) { await js(`document.querySelector('#gcBox')?.scrollIntoView({ block: 'start' })`); await wait(250); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name), (await win.webContents.capturePage()).toPNG()); } };
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  let fails = 0;
  const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
  const fetched = [];
  const pages = { '/zenless/characters': FX.index, '/zenless/characters/sunbringer': FX.sunbringer, '/zenless/characters/ellen': FX.noBuild };
  setPrydwenFetch(async (url, opts) => {
    fetched.push({ url, ua: opts?.headers?.['user-agent'] });
    const p = new URL(url).pathname;
    if (!(p in pages)) return { ok: false, status: 404, url, text: async () => '' };
    return { ok: true, status: 200, url, text: async () => pages[p] };
  });
  const open = async (id) => { await js(`(S.selected = '${id}', S.view = 'build', renderRoster(), render())`); await wait(900); };
  const box = () => js(`(() => { const b = document.querySelector('#gcBox'); if (!b) return null;
    const heads = [...b.querySelectorAll('thead th')].map((x) => x.firstChild?.textContent.trim());
    const col = (i) => [...b.querySelectorAll('tbody tr')].map((tr) => tr.children[i]?.innerText.trim() || '');
    return { heads, official: b.querySelector('[data-gsrc=official]')?.checked, prydwen: b.querySelector('[data-gsrc=prydwen]')?.checked,
      c1: col(1), c2: col(2), notes: [...b.querySelectorAll('.gc-note')].map((x) => x.innerText), foot: b.querySelector('.gc-foot')?.innerText || '',
      bad: b.querySelectorAll('img[src="x"], [onerror]').length, icons: [...b.querySelectorAll('img.gc-ic')].map((i) => i.getAttribute('src')),
      both: [...b.querySelectorAll('.gc-item.both .gc-name')].map((x) => x.textContent.trim()), text: b.innerText }; })()`);
  try {
    await wait(5000);
    check(isAllowedExternal('https://www.prydwen.gg/zenless/characters/sunbringer'), 'Prydwen pages may be opened in the browser');

    // 1. Prydwen off (default): only the official column, nothing read.
    await open('1601');
    let s = await box();
    check(!!s, 'the compare section is shown under the official guide');
    check(s.official === true && s.prydwen === false, 'default: official ticked, Prydwen not');
    check(s.heads.length === 1 && /Plan de HoYoLAB/i.test(s.heads[0]), `one column, the HoYoLAB plan (${s.heads.join(' | ')})`);
    check(/Miraje draconiano/.test(s.c1[0]) && /Monumento de la estrella/.test(s.c1[1]), 'official column lists its W-Engines and 4-piece set');
    check(fetched.length === 0, 'nothing is read from Prydwen while its column is off');
    await shot('g1-official.png');

    // 2. Turn Prydwen on: the agents list and this agent's page are read, once each.
    await js(`(() => { const c = document.querySelector('[data-gsrc=prydwen]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await wait(1500);
    s = await box();
    check(fetched.map((f) => new URL(f.url).pathname).join(',') === '/zenless/characters,/zenless/characters/sunbringer', `read the list, then the agent page (${fetched.map((f) => f.url).join(', ')})`);
    check(fetched.every((f) => f.url.startsWith('https://www.prydwen.gg/zenless/characters')), 'only Prydwen agents pages are fetched');
    check(store.settings.guides?.prydwen === true, 'the choice is saved');
    check(s.heads.length === 2 && s.heads[1] === 'Prydwen', 'two columns: official and Prydwen');
    check(/Miraje draconiano/.test(s.c2[0]) && /\(S1\)/.test(s.c2[0]) && /Sed escarlata/.test(s.c2[0]), `Prydwen W-Engines in Spanish, in order, with refinement (${s.c2[0].replace(/\n/g, ' / ')})`);
    check(/Monumento de la estrella/.test(s.c2[1]), 'Prydwen 4-piece sets in Spanish');
    check(/Tecno pícido/.test(s.c2[2]) && /recomendado/.test(s.c2[2]) && /Punk hormonal \/ Voz astral/.test(s.c2[2]), `2-piece options, recommended marked (${s.c2[2].replace(/\n/g, ' ')})`);
    check(/Prob\.|Probabilidad/.test(s.c2[3]) && /≥/.test(s.c2[3]), `disc 4 priority with Spanish stat names (${s.c2[3].replace(/\n/g, ' ')})`);
    check(/Etéreo/.test(s.c2[4]), `disc 5: element damage in Spanish (${s.c2[4]})`);
    check(/hasta 80%/.test(s.c2[6]), `substats line translated (${s.c2[6]})`);
    check(/75-95%/.test(s.c2[7]) && /2800\+/.test(s.c2[7]), 'endgame targets listed');
    check(/<img src=x onerror/.test(s.c2[0]) && s.bad === 0 && !(await js('window.__pwned')), 'page text is shown as text, never as HTML');
    check(s.icons.length >= 6 && s.icons.every((u) => u.startsWith('../data/')), `rows show the app's own icons (${s.icons.length}, all from ../data/)`);
    check(s.both.some((n) => /Miraje draconiano/.test(n)) && s.both.some((n) => /Monumento de la estrella/.test(n)), `what both guides recommend is tagged (${[...new Set(s.both)].join(', ')})`);
    check(!s.both.some((n) => /Steel Cushion/.test(n)), 'what only one guide lists is not tagged');
    check(await js(`document.querySelectorAll('#gcBox .gc-chips .gc-op').length > 0`), 'stat priorities are chips with operators');
    check(!(await js('window.__ran')), 'nothing from the page runs');
    check(/Prydwen\.gg/.test(s.foot) && /pública/.test(s.foot) && !/permiso/.test(s.foot) && /una vez al mes/.test(s.foot), 'credit, public source and monthly read are stated, with no permission claim');
    // 1.23: "Volver a leer Prydwen" reads just this agent's page, once an hour at most.
    {
      const n0 = fetched.length;
      store.prydwen.fetched.sunbringer -= 2 * 3600e3; // the first read was "over an hour ago"
      await js(`document.querySelector('[data-gc-reread]').click()`); await wait(12500);
      const r = await js(`({ wait: document.querySelector('.gc-reread-wait')?.textContent || '', btn: !!document.querySelector('[data-gc-reread]') })`);
      check(fetched.length === n0 + 1 && fetched[n0].url.endsWith('/sunbringer'), `button reads only this agent's page (${fetched.length - n0})`);
      check(!r.btn && /\d+ min/.test(r.wait), `then it waits an hour (${r.wait})`);
      const again = await js(`window.zzz.prydwenFetch({ slug: 'sunbringer', mode: 'manual' })`);
      check(again?.skipped === true && fetched.length === n0 + 1, 'asking again within the hour reads nothing');
    }
    const marks = await js(`[...document.querySelectorAll('#gcBox tbody tr')].map((tr) => tr.children[2]?.querySelectorAll('.ic.ok').length || 0)`);
    check(marks[0] >= 1 && marks[1] >= 1, `equipped W-Engine and 4-piece set are ticked (${marks.join(',')})`);
    await shot('g2-both.png');

    // 2b. "Por qué se recomienda": the picture opens the reasons below it, like a spoiler.
    const whyText = () => js(`document.querySelector('#gcBox .gc-why')?.innerText || ''`);
    check(/Toca un W-Engine o un set/.test(await js(`document.querySelector('#gcBox .gc-whyhint')?.innerText || ''`)), 'a line says the items can be tapped');
    await js(`document.querySelector('#gcBox tbody tr:nth-child(1) td:nth-child(2) [data-gc-why]').click()`); await wait(900);
    let wt = await whyText();
    check(/Por qué se recomienda/.test(wt) && /Efecto:/.test(wt) && !/Disponible en español/.test(wt), `W-Engine reasons open with its effect in Spanish (${wt.replace(/\n/g, ' / ').slice(0, 260)})`);
    check(/Lo recomiendan HoYoLAB y Prydwen/.test(wt), 'says both guides recommend it');
    check(/Ya lo tienes equipado|Con tu build tendrías/.test(wt), 'says what your build gets with it');
    check(/W-Engine de|solo se activa en agentes de/.test(wt), 'says whether its type suits the agent');
    check(await js(`document.querySelector('#gcBox [data-gc-why][aria-expanded="true"]') !== null`), 'the button says it is open');
    await shot('g2b-why-w.png');
    await js(`document.querySelector('#gcBox [data-gc-why][aria-expanded="true"]').click()`); await wait(300);
    check(!(await js(`!!document.querySelector('#gcBox .gc-why')`)), 'a second tap closes it');
    await js(`document.querySelector('#gcBox tbody tr:nth-child(2) td:nth-child(2) [data-gc-why]').click()`); await wait(900);
    wt = await whyText();
    check(/2 piezas:/.test(wt) && /4 piezas:/.test(wt), `set reasons show both bonuses (${wt.replace(/\n/g, ' / ').slice(0, 260)})`);
    await shot('g2c-why-s.png');
    await js(`document.querySelector('#gcBox [data-gc-why][aria-expanded="true"]').click()`); await wait(200);
    await js(`window.__lang = 'en'; render()`); await wait(1200);
    await js(`document.querySelector('#gcBox tbody tr:nth-child(1) td:nth-child(2) [data-gc-why]').click()`); await wait(900);
    wt = await whyText();
    check(/Why it's recommended/.test(wt) && /Effect:/.test(wt) && /CRIT Rate/.test(wt), `English shows the game's text (${wt.replace(/\n/g, ' / ').slice(0, 200)})`);
    await js(`window.__lang = 'es'; render()`); await wait(1200);

    // 3. Opening the agent again reads nothing (kept for a week).
    await open('1601');
    check(fetched.length === 3, 'reopening the agent reads nothing new');
    const direct = await js(`window.zzz.prydwenFetch({ slug: 'sunbringer' })`);
    check(direct?.skipped === true, 'the page cannot be read again within the week');

    // 4. Only Prydwen; then neither.
    await js(`(() => { const c = document.querySelector('[data-gsrc=official]'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await wait(300);
    s = await box();
    check(s.heads.length === 1 && s.heads[0] === 'Prydwen', 'only the Prydwen column when official is unticked');
    check(store.settings.guides?.official === false, 'that choice is saved too');
    await shot('g3-prydwen.png');
    await js(`(() => { const c = document.querySelector('[data-gsrc=prydwen]'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await wait(300);
    s = await box();
    check(s.heads.length === 0 && /Marca al menos una guía/.test(s.text), 'no guide ticked: asks to tick one');
    await js(`(() => { for (const k of ['official', 'prydwen']) { const c = document.querySelector('[data-gsrc=' + k + ']'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
    await wait(800);

    // 4b. The wait for Prydwen's turn is counted down in the column header.
    const turn = await js(`window.zzz.prydwenWait()`);
    check(turn && turn.gap === 10000 && typeof turn.ms === "number", `the window can ask how long until the next read (${JSON.stringify(turn)})`);
    const txt = await js(`(() => { const st = { until: Date.now() + 7600, loading: true }; return gcLoadingText(st); })()`);
    check(/lista en 8 s/.test(txt) && /primera vez/.test(txt), `countdown text (${txt})`);

    // 5. A found guide waits a month (1.23); after that only the agent page is read again.
    store.prydwen.fetched.sunbringer -= 8 * 24 * 3600e3;
    await open('1601'); await wait(800);
    check(fetched.length === 3, `a week later a found guide is not read again (${fetched.length} reads)`);
    store.prydwen.fetched.sunbringer -= 23 * 24 * 3600e3;
    store.prydwen.fetched.index -= 1 * 24 * 3600e3;
    await open('1601');
    await wait(800);
    check(fetched.length === 4 && fetched[3].url.endsWith('/sunbringer'), `after a month only the agent page is read again (${fetched.length} reads)`);

    // 6. An agent whose Prydwen page has no build: says so, and does not read it again on the next view.
    const before = fetched.length;
    await js(`(() => { S.builds.set('1191', { ...S.builds.get('1601'), agentId: '1191', guide: null }); })()`);
    await open('1191');
    await wait(800);
    s = await box();
    check(fetched.length === before + 1 && fetched[before].url.endsWith('/ellen'), 'the Ellen page is read once');
    check(/no tiene guía de este agente/.test(s.text), 'a page with no build says Prydwen has no guide');
    await open('1191');
    check(fetched.length === before + 1, 'it is not read again on the next view (waits a day)');

    // 7. What the window may save is checked: bad names refused, long text cut.
    const bad = await js(`window.zzz.prydwenSave({ agentId: '1601', slug: '../api/x', data: {} }).then(() => 'saved', (e) => 'refused')`);
    check(bad === 'refused', 'a bad page name is refused');
    await js(`window.zzz.prydwenSave({ agentId: '1031', slug: 'nicole-demara', data: { engines: [{ name: 'x'.repeat(5000) }], subs: 'y'.repeat(5000) } })`);
    const kept = store.prydwen.agents['1031']?.data;
    check(kept && kept.engines[0].name.length <= 120 && kept.subs.length <= 300, 'saved text is length-limited');
    check(fetched.every((f) => /^ZZZ-Proxy-Desk|^test$/.test(f.ua || 'test')), 'requests carry the app user agent');
    saveStore();
  } catch (e) { console.error('ERR', e); fails++; }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  app.exit(fails ? 1 : 0);
};
