// PC 1.18.1: agent art framed on the head. Shows every agent's Builds card (sizes S and L) and a row of round
// faces, checks that every picture got a frame, and prints each frame so it can be compared with the
// reference values (test/art-frames.json, measured the same way). Pass ZZZ_SHOTDIR to save the screens.
// run: ZZZ_DEVSCRIPT=$PWD/test/devshots-v15.cjs ZZZ_SHOTDIR=/tmp/shots15 electron app   (screen 1920x3000)
const fs = require('fs'), path = require('path');
module.exports = async ({ app, win }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (c) => win.webContents.executeJavaScript(c);
  let fails = 0;
  const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
  try {
    win.setContentSize(1900, 2900); await wait(1500);
    const n = await js(`(() => {
      const list = [...S.agentsById.values()].filter((a) => a.icon).sort((a, b) => a.name.localeCompare(b.name));
      const card = (a) => '<button type="button" class="hb-card bl-card" style="--el:#5a6"><img class="hb-art" src="' + img(a.icon) + '" alt=""><span class="hb-name">' + h(a.name) + '</span></button>';
      // Its own layer over the page, so a refresh of the app's views cannot replace it.
      const box = document.createElement('div'); box.id = 'artTest';
      box.style.cssText = 'position:fixed;inset:0;z-index:999;overflow:auto;padding:16px;background:#111';
      box.innerHTML = '<div class="bl-grid size-s">' + list.map(card).join('') + '</div>'
        + '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:16px 0">' + list.map((a) => '<span class="plan-agent"><img style="width:64px;height:64px" src="' + img(a.icon) + '" alt=""></span>').join('') + '</div>';
      document.body.appendChild(box);
      return list.length;
    })()`);
    check('cards for every agent with art', n >= 64, `n=${n}`);
    for (let i = 0; i < 40 && await js(`document.querySelectorAll('#artTest img.art-wait').length`); i++) await wait(250);
    const st = await js(`(() => { const all = [...document.querySelectorAll('#artTest img')]; return { cards: all.filter((e) => e.classList.contains('art-card')).length, faces: all.filter((e) => e.classList.contains('art-face')).length, waiting: all.filter((e) => e.classList.contains('art-wait')).length }; })()`);
    check('every card framed on the head', st.cards === n, JSON.stringify(st));
    check('every face framed', st.faces === n);
    check('nothing left hidden', st.waiting === 0);
    const frames = await js(`Object.fromEntries([...artFrames].filter(([, v]) => v && !(v instanceof Promise)).map(([k, v]) => [decodeURIComponent(k.match(ART_RE)[1]), v]))`);
    const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'art-frames.json'), 'utf8'));
    const off = Object.entries(ref).filter(([k, r]) => { const f = frames[k]; return !f || Math.abs(f.x - r.x) > 0.04 || Math.abs(f.t - r.t) > 0.025 || Math.abs(f.b - r.b) > 0.02; });
    check('frames match the reference measurement', off.length === 0, off.map(([k]) => `${k} js=${JSON.stringify(frames[k])} ref=${JSON.stringify(ref[k])}`).join(' | '));
    // Before 1.18.1 every picture was 118% of the card width, top at -4%.
    const remielle = await js(`(() => { const e = [...document.querySelectorAll('#artTest .hb-art')].find((x) => /Remielle/.test(x.src)); const c = e.parentElement.getBoundingClientRect(), r = e.getBoundingClientRect(); return { old: c.width * 1.18 * e.naturalHeight / e.naturalWidth, now: r.height }; })()`);
    check('Remielle (small figure, wide wings) is enlarged', remielle.now > remielle.old * 1.3, JSON.stringify(remielle));
    const inCard = await js(`[...document.querySelectorAll('#artTest .hb-art')].filter((e) => { const c = e.parentElement.getBoundingClientRect(), r = e.getBoundingClientRect(); const ix = Math.min(r.right, c.right) - Math.max(r.left, c.left), iy = Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top); return ix < c.width * 0.6 || iy < c.height * 0.9; }).map((e) => e.src.split('/').pop())`);
    check('every picture covers its card', inCard.length === 0, inCard.join(', '));
    await wait(4000);
    if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'f1-cards-s.png'), (await win.webContents.capturePage()).toPNG()); }
    const hL = await js(`(() => { const g = document.querySelector('#artTest .bl-grid'); g.classList.replace('size-s', 'size-l'); return g.querySelector('.bl-card').getBoundingClientRect().height; })()`);
    check('large cards', hL >= 390, `height=${hL}`);
    await wait(2500);
    if (out) fs.writeFileSync(path.join(out, 'f2-cards-l.png'), (await win.webContents.capturePage()).toPNG());
    const hov = await js(`(() => { const e = document.querySelector('#artTest .hb-art'); return getComputedStyle(e).transformOrigin; })()`);
    check('hover zoom grows from the head', /px/.test(hov), hov);
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  app.exit(fails ? 1 : 0);
};
