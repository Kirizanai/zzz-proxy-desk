// PC 1.14: Inicio (opens on it, logo goes back), rank medals, the new S-Rank animation (waits while the window
// is hidden, can be turned off), the luck chart, the year summary (slides, save all) and the build card.
// Needs a store.json with builds, Señales and notes (ZZZ_USERDATA). HoYoLAB portraits come from ZZZ_FACES.
// run: ZZZ_USERDATA=/tmp/ud12 ZZZ_FACES=/tmp/faces ZZZ_DEVSCRIPT=$PWD/test/devshots-v12.cjs ZZZ_SHOTDIR=/tmp/shots12 electron app
const fs = require('fs'), os = require('os'), path = require('path');
const electron = require('electron');
module.exports = async ({ app, win, send }) => {
  const out = process.env.ZZZ_SHOTDIR;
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
  const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
  try {
    win.setContentSize(1600, 1000);
    await wait(2500);
    await js(`render()`); await wait(1200);

    // Inicio
    check('opens on Inicio', await js(`S.view`) === 'home');
    check('hero names the exclusive channel agents', await js(`/Sunbringer/i.test(document.querySelector('.home-hero h2').textContent)`));
    check('hero shows pity and next-S state', await js(`!!document.querySelector('.home-hero .sg-pity b') && !!document.querySelector('.home-hero .meter')`));
    check('battery, today and last S cards', await js(`!!document.querySelector('.home-card.dl-batt') && !!document.querySelector('.home-today') && !!document.querySelector('.home-last .hl-name')`));
    const top = await js(`[...document.querySelectorAll('.hb-card')].map((c) => [c.querySelector('.hb-name').textContent, c.querySelector('.medal i')?.textContent])`);
    check('best builds (up to four), each with a medal', top.length >= 3 && top.length <= 4 && top.every(([n, m]) => n && m), JSON.stringify(top));
    await shot('h1-home.png');
    const firstId = await js(`document.querySelector('.hb-card').dataset.openAgent`);
    await js(`document.querySelector('.hb-card').click()`); await wait(600);
    check('a build card opens that build', await js(`S.view === 'build' && S.selected === '${firstId}'`));
    check('logo is the Inicio button', await js(`document.querySelector('.brand-home').getAttribute('aria-label')`) === 'ZZZ - Proxy Desk: Inicio');
    await js(`document.querySelector('.brand-home').click()`); await wait(500);
    check('logo goes back to Inicio', await js(`S.view`) === 'home');

    // medals
    await js(`S.view = 'builds'; render()`); await wait(600);
    const roster = await js(`[...document.querySelectorAll('.bl-card .medal')].map((m) => m.className)`);
    check('Builds grades are medals', roster.length >= 3 && roster.every((c) => /md-(x|sp|s|ap|a|b|c|d|e|f)\b/.test(c)), roster.slice(0, 3).join(' | '));
    await js(`S.view = 'build'; render()`); await wait(600);
    check('score plate carries a large medal', await js(`!!document.querySelector('.stamp .tier-medal .medal.xl')`));
    check('medal has an accessible name', /^Rango /.test(await js(`document.querySelector('.stamp .medal').getAttribute('aria-label')`)));

    // build card
    await js(`openShare(S.selected)`); await wait(1500);
    check('build card: v2 with art, name and medal (defaults)', await js(`(() => { const c = document.querySelector('#shareCard'); return c.classList.contains('v2') && !!c.querySelector('.sc-art') && !!c.querySelector('.sc-id h3').textContent && !!c.querySelector('.stamp .medal'); })()`));
    check('build card: six discs with their medal', await js(`document.querySelectorAll('#shareCard .mini .disc .disc-medal .medal').length`) === 6);
    check('build card: nothing spills out of the card', await js(`(() => { const c = document.querySelector('#shareCard').getBoundingClientRect(); return [...document.querySelectorAll('#shareCard .mini .disc')].every((d) => d.getBoundingClientRect().bottom <= c.bottom - 20); })()`));
    await shot('h2-card.png');
    await js(`document.querySelector('#shareModal').hidden = true`);

    // Builds tab
    check('side list has no agents, Builds is a menu button', await js(`!document.querySelector('#roster') && !!document.querySelector('.tools [data-nav="builds"]') && document.querySelectorAll('.tools .tool').length === 10`));
    await js(`document.querySelector('.tools [data-nav="builds"]').click()`); await wait(600);
    const total = await js(`S.builds.size`);
    check('Builds tab: a card per build', await js(`document.querySelectorAll('.bl-card').length`) === total, String(total));
    await js(`document.querySelector('[data-bl-size="l"]').click()`); await wait(400);
    check('size: large, remembered', await js(`document.querySelector('.bl-grid').classList.contains('size-l') && S.store.settings.builds.size === 'l'`));
    await shot('h1b-builds-l.png');
    await js(`document.querySelector('[data-bl-size="s"]').click()`); await wait(400);
    check('size: small', await js(`document.querySelector('.bl-grid').classList.contains('size-s')`));
    await js(`(() => { const i = document.querySelector('#blSearch'); i.value = 'miy'; i.dispatchEvent(new Event('input')); })()`); await wait(300);
    check('search by name', await js(`[...document.querySelectorAll('.bl-card .hb-name')].map((x) => x.textContent).join()`) === 'Miyabi');
    check('typing a search shows "clear filters"', await js(`document.querySelector('#blSearch').value === 'miy' && !document.querySelector('#blClear').hidden`));
    await js(`document.querySelector('#blClear').click()`); await wait(300);
    check('clear empties the search', await js(`document.querySelector('#blSearch').value === '' && document.querySelector('#blClear').hidden`));
    await js(`document.querySelector('[data-bl="el"]').click()`); await wait(300);
    const el = await js(`document.querySelector('[data-bl="el"].on').dataset.v`);
    check('element filter', await js(`(() => { const ids = [...document.querySelectorAll('.bl-card')].map((c) => c.dataset.openAgent); return ids.length > 0 && ids.every((id) => S.agentsById.get(id).element === '${el}'); })()`), el);
    await js(`document.querySelector('[data-bl="rk"][data-v="X"]').click()`); await wait(300);
    check('element + rank filters together', await js(`[...document.querySelectorAll('.bl-card')].every((c) => c.querySelector('.medal.md-x'))`) && /de/.test(await js(`document.querySelector('#blCount').textContent`)));
    await js(`document.querySelector('.bl-tools [data-bl-clear]').click()`); await wait(300);
    check('clear filters', await js(`document.querySelectorAll('.bl-card').length`) === total);
    await js(`document.querySelector('[data-bl="src"]')?.click()`); await wait(300);
    check('origin filter', await js(`(() => { const on = document.querySelector('[data-bl="src"].on'); if (!on) return true; return [...document.querySelectorAll('.bl-card .bl-src')].every((x) => x.textContent.startsWith(document.querySelector('[data-bl="src"].on').textContent.trim())); })()`));
    await js(`document.querySelector('.bl-tools [data-bl-clear]')?.click()`); await wait(300);
    await js(`(() => { const s2 = document.querySelector('#blSort'); s2.value = 'name'; s2.dispatchEvent(new Event('change')); })()`); await wait(300);
    const names = await js(`[...document.querySelectorAll('.bl-card .hb-name')].map((x) => x.textContent)`);
    check('sort by name', names.join('|') === [...names].sort((a, b) => a.localeCompare(b, 'es')).join('|'));
    await js(`(() => { const s2 = document.querySelector('#blSort'); s2.value = 'score'; s2.dispatchEvent(new Event('change')); })()`); await wait(300);
    await js(`document.querySelector('[data-bl-size="m"]').click()`); await wait(300);
    const order = await js(`[...document.querySelectorAll('.bl-card')].map((c) => c.dataset.openAgent)`);
    await js(`document.querySelector('.bl-card').click()`); await wait(600);
    check('card opens its build, position shown', await js(`S.view === 'build' && S.selected === '${order[0]}' && /1 de/.test(document.querySelector('.bnav .hint').textContent)`));
    check('Builds stays marked in the menu', await js(`document.querySelector('.tools [data-nav="builds"]').getAttribute('aria-current')`) === 'true');
    await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))`); await wait(500);
    check('arrow key: next build in the same order', await js(`S.selected`) === order[1]);
    await js(`document.querySelector('#bPrev').click()`); await wait(500);
    check('previous button', await js(`S.selected`) === order[0]);
    await js(`document.querySelector('#bBack').click()`); await wait(400);
    check('back to Builds', await js(`S.view`) === 'builds');

    // share options
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'share-'));
    const pic = path.join(tmp, 'pic.png');
    fs.writeFileSync(pic, electron.nativeImage.createFromBuffer(fs.readFileSync(path.join(__dirname, '..', 'app', 'build', 'icon.png'))).resize({ width: 1600, height: 900 }).toPNG());
    await js(`S.selected = '${order[0]}'; S.view = 'build'; render()`); await wait(600);
    check('button is called Compartir', (await js(`document.querySelector('#shareBtn').textContent`)) === 'Compartir');
    await js(`document.querySelector('#shareBtn').click()`); await wait(1500);
    check('share: options above the card', await js(`document.querySelectorAll('#shareOpts [data-so]').length === 6 && document.querySelectorAll('#shareOpts [data-so-uid]').length === 3`));
    const nick = await js(`S.store.player?.name || S.store.hoyolab?.nickname`);
    check('share: nick shown by default, UID hidden', await js(`document.querySelector('#shareCard .sc-kick').textContent.includes('${nick}') && !/UID/.test(document.querySelector('#shareCard').textContent)`));
    await js(`document.querySelector('[data-so="nick"]').click()`); await wait(300);
    await js(`document.querySelector('[data-so-uid="full"]').click()`); await wait(300);
    const uid = await js(`S.store.hoyolab?.uid || S.store.uid`);
    check('share: nick off, full UID on', await js(`!(document.querySelector('#shareCard .sc-kick')?.textContent || '').includes('${nick}') && document.querySelector('#shareCard').textContent.includes('UID ${uid}')`));
    await js(`document.querySelector('[data-so-uid="partial"]').click()`); await wait(300);
    check('share: partial UID', await js(`/UID \\d{3}•+\\d{3}/.test(document.querySelector('#shareCard').textContent) && !document.querySelector('#shareCard').textContent.includes('${uid}')`));
    await js(`document.querySelector('[data-so="discs"]').click()`); await wait(300);
    check('share: discs off', await js(`!document.querySelector('#shareCard .mini')`));
    check('share: choices remembered', await js(`(() => { const p = S.store.settings.share; return p.nick === false && p.uid === 'partial' && p.discs === false; })()`));
    electron.dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [pic] });
    await js(`document.querySelector('#soPick').click()`); await wait(1500);
    check('share: own picture on the card', await js(`!!document.querySelector('#shareCard.custom .sc-custom img') && !document.querySelector('#shareCard .sc-art')`));
    const ud = app.getPath('userData');
    check('share: picture kept for that agent', fs.existsSync(path.join(ud, 'share-art', `${order[0]}.jpg`)));
    await js(`(() => { const z = document.querySelector('#soZoom'); z.value = 2; z.dispatchEvent(new Event('input')); })()`); await wait(300);
    const r0 = JSON.parse(await js(`JSON.stringify(document.querySelector('#shareCard').getBoundingClientRect())`));
    const x0 = Math.round(r0.x + 400), y0 = Math.round(r0.y + 250);
    win.webContents.sendInputEvent({ type: 'mouseDown', x: x0, y: y0, button: 'left', clickCount: 1 });
    for (let i = 1; i <= 8; i++) { win.webContents.sendInputEvent({ type: 'mouseMove', x: x0 + i * 20, y: y0 + i * 10, button: 'left' }); await wait(20); }
    win.webContents.sendInputEvent({ type: 'mouseUp', x: x0 + 160, y: y0 + 80, button: 'left', clickCount: 1 });
    await wait(700);
    const art = JSON.parse(await js(`JSON.stringify(S.share.art)`));
    check('share: zoom and drag move the picture', art.z === 2 && art.x < 0.5 && art.y < 0.3, JSON.stringify(art));
    await shot('h2b-share-own.png');
    const saved = path.join(tmp, 'card.png');
    electron.dialog.showSaveDialog = async () => ({ canceled: false, filePath: saved });
    await js(`document.querySelector('#shareSave').click()`);
    for (let i = 0; i < 20 && !fs.existsSync(saved); i++) await wait(250);
    check('share: saved picture is the card', fs.existsSync(saved) && electron.nativeImage.createFromPath(saved).getSize().width >= 960);
    await js(`document.querySelector('#shareClose').click()`); await wait(300);
    await js(`document.querySelector('#shareBtn').click()`); await wait(1500);
    check('share: own picture and its place come back', await js(`!!document.querySelector('#shareCard.custom') && S.share.art.z === 2`));
    await js(`document.querySelector('#soRemove').click()`); await wait(800);
    check('share: remove own picture', await js(`!document.querySelector('#shareCard.custom') && !!document.querySelector('#shareCard .sc-art')`) && !fs.existsSync(path.join(ud, 'share-art', `${order[0]}.jpg`)));
    await js(`(() => { document.querySelector('[data-so="nick"]').click(); document.querySelector('[data-so="discs"]').click(); document.querySelector('[data-so-uid="hidden"]').click(); })()`); await wait(300);
    await js(`document.querySelector('#shareClose').click()`); await wait(300);

    // new S animation
    const rec = (over) => ({ ch: 'CHARACTER_UP', id: '1601', kind: 'agent', name: 'Dama del Albor', rarity: 'S', pity: 56, sort: 9001, time: Date.now(), mark: 'won', ...over });
    send('signals:new', [rec(), rec({ ch: 'WEAPON_UP', id: '14166', kind: 'wengine', name: '', pity: 19, sort: 9002, mark: 'lost' })]);
    await wait(1600);
    check('animation shows the first S', await js(`(() => { const n = document.querySelector('.nsx'); return !!n && /Sunbringer/i.test(n.querySelector('.nsx-name').textContent) && n.querySelector('.nsx-stamp.won') && (n.querySelector('.nsx-pity b').dataset.final || n.querySelector('.nsx-pity b').textContent) === '56'; })()`));
    check('it says one more is waiting', /1/.test(await js(`document.querySelector('.nsx-close').textContent`)));
    await shot('h3-new-s.png');
    await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await wait(700);
    check('Escape moves on to the next one', await js(`document.querySelectorAll('.nsx').length === 1 && !!document.querySelector('.nsx .nsx-stamp.lost')`));
    await js(`document.querySelector('.nsx').click()`); await wait(500);
    check('click closes the last one', await js(`!document.querySelector('.nsx')`));
    win.hide(); await wait(400);
    send('signals:new', [rec({ sort: 9003 })]); await wait(800);
    const hiddenShown = await js(`!!document.querySelector('.nsx')`);
    win.show(); await wait(1200);
    check('waits while the window is hidden, plays when shown', !hiddenShown && await js(`!!document.querySelector('.nsx')`), `hidden: ${hiddenShown}`);
    await js(`document.querySelector('.nsx')?.click()`); await wait(500);
    await js(`S.view = 'settings'; render()`); await wait(500);
    check('setting is on by default', await js(`document.querySelector('#setSgAnim').checked`));
    await js(`(() => { const b = document.querySelector('#setSgAnim'); b.checked = false; b.dispatchEvent(new Event('change')); })()`); await wait(400);
    send('signals:new', [rec({ sort: 9004 })]); await wait(800);
    check('turned off: no animation', await js(`!document.querySelector('.nsx')`));
    await js(`(() => { const b = document.querySelector('#setSgAnim'); b.checked = true; b.dispatchEvent(new Event('change')); })()`); await wait(300);

    // luck chart
    await js(`S.view = 'signals'; render()`); await wait(1000);
    const bars = await js(`document.querySelectorAll('#sgLuck .lc-bar').length`);
    const withPity = await js(`S.signals.view.channels.find((c) => c.key === S.sgTab).records.filter((r) => r.pity).length`);
    check('luck chart: one bar per S', bars === withPity && bars > 10, `${bars} / ${withPity}`);
    check('luck chart: your average and the game average', await js(`!!document.querySelector('#sgLuck .lc-line.you') && !!document.querySelector('#sgLuck .lc-line.game')`));
    await js(`(() => { const h = document.querySelectorAll('#sgLuck .lc-hit')[5]; const r = h.getBoundingClientRect(); h.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: r.x + 2, clientY: r.y + 40 })); })()`); await wait(200);
    check('luck chart: hover shows the S', await js(`(() => { const tp = document.querySelector('#sgLuck .lc-tip'); return !tp.hidden && tp.textContent.length > 5; })()`));
    await js(`document.querySelector('#sgLuck').scrollIntoView({ block: 'start' })`);
    await shot('h4-luck.png');
    await js(`document.querySelector('[data-sg-tab="WEAPON_UP"]').click()`); await wait(400);
    check('luck chart follows the channel tab', await js(`document.querySelector('#sgLuck').dataset.ch`) === 'WEAPON_UP');

    // year summary
    await js(`window.scrollTo(0, 0); document.querySelector('#sgYear').click()`); await wait(1800);
    const n = await js(`document.querySelectorAll('#yrModal .yr-dots button').length`);
    check('year summary: slides', n >= 4, String(n));
    check('year summary: cover has the year and S count', await js(`/\\d{4}/.test(document.querySelector('.yr-title b').textContent) && +document.querySelector('.yr-big b').textContent.replace(/\\D/g, '') > 0`));
    await shot('h5-year.png');
    await js(`document.querySelector('#yrModal .next').click()`); await wait(900);
    check('year summary: next slide', await js(`document.querySelector('#yrModal .yr-dots .on').dataset.yrI`) === '1');
    await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))`); await wait(900);
    check('year summary: arrow keys move', await js(`document.querySelector('#yrModal .yr-dots .on').dataset.yrI`) === '2');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yr-'));
    electron.dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [dir] });
    await js(`document.querySelector('#yrSaveAll').click()`);
    for (let i = 0; i < 40 && fs.readdirSync(dir).length < n; i++) await wait(500);
    const files = fs.readdirSync(dir).sort();
    check('year summary: save all writes one PNG per slide', files.length === n && files.every((f) => /^ZZZ-resumen-\d{4}-\d\.png$/.test(f)), files.join(', '));
    check('year summary: slides are real pictures', files.every((f) => fs.statSync(path.join(dir, f)).size > 20000));
    check('year summary: back on the slide it was on', await js(`document.querySelector('#yrModal .yr-dots .on').dataset.yrI`) === '2');
    // The year pictures, improved: collection grouped with every S in it, filters, a clean chart, no overlaps.
    const LAYOUT = require('./layout-check.cjs')('#yrModal');
    const goto = async (cls) => { const found = await js(`(() => { const n = document.querySelectorAll('#yrModal .yr-dots button').length; for (let i = 0; i < n; i++) { document.querySelectorAll('#yrModal .yr-dots button')[i].click(); if (document.querySelector('#yrSlide .${cls}')) return true; } return false; })()`); await wait(900); return found; };
    for (const lang of ['es', 'en']) {
      await js(`window.__lang = '${lang}'; applyStatic(); document.querySelector('#yrClose').click(); document.querySelector('#sgYear').click()`); await wait(1800);
      for (let i = 0; i < n; i++) {
        await js(`document.querySelectorAll('#yrModal .yr-dots button')[${i}].click()`); await wait(700);
        const is = await js(LAYOUT);
        check(`year ${lang} picture ${i + 1}: nothing spills, sticks out or overlaps`, is.length === 0, is.slice(0, 5).join(' | '));
        await shot(`h5-year-${lang}-${i + 1}.png`);
      }
      const isO = await js(LAYOUT); check(`year ${lang}: filters and buttons fit`, isO.length === 0, isO.slice(0, 5).join(' | '));
    }
    await js(`window.__lang = 'es'; applyStatic(); document.querySelector('#yrClose').click(); document.querySelector('#sgYear').click()`); await wait(1800);
    await goto('yr-coll');
    const coll = await js(`(() => { const yr = +document.querySelector('#yrModal [data-yr].primary')?.dataset.yr || new Date().getFullYear(); const recs = yearRecs(S.signals.view).filter((r) => new Date(r.time).getFullYear() === yr); return { tiles: document.querySelectorAll('#yrSlide .yr-faces li').length, unique: new Set(recs.map((r) => r.kind + ':' + r.id)).size, dupes: document.querySelectorAll('#yrSlide .dupes').length, anyDup: recs.length > new Set(recs.map((r) => r.kind + ':' + r.id)).size, more: /y \d+ más/.test(document.querySelector('#yrSlide').innerText) }; })()`);
    check('collection: every agent / W-Engine once, nothing left out', coll.tiles === coll.unique && !coll.more, JSON.stringify(coll));
    check('collection: repeats show ×N in a corner', !coll.anyDup || coll.dupes > 0);
    check('collection: pity shown by default', await js(`document.querySelectorAll('#yrSlide .yr-faces b.pity').length > 0`));
    await goto('yr-months');
    check('month chart: 12 bars, no stripe across it', await js(`document.querySelectorAll('#yrSlide .yr-bar').length === 12 && getComputedStyle(document.querySelector('#yrSlide .yr-slide'), '::before').content === 'none'`));
    check('month chart: the best month is named big', /Tu mes fue/i.test(await js(`document.querySelector('#yrSlide .yr-hero').innerText`)));
    const n0 = await js(`document.querySelectorAll('#yrModal .yr-dots button').length`);
    await js(`document.querySelector('#yrPity').click()`); await wait(1200);
    check('hide pity: fastest/slowest picture goes away', await js(`document.querySelectorAll('#yrModal .yr-dots button').length`) === n0 - 1);
    await goto('yr-coll');
    check('hide pity: no pity numbers in the collection', await js(`document.querySelectorAll('#yrSlide b.pity').length === 0`));
    check('hide pity is saved', (await js(`S.store.settings.signals.yrPity`)) === false);
    await js(`document.querySelector('[data-yr-type="agent"]').click()`); await wait(1200);
    await goto('yr-coll');
    check('agents only: no W-Engines in the collection', await js(`document.querySelectorAll('#yrSlide .yr-f.wengine').length === 0 && document.querySelectorAll('#yrSlide .yr-f.agent').length > 0`));
    await js(`document.querySelector('[data-yr-slide="months"]').click()`); await wait(1000);
    check('pictures: taking one out removes it', !(await goto('yr-months')));
    await js(`(() => { const c = document.querySelector('#yrCh'); c.value = 'WEAPON_UP'; c.dispatchEvent(new Event('change')); })()`); await wait(1200);
    check('channel filter: the footer says which channel', /amplificado/i.test(await js(`document.querySelector('#yrSlide .yr-foot').innerText`)));
    await shot('h5-year-filtered.png');
    // back to the defaults for the rest of the run
    await js(`sgSetPref({ yrPity: true, yrCh: 'all', yrType: 'all', yrHide: [] })`); await wait(300);
    await js(`document.querySelector('#yrClose').click()`); await wait(300);
    check('year summary closes', await js(`document.querySelector('#yrModal').hidden`));
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  app.exit(fails ? 1 : 0);
};
