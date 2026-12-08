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
    check('four best builds, each with a medal', top.length === 4 && top.every(([n, m]) => n && m), JSON.stringify(top));
    await shot('h1-home.png');
    await js(`document.querySelector('.hb-card').click()`); await wait(600);
    check('a build card opens that build', await js(`S.view === 'build' && S.selected === document.querySelector('.agent-row[aria-current=true]')?.dataset.agent`));
    check('logo is the Inicio button', await js(`document.querySelector('.brand-home').getAttribute('aria-label')`) === 'ZZZ - Proxy Desk: Inicio');
    await js(`document.querySelector('.brand-home').click()`); await wait(500);
    check('logo goes back to Inicio', await js(`S.view`) === 'home');

    // medals
    const roster = await js(`[...document.querySelectorAll('.agent-row .medal')].map((m) => m.className)`);
    check('roster grades are medals', roster.length > 5 && roster.every((c) => /md-(x|sp|s|ap|a|b|c|d|e|f)\b/.test(c)), roster.slice(0, 3).join(' | '));
    await js(`S.view = 'build'; render()`); await wait(600);
    check('score plate carries a large medal', await js(`!!document.querySelector('.stamp .tier-medal .medal.xl')`));
    check('medal has an accessible name', /^Rango /.test(await js(`document.querySelector('.stamp .medal').getAttribute('aria-label')`)));

    // build card
    await js(`openShare(S.selected)`); await wait(1500);
    check('build card: v2 with art, name and medal', await js(`(() => { const c = document.querySelector('#shareCard'); return c.classList.contains('v2') && !!c.querySelector('.sc-art') && !!c.querySelector('.sc-id h3').textContent && !!c.querySelector('.stamp .medal'); })()`));
    check('build card: six discs with their medal', await js(`document.querySelectorAll('#shareCard .mini .disc .disc-medal .medal').length`) === 6);
    check('build card: nothing spills out of the card', await js(`(() => { const c = document.querySelector('#shareCard').getBoundingClientRect(); return [...document.querySelectorAll('#shareCard .mini .disc')].every((d) => d.getBoundingClientRect().bottom <= c.bottom - 20); })()`));
    await shot('h2-card.png');
    await js(`document.querySelector('#shareModal').hidden = true`);

    // new S animation
    const rec = (over) => ({ ch: 'CHARACTER_UP', id: '1601', kind: 'agent', name: 'Dama del Albor', rarity: 'S', pity: 56, sort: 9001, time: Date.now(), mark: 'won', ...over });
    send('signals:new', [rec(), rec({ ch: 'WEAPON_UP', id: '14166', kind: 'wengine', name: '', pity: 19, sort: 9002, mark: 'lost' })]);
    await wait(1600);
    check('animation shows the first S', await js(`(() => { const n = document.querySelector('.nsx'); return !!n && /Sunbringer/i.test(n.querySelector('.nsx-name').textContent) && n.querySelector('.nsx-stamp.won') && n.querySelector('.nsx-pity b').textContent === '56'; })()`));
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
    await js(`document.querySelector('#yrClose').click()`); await wait(300);
    check('year summary closes', await js(`document.querySelector('#yrModal').hidden`));
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  app.exit(fails ? 1 : 0);
};
