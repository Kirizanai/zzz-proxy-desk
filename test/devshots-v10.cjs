// "Juego" column of the stats view: agents not maxed in the game show the game's numbers with a note
// instead of ✓/✗; the menu view counts Sunbringer's CRIT DMG → CRIT Rate and Sunna's core-skill ATK%.
// Needs a store.json with HoYoLAB panels (ZZZ_USERDATA). Nothing is sent anywhere: HoYoLAB is stubbed.
// run: ZZZ_USERDATA=/tmp/ud10 ZZZ_DEVSCRIPT=$PWD/test/devshots-v10.cjs ZZZ_SHOTDIR=/tmp/shots10 electron app
const fs = require('fs'), path = require('path');
const hoyo = require('../app/src/hoyolab.js');
module.exports = async ({ app, win, store }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (c) => win.webContents.executeJavaScript(c);
  let fails = 0;
  const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
  hoyo.status = async () => ({ connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60 });
  hoyo.fetchAll = async () => { throw new Error('no network in this test'); };
  const open = async (id) => {
    await js(`S.view = 'builds'; render();`); await wait(400);
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '${id}').click()`); await wait(700);
    await js(`document.querySelector('#statView')?.scrollIntoView({block:'center'})`); await wait(300);
    return js(`(() => { const v = document.querySelector('#statView'); return { text: v.innerText.replace(/\\s+/g,' '), marks: v.querySelectorAll('td.met, td.miss').length, miss: v.querySelectorAll('td.miss').length }; })()`);
  };
  const shot = async (n) => fs.writeFileSync(path.join(out, n), (await win.webContents.capturePage()).toPNG());
  try {
    await wait(2500);
    await js(`S.store.settings = { ...S.store.settings, statsView: { ...(S.store.settings?.statsView || {}), battle: false } };`);
    const sb = await open('1601'); await shot('j1-sunbringer.png');
    check('Sunbringer: menu CRIT Rate 129.6%', /129[.,]6/.test(sb.text), sb.text.slice(0, 160));
    check('Sunbringer: every stat matches', sb.marks > 0 && sb.miss === 0, `${sb.marks} marked, ${sb.miss} differ`);
    const su = await open('1491'); await shot('j2-sunna.png');
    check('Sunna: menu ATK 3549', /3[.,]?549/.test(su.text));
    check('Sunna: every stat matches', su.marks > 0 && su.miss === 0, `${su.marks} marked, ${su.miss} differ`);
    const lu = await open('1151'); await shot('j3-lucy.png');
    check('Lucy (core 2): no ✓/✗ marks', lu.marks === 0, `${lu.marks} marked`);
    check('Lucy: note explains the agent is below max', /no está al máximo|not maxed/.test(lu.text) && /central 2 de 7|core skill 2 of 7/.test(lu.text));
    const ro = await open('1661'); await shot('j4-robin.png');
    check('Robin (core 5): note, no marks', ro.marks === 0 && /central 5 de 7|core skill 5 of 7/.test(ro.text));
    // combat view: the game column is not shown at all
    await js(`document.querySelector('#battleToggle').click()`); await wait(600);
    const bt = await js(`document.querySelector('#statView').innerText`);
    check('combat view hides the note', !/no está al máximo|not maxed/.test(bt));
    await js(`document.querySelector('#battleToggle').click()`); await wait(300);
  } catch (e) { fails++; console.log('FAIL exception', e.stack); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  setTimeout(() => app.exit(fails ? 1 : 0), 300);
};
