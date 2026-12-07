const fs = require('fs'), path = require('path');
module.exports = async ({ app, win, queueOcr, nativeImage }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (name) => { const img = await win.webContents.capturePage(); fs.writeFileSync(path.join(out, name), img.toPNG()); };
  const js = (code) => win.webContents.executeJavaScript(code);
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  try {
    await wait(1800);
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1091').click()`); await wait(500);
    await shot('v1-build-ranks.png');
    await js(`document.querySelector('.history').scrollIntoView()`); await wait(300);
    await js(`(() => { const r = document.querySelector('#histHit').getBoundingClientRect(); document.querySelector('#histHit').dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + r.width * 0.72, clientY: r.top + 20, bubbles: true })); })()`); await wait(200);
    await shot('v2-history.png');
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1601').click()`); await wait(500);
    await js(`document.querySelector('.guide').scrollIntoView()`); await wait(300); await shot('v3-guide-bangboo.png');
    // comparator from disc 4 of Miyabi
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1091').click()`); await wait(400);
    await js(`document.querySelector('[data-compare][data-slot="Drive4"]').click()`); await wait(600);
    await js(`document.querySelector('[data-manual-cand="0"]').click()`); await wait(500);
    // edit candidate B: change the 2nd substat to CRIT DMG +2
    await js(`(() => { const card = document.querySelector('.cand[data-cand="0"]'); const sub = card.querySelectorAll('[data-f=sub]')[1]; sub.value = 'PEN'; sub.dispatchEvent(new Event('change', { bubbles: true })); })()`); await wait(500);
    await js(`(() => { const card = document.querySelector('.cand[data-cand="0"]'); const r = card.querySelectorAll('[data-f=rolls]')[1]; r.value = '3'; r.dispatchEvent(new Event('change', { bubbles: true })); })()`); await wait(500);
    // candidate C from a screenshot
    await queueOcr(nativeImage.createFromPath(path.join(__dirname, 'shots/en_4k_slot4.png')), 'en_4k_slot4.png'); await wait(1500);
    await shot('v4-compare.png');
    await js(`document.querySelector('.main').scrollTo(0, 2000)`); await wait(300); await shot('v5-compare-result.png');
    console.log('verdict', await js(`document.querySelector('.verdict')?.textContent`));
    await js(`document.querySelector('[data-nav="farm"]').click()`); await wait(1200);
    await shot('v6-farm.png');
    await js(`document.querySelector('[data-nav="capture"]').click()`); await wait(500);
    await shot('v7-capture-hotkey.png');
    console.log('hotkey', await js(`document.querySelector('.hotkey')?.innerText`));
  } catch (e) { console.error('devshots error', e); }
  app.quit();
};
