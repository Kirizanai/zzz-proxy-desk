// Redemption codes on the PC: Settings section, sign-in prompt, pasted codes, automatic redeeming from the
// community list, verification pause. The official page and the list are simulated.
// run: ZZZ_DEVSCRIPT=$PWD/test/devshots-v9.cjs ZZZ_SHOTDIR=/tmp/shots9 electron app
const fs = require('fs'), path = require('path');
const hoyo = require('../app/src/hoyolab.js');
const CODES = require('../app/src/codes.js');
module.exports = async ({ app, win, store, checkAlerts }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (c) => win.webContents.executeJavaScript(c);
  const shot = async (n) => { await js(`document.querySelector('#codesSec')?.scrollIntoView()`); await wait(300); fs.writeFileSync(path.join(out, n), (await win.webContents.capturePage()).toPNG()); };
  const text = () => js(`document.querySelector('#codesSec')?.innerText || ''`);
  let fails = 0;
  const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
  // simulated HoYoverse
  let signedIn = false;
  const answers = { JRNY2SKY: 0, ZZZANGELS: -2017, OLDCODE1: -2001, RISKY123: 10035 };
  const sent = [];
  hoyo.status = async () => ({ connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60 });
  hoyo.redeemSignedIn = async () => signedIn;
  hoyo.redeemCode = async (st, code, dev) => { sent.push({ code, uid: st.uid, region: st.region, dev }); return signedIn ? { retcode: answers[code] ?? -2003, message: answers[code] === undefined ? 'Código no válido' : '' } : { retcode: -1071, message: 'Inicia sesión' }; };
  hoyo.openRedeemPage = async (_w, onSignedIn) => { signedIn = true; onSignedIn?.(); return true; };
  let listCalls = 0;
  CODES.fetchList = async () => { listCalls++; return [{ code: 'JRNY2SKY', rewards: 'Polychrome x300' }, { code: 'ZZZANGELS', rewards: '' }]; };
  try {
    store.hoyolab = { connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60 };
    store.codes = { tried: {}, log: [] };
    await wait(1500);
    await js(`S.view = 'settings'; render();`); await wait(1000);
    check('section shown', /Códigos de canje|Redemption codes/.test(await text()));
    check('asks to sign in on the redemption page', /Iniciar sesión en la página de canje|Sign in on the redemption page/.test(await text()));
    await shot('c1-login.png');

    // Pasted codes before signing in: stops at the first, asks for sign-in.
    await js(`document.querySelector('#codesText').value = 'oldcode1 jrny2sky'; document.querySelector('#codesText').dispatchEvent(new Event('input')); document.querySelector('#codesGo').click()`);
    await wait(2500);
    check('not signed in: one try, then stops', sent.length === 1 && sent[0].code === 'OLDCODE1', JSON.stringify(sent.map((x) => x.code)));
    check('try is shown as sign-in needed', /Falta iniciar sesión|Sign-in needed/.test(await text()));

    // Sign in, then the pasted codes go through, one by one.
    await js(`document.querySelector('#codesLogin').click()`); await wait(1500);
    check('sign-in prompt gone', !/Iniciar sesión en la página de canje/.test(await text()));
    sent.length = 0;
    await js(`document.querySelector('#codesText').value = 'oldcode1, jrny2sky'; document.querySelector('#codesGo').click()`);
    for (let i = 0; i < 30 && !(await js(`!!document.querySelector('#codesGo') && !document.querySelector('#codesGo').disabled`)); i++) await wait(500);
    await wait(1500);
    check('both codes sent with the game account', sent.length === 2 && sent.every((x) => x.uid === '1000000001' && x.region === 'prod_gf_us' && x.dev), JSON.stringify(sent));
    const t1 = await text();
    check('results shown', /JRNY2SKY[\s\S]*Canjeado|JRNY2SKY[\s\S]*Redeemed/.test(t1) && /OLDCODE1[\s\S]*(Vencido|Expired)/.test(t1));
    await shot('c2-manual.png');

    // Automatic: turn it on, it redeems what the list has and was not tried.
    sent.length = 0;
    await js(`document.querySelector('#codesAuto').click()`); await wait(1500);
    for (let i = 0; i < 30 && store.codes.lastCheck == null; i++) await wait(500);
    await wait(8000);
    check('auto saved', store.settings.codes.auto === true);
    check('auto: only the untried code', sent.map((x) => x.code).join() === 'ZZZANGELS', JSON.stringify(sent.map((x) => x.code)));
    check('auto: "already redeemed" shown', /ZZZANGELS[\s\S]*(Ya lo tenías|Already redeemed)/.test(await text()));
    // Nothing new on the next run.
    sent.length = 0;
    await js(`document.querySelector('#codesCheck').click()`); await wait(2500);
    check('next run: nothing to send', sent.length === 0 && listCalls >= 2);
    // A verification pauses the automatic mode for a day.
    CODES.fetchList = async () => [{ code: 'RISKY123', rewards: '' }];
    await js(`document.querySelector('#codesCheck').click()`); await wait(3000);
    check('verification pauses auto', store.codes.pausedUntil > Date.now() + 23 * 3600_000 && /Pausado|Paused/.test(await text()), await text());
    store.codes.lastCheck = 0;
    sent.length = 0;
    await checkAlerts(); await wait(1500);
    check('paused: the timer does not redeem', sent.length === 0);
    check('verify kept for a later retry', store.codes.tried.RISKY123?.result === 'verify');
    await shot('c3-auto.png');
  } catch (e) { console.error('ERR', e); fails++; }
  console.log(fails ? `${fails} failed` : 'all passed');
  app.exit(fails ? 1 : 0);
};
