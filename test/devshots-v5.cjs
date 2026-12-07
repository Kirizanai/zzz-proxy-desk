// Stats view: in-game screen vs combat, per-bonus toggles, ES and EN.
const fs = require('fs'), path = require('path');
const hoyo = require('../app/src/hoyolab.js');
module.exports = async ({ app, win, store }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (name) => { const img = await win.webContents.capturePage(); fs.writeFileSync(path.join(out, name), img.toPNG()); };
  const js = (code) => win.webContents.executeJavaScript(code);
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  hoyo.notes = async () => { throw Object.assign(new Error('offline'), { retcode: -1 }); };
  hoyo.status = async () => ({ connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60 });
  const tableText = () => js(`[...document.querySelectorAll('#statView tr')].map(r => r.innerText.replace(/\\s+/g,' ')).join(' | ')`);
  try {
    await wait(1500);
    const open = async (id) => { await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '${id}').click()`); await wait(500); await js(`document.querySelector('#statView').scrollIntoView({block:'center'})`); await wait(300); };
    await open('1091');
    console.log('ES screen:', await tableText());
    await shot('s1-es-screen.png');
    await js(`document.querySelector('#battleToggle').click()`); await wait(500);
    await js(`document.querySelector('#statView').scrollIntoView({block:'center'})`); await wait(200);
    console.log('ES battle:', await tableText());
    console.log('chips:', await js(`[...document.querySelectorAll('.bonus')].map(b => b.innerText.replace(/\\s+/g,' ') + (b.querySelector('input').disabled ? ' [off]' : '')).join(' || ')`));
    await shot('s2-es-battle.png');
    await js(`document.querySelector('[data-bonus="fourPiece"]').click()`); await wait(900);
    console.log('ES battle w/o 4pc:', await tableText());
    await js(`document.querySelector('#statView').scrollIntoView({block:'center'})`); await wait(200);
    await shot('s3-es-no4pc.png');
    console.log('persisted', JSON.stringify(store.settings.statsView));
    await open('1601');
    console.log('Sunbringer battle w/o 4pc:', await tableText());
    await shot('s4-es-sunbringer.png');
    await js(`document.querySelector('#shareBtn').click()`); await wait(2200); await shot('s5-share.png');
    await js(`document.querySelector('#shareClose').click()`);
    // English
    await js(`document.querySelector('[data-nav="settings"]').click()`); await wait(300);
    await js(`document.querySelector('[data-lang="en"]').click()`); await wait(1200);
    await open('1091');
    await js(`document.querySelector('[data-bonus="fourPiece"]').click()`); await wait(400);
    console.log('EN battle:', await tableText());
    await shot('s6-en-battle.png');
    await js(`document.querySelector('#battleToggle').click()`); await wait(400);
    console.log('EN screen:', await tableText());
  } catch (e) { console.error('devshots error', e); }
  app.exit(0);
};
