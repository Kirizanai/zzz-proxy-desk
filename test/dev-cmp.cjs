const fs = require('fs'), path = require('path');
module.exports = async ({ app, win, queueOcr, nativeImage }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code);
  await wait(1500);
  await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1091').click()`); await wait(300);
  await js(`document.querySelector('[data-compare][data-slot="Drive4"]').click()`); await wait(500);
  console.log('slot before', await js(`S.cmp.slot`));
  await queueOcr(nativeImage.createFromPath(path.join(__dirname, 'shots/miyabi/miyabi_1.png')), 'miyabi_1.png'); await wait(1500);
  console.log('slot after', await js(`S.cmp.slot`), '| select', await js(`document.querySelector('#cmpSlot').value`), '| A:', await js(`document.querySelector('.cmp-a .setname .es')?.textContent`));
  console.log('toast', await js(`[...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ')`));
  console.log('verdict', await js(`document.querySelector('.verdict')?.textContent`));
  const img = await win.webContents.capturePage(); fs.writeFileSync(path.join(process.env.ZZZ_SHOTDIR, 'cmp-autoslot.png'), img.toPNG());
  app.quit();
};
