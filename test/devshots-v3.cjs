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
    await shot('w1-build.png');
    await js(`document.querySelector('.main').scrollTo(0, 560)`); await wait(300); await shot('w2-build-lower.png');
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1601').click()`); await wait(500);
    await js(`document.querySelector('.guide').scrollIntoView()`); await wait(300); await shot('w3-guide.png');
    console.log('bangboo srcs', await js(`JSON.stringify([...document.querySelectorAll('.bb img')].map(i => i.getAttribute('src').slice(0, 60)))`));
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1091').click()`); await wait(400);
    await js(`document.querySelector('[data-compare][data-slot="Drive4"]').click()`); await wait(600);
    await js(`document.querySelector('[data-manual-cand="0"]').click()`); await wait(500);
    await js(`document.querySelector('.cand [data-setpick]').click()`); await wait(400);
    await shot('w4-setpicker.png');
    await js(`(() => { const s = document.querySelector('#setSearch'); s.value = 'metal'; s.dispatchEvent(new Event('input')); })()`); await wait(300);
    await shot('w5-setpicker-search.png');
    await js(`document.querySelector('.set-opt[data-name="Fanged Metal"]').click()`); await wait(500);
    await shot('w6-compare.png');
    await js(`document.querySelector('[data-nav="farm"]').click()`); await wait(1000); await shot('w7-farm.png');
    await js(`document.querySelector('[data-nav="capture"]').click()`); await wait(400);
    for (let i = 1; i <= 3; i++) await queueOcr(nativeImage.createFromPath(path.join(__dirname, 'shots/miyabi', `miyabi_${i}.png`)), `m${i}`);
    await wait(800); await shot('w8-capture.png');
    await js(`document.querySelectorAll('.agent-row')[0].click()`); await wait(300);
    await js(`document.querySelector('#shareBtn').click()`); await wait(2500); await shot('w9-share.png');
  } catch (e) { console.error('devshots error', e); }
  app.quit();
};
