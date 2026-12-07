// Feeds one real game screenshot (ZZZ_SHOT=path/to/screenshot.png) to the compare screen.
const path = require('path');
module.exports = async ({ app, win, queueOcr, nativeImage }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code);
  await wait(1500);
  await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1601').click()`); await wait(300);
  await js(`document.querySelector('[data-compare][data-slot="Drive1"]').click()`); await wait(500);
  await queueOcr(nativeImage.createFromPath(process.env.ZZZ_SHOT || path.join(__dirname, 'shots', 'es_1080_slot1.png')), 'atajo'); await wait(1200);
  console.log('slot', await js(`S.cmp.slot`), '| toast:', await js(`[...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ')`));
  console.log('B:', await js(`JSON.stringify(S.cmp.cands[0] && { set: S.cmp.cands[0].disc.set, main: S.cmp.cands[0].disc.mainStat.type, subs: S.cmp.cands[0].disc.subStats.map(s => s.type + '+' + (s.rolls - 1)) })`));
  console.log('verdict:', await js(`document.querySelector('.verdict')?.textContent`));
  app.quit();
};
