const fs = require('fs'), path = require('path');
module.exports = async ({ app, win, queueOcr, nativeImage }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (name) => { const img = await win.webContents.capturePage(); fs.writeFileSync(path.join(out, name), img.toPNG()); };
  const js = (code) => win.webContents.executeJavaScript(code);
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  try {
    await wait(1800); await shot('1-build.png');
    await js(`document.querySelector('.main').scrollTo(0, 600)`); await wait(300); await shot('1b-build-scrolled.png');
    await js(`(S.selected = blList({ filtered: false })[1].id, S.view = 'build', renderRoster(), render())`); await wait(500); await shot('1c-build-ellen.png');
    await js(`(S.selected = blList({ filtered: false })[0].id, S.view = 'build', renderRoster(), render())`); await wait(300);
    await js(`document.querySelector('#shareBtn').click()`); await wait(2500); await shot('2-share.png');
    const dataUrl = await js(`new Promise(r => setTimeout(() => r(window.__s || null), 10))`);
    await js(`document.querySelector('#shareClose').click()`);
    await js(`document.querySelector('#toCapture').click()`); await wait(600); await shot('3-capture-empty.png');
    const dir = path.join(__dirname, 'shots');
    await js(`document.querySelector('#capReset').click()`); await wait(300);
    for (let i = 1; i <= 6; i++) await queueOcr(nativeImage.createFromPath(path.join(dir, 'miyabi', `miyabi_${i}.png`)), `miyabi_${i}.png`);
    await wait(1200); await shot('4-capture-filled.png');
    await js(`document.querySelector('.main').scrollTo(0, 2000)`); await wait(300); await shot('5-capture-bottom.png');
    await js(`document.querySelector('#capSave')?.click()`); await wait(900); await shot('6-after-save.png');
    console.log('state', await js(`JSON.stringify({agent: document.querySelector('#capAgent')?.value, log: document.querySelector('#capLog')?.textContent, score: document.querySelector('#capScore')?.innerText})`));
  } catch (e) { console.error('devshots error', e); }
  app.quit();
};
