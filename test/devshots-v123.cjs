// PC 1.23.0: live Inicio (greeting, quick chips, agent of the day, cards that react), holographic cards, channel
// calendar, look (themes, animations), and "Tu año" (story mode, guess before you see, streaks, last year).
// Layout checked in Spanish and English, wide and narrow. run: test/run-v123.sh
const fs = require('fs');
const path = require('path');
module.exports = async ({ win }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code);
  const out = process.env.ZZZ_SHOTDIR;
  const shot = async (name) => { if (!out) return; await wait(300); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name), (await win.webContents.capturePage()).toPNG()); };
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  let fails = 0;
  const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
  const LAYOUT = require('./layout-check.cjs')();
  const LAYOUT_YR = require('./layout-check.cjs')('#yrModal');
  const layout = async (what, code = LAYOUT) => { const is = await js(code); check(is.length === 0, `${what}: nothing spills, sticks out or overlaps${is.length ? ' — ' + is.slice(0, 6).join(' | ') : ''}`); };
  const size = async (w, h) => { win.setContentSize(w, h); await wait(700); };
  const go = async (v) => { await js(`S.view = '${v}'; renderRoster(); render()`); await wait(900); };
  try {
    await wait(6000);
    // ---- Inicio
    await size(1360, 900); await go('home');
    check(await js(`/^(Buenos días|Buenas tardes|Buenas noches), /.test(document.querySelector('.hg-hi').textContent)`), 'greeting by the time of day');
    // With a channel on (the banner shows its pity and end): battery full in…, daily activity, Shiyu ends (1.23.1).
    const chipTxt = await js(`[...document.querySelectorAll('.hg-chip')].map((c) => (c.hidden ? '[hidden]' : '') + c.textContent.trim()).join(' | ')`);
    check(/Batería llena(en \d|Ya está llena)/.test(chipTxt) && /Actividad diaria\d+\/\d+/.test(chipTxt) && !/\/90/.test(chipTxt) && !/Canal termina/.test(chipTxt), `quick chips don't repeat the banner (${chipTxt})`);
    const shiyu = await js(`window.zzz.shiyuEnds()`);
    check(shiyu === null || (await js(`(() => { const c = document.getElementById('hgShiyu'); return !!c && (c.hidden || /en \\d/.test(c.textContent)); })()`)), `Shiyu chip only with a known end (${shiyu})`);
    check(await js(`!!document.querySelector('.home-today.pending, .home-today.all-done')`), '"Hoy" card says pending or done');
    check(await js(`[...document.querySelectorAll('.hb-card')].every((c) => c.classList.contains('holo')) && !!document.querySelector('.hb-card.holo-x, .hb-card.holo-s')`), 'build cards are holographic, gold/rainbow for S and X');
    // Agent of the day: same pick all day, one of the top builds.
    check(await js(`(() => { const a = homeDayPick(), b = homeDayPick(); return !!a && a === b && homeTopBuilds(6).includes(a); })()`), 'agent of the day is stable and one of your best');
    check(await js(`(() => { const v = S.signals.view; S.signals.view = null; const x = homeHeroBuild(); S.signals.view = v; return /Agente del día/.test(x); })()`), 'without a channel the hero shows the agent of the day');
    // ---- S animation: sparks, flash, pity counts up to its value
    await js(`S.store.settings.signals = { ...S.store.settings.signals, animateNew: true }; queueNewS([{ ...S.signals.view.channels[0].records[0], ch: 'CHARACTER_UP', mark: 'won', pity: 56 }])`); await wait(2600);
    check(await js(`!!document.querySelector('.nsx .nsx-sparks i') && !!document.querySelector('.nsx .nsx-flash') && document.querySelector('.nsx-pity b').textContent === '56'`), 'S animation: sparks, flash, pity ends at 56');
    await js(`document.querySelector('.nsx')?.click()`); await wait(500);
    // ---- Channel calendar
    await go('signals');
    check(await js(`document.querySelectorAll('.sg-tl .tl-row:not(.tl-head)').length >= 3`), 'calendar lists current and announced channels');
    check(await js(`!!document.querySelector('.tl-row.live .tl-bar') && !!document.querySelector('.tl-row.soon .tl-bar')`), 'live and upcoming bars');
    check(await js(`[...document.querySelectorAll('.tl-need')].some((x) => /máx\\. \\d+ tiradas/.test(x.textContent))`), '"para asegurarlo" from your pity');
    check(await js(`(() => { const c = S.signals.view.channels.find((x) => x.key === 'CHARACTER_UP'); const n = c.guaranteed ? c.hard - c.pity : c.hard - c.pity + c.hard; return [...document.querySelectorAll('.tl-need')].some((x) => x.textContent.includes(String(n))); })()`), 'calendar count matches the calculator');
    // ---- Look: theme saved, applied and validated; animations off
    await go('settings');
    await js(`document.querySelector('[data-theme-pick="fire"]').click()`); await wait(700);
    check(await js(`getComputedStyle(document.documentElement).getPropertyValue('--neon').trim() === '#ff5a2b' && S.store.settings.look.theme === 'fire'`), 'Fuego theme applied');
    check(await js(`window.zzz.getStore ? window.zzz.getStore().then((s) => s.settings.look.theme === 'fire') : true`), 'theme saved');
    await js(`document.querySelector('[data-theme-pick="auto"]').click()`); await wait(600);
    await js(`S.selected = homeTopBuilds(1)[0].result.agent.id; S.view = 'build'; renderRoster(); render()`); await wait(900);
    check(await js(`(() => { const a = S.agentsById.get(String(S.selected)); return getComputedStyle(document.documentElement).getPropertyValue('--neon').trim() === ELEMENT_COLOR[a.element]; })()`), 'automatic uses the open agent element');
    await go('home');
    check(await js(`getComputedStyle(document.documentElement).getPropertyValue('--neon').trim() === '#d7ff1e'`), 'automatic is neon outside a build');
    const bad = await js(`window.zzz.setSettings({ settings: { look: { theme: '<x>', motion: 'no', evil: 1 } } }).then(() => window.zzz.getStore ? window.zzz.getStore() : null)`);
    if (bad) check(bad.settings.look.theme === 'neon' && bad.settings.look.motion === true && !('evil' in bad.settings.look), 'bad look values are cleaned');
    await js(`S.store.settings.look = { theme: 'neon', motion: false }; applyLook()`);
    check(await js(`document.body.classList.contains('no-motion')`), 'animations off');
    await js(`S.store.settings.look = { theme: 'neon', motion: true }; applyLook()`);
    // ---- Tu año
    await go('signals');
    await js(`sgSetPref({ yrHide: [], yrGuess: true, yrPity: true, yrCh: 'all', yrType: 'all' })`); await wait(300);
    await js(`openYearRecap()`); await wait(1500);
    // Nothing covers the picture or the buttons: what a mouse would hit at their centre is them (1.23 hotfix).
    check(await js(`(() => { const hit = (el) => { const r = el.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!x && (el === x || el.contains(x)); }; return hit(document.querySelector('#yrSlide')) && hit(document.querySelector('#yrVideo')) && hit(document.querySelector('.yr-nav.next')) && hit(document.querySelector('#yrClose')); })()`), 'the mouse reaches the picture and the buttons');
    const keys = await js(`[...document.querySelectorAll('.yr-dots button')].length`);
    check(keys === 7, `seven pictures (${keys})`);
    const slideKey = () => js(`document.querySelector('#yrSlide .yr-slide').className.split(' ')[1]`);
    const seen = [];
    for (let i = 0; i < keys; i++) {
      await js(`document.querySelector('[data-yr-i="${i}"]').click()`); await wait(700);
      const k = await slideKey(); seen.push(k);
      if (k === 'yr-months' || k === 'yr-fifty') {
        check(await js(`!!document.querySelector('#yrSlide .yr-guess') && !document.querySelector('#yrSlide .yr-slide .yr-guess')`), `${k}: question over the picture, not inside it`);
        await js(`document.querySelector('.yr-g-opt').click()`); await wait(1500);
        check(await js(`!document.querySelector('#yrSlide .yr-guess')`), `${k}: answered, picture shown`);
      }
    }
    check(seen.join(',') === 'yr-cover,yr-extremes,yr-fifty,yr-streak,yr-months,yr-versus,yr-coll', `order: ${seen.join(',')}`);
    await js(`document.querySelector('[data-yr-i="3"]').click()`); await wait(1800);
    check(await js(`/^\\d+$/.test(document.querySelector('.yr-stk b').textContent)`), 'streak numbers');
    await js(`document.querySelector('[data-yr-i="5"]').click()`); await wait(1800);
    check(await js(`document.querySelectorAll('.yr-vs-row:not(.yr-vs-head)').length >= 3 && !!document.querySelector('.yr-vs-row.up, .yr-vs-row.down')`), 'this year against the last, with arrows');
    // Numbers reach their value; a saved picture has no animation left.
    check(await js(`document.querySelector('.yr-vs-new').textContent.length > 0`), 'numbers shown');
    // Guess off: no question.
    await js(`document.querySelector('#yrGuess').click()`); await wait(900);
    await js(`document.querySelector('[data-yr-i="4"]').click()`); await wait(700);
    check(await js(`!document.querySelector('#yrSlide .yr-guess')`), 'guess off: no question');
    // Story mode: bars, auto advance, tap to go back, Escape leaves.
    await js(`document.querySelector('[data-yr-i="0"]').click()`); await wait(500);
    await js(`document.querySelector('#yrStory').click()`); await wait(600);
    check(await js(`document.querySelector('#yrModal').classList.contains('story') && document.querySelectorAll('.yr-prog span').length === 7`), 'story mode with 7 bars');
    await wait(5400);
    check(await js(`document.querySelector('#yrSlide .yr-slide').classList.contains('yr-extremes')`), 'story goes on by itself');
    await layout('story mode', LAYOUT_YR);
    await shot('v123-story.png');
    await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await wait(400);
    check(await js(`!document.querySelector('#yrModal').classList.contains('story') && !document.querySelector('#yrModal').hidden`), 'Escape leaves story mode only');
    // Video for reels: the panel, and a short video made with two pictures (the real steps, smaller).
    await js(`document.querySelector('#yrVideo').click()`); await wait(800);
    check(await js(`!document.querySelector('#yrVPanel').hidden && document.querySelectorAll('#yrVPanel input[name=yvA]').length === 3 && document.querySelector('#yrVPanel input[value=app]').checked && document.querySelector('#yrVPanel input[value=mine]').disabled`), 'video panel: app sound by default, own audio, no sound');
    await layout('video panel', LAYOUT_YR); await shot('v123-video-panel.png');
    const vid = await js(`(async () => { const view = S.signals.view, year = yearRecapYears(view)[0], d = yearRecapData(view, year); const html = yearSlides(d).slice(0, 2);
      const slides = html.map((x, i) => ({ html: x, key: /yr-slide yr-(\\w+)/.exec(x)[1], guess: i === 1 ? { q: 'q', opts: [['yes', 'Sí'], ['no', 'No']], right: ['yes'], half: false } : null }));
      const r = await yrMakeVideo({ slides, year }); const b = r.bytes; const txt = String.fromCharCode(...b.subarray(0, 4096));
      const r2 = await yrMakeVideo({ slides: slides.slice(0, 1), year, silent: true });
      return { n: b.length, ftyp: String.fromCharCode(...b.subarray(4, 8)), avc: txt.includes('avc1') || String.fromCharCode(...b.subarray(b.length - 200000)).includes('avc1'), audio: r.audio, sec: r.seconds, silentAudio: r2.audio }; })()`);
    check(vid.ftyp === 'ftyp' && vid.n > 100000 && vid.sec > 10, `video is an MP4 (${JSON.stringify(vid)})`);
    check(!!vid.audio && vid.silentAudio === null, 'app sound by default; "no sound" has no audio track');
    check(await js(`!document.querySelector('#yvStage')`), 'nothing left on screen after the video');
    await js(`document.querySelector('#yvCancel').click()`); await wait(300);
    await js(`document.querySelector('#yrClose').click()`); await wait(300);
    await js(`sgSetPref({ yrGuess: true })`);
    // ---- Layout: Spanish and English, wide and narrow
    for (const lang of ['es', 'en']) {
      await js(`window.__lang = '${lang}'; applyStatic()`);
      for (const [w, h] of [[1360, 900], [1000, 900]]) {
        const tag = `${lang}-${w}`;
        await size(w, h);
        await go('home'); await layout(`${tag} Inicio`); await shot(`v123-${tag}-home.png`);
        await go('signals'); await js(`document.querySelector('.sg-tl').scrollIntoView()`); await layout(`${tag} Señales (calendar)`); await shot(`v123-${tag}-tl.png`);
        await go('settings'); await js(`document.querySelector('#lookSec').scrollIntoView()`); await layout(`${tag} Ajustes (look)`); await shot(`v123-${tag}-look.png`);
        await go('signals'); await js(`openYearRecap()`); await wait(1400);
        for (let i = 0; i < 7; i++) {
          await js(`document.querySelector('[data-yr-i="${i}"]').click()`); await wait(1700);
          await layout(`${tag} year picture ${i + 1}`, LAYOUT_YR);
          if (await js(`!!document.querySelector('#yrSlide .yr-guess')`)) { await layout(`${tag} year question ${i + 1}`, LAYOUT_YR); await shot(`v123-${tag}-guess${i}.png`); await js(`document.querySelector('.yr-g-skip').click()`); await wait(1800); await layout(`${tag} year picture ${i + 1} after`, LAYOUT_YR); }
          await shot(`v123-${tag}-yr${i}.png`);
        }
        await js(`document.querySelector('#yrClose').click()`); await wait(300);
      }
    }
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  require('electron').app.exit(fails ? 1 : 0);
};
