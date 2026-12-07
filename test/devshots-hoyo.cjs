const fs = require('fs'), path = require('path');
module.exports = async ({ app, win, ipcMain }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (name) => { const img = await win.webContents.capturePage(); fs.writeFileSync(path.join(out, name), img.toPNG()); };
  const js = (code) => win.webContents.executeJavaScript(code);
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  ipcMain.removeHandler('hoyo:calc');
  ipcMain.handle('hoyo:calc', async () => require('../app/src/hoyolab-parse.js').parseCalc({ avatar_consume: [], weapon_consume: [], skill_consume: [{ id: 10, cnt: 1325000, name: 'Denique' }, { id: 1, cnt: 25, name: 'Chip etéreo básico' }, { id: 2, cnt: 75, name: 'Chip etéreo avanzado' }, { id: 3, cnt: 76, name: 'Chip etéreo especializado' }, { id: 4, cnt: 1, name: 'Descriptor «Jaula de hámster»' }, { id: 5, cnt: 9, name: 'Hoja del Juicio Final' }], coin_id: 10, user_owns_materials: { 10: 35435583, 1: 9, 4: 30, 5: 1 } }));
  try {
    await wait(1800);
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1601')?.click()`); await wait(600);
    await shot('h1-build.png');
    await js(`document.querySelector('.guide').scrollIntoView()`); await wait(300);
    await js(`document.querySelector('#calcBtn').click()`); await wait(600);
    await shot('h2-guide.png');
  } catch (e) { console.error('devshots error', e); }
  app.quit();
};
