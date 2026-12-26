// PC 1.18: HoYoLAB safety. HoYoLAB is mocked (no network, no real account).
// Phases (ZZZ_T14):
//   fresh   - new install: check-in off, "sign out on quit" off; the notice before signing in (cancel, continue,
//             check-in choice); the Settings card; then quits with "sign out on quit" on: the session must go.
//   plant   - same profile: leaves a cookie and a connected store, then ends without the normal quit (as if
//             Windows shut down before the app finished).
//   restart - same profile: the start deletes that session.
//   legacy  - a store from 1.17 or earlier without settings.checkin keeps the automatic check-in on.
//   kept    - a store that had turned it off keeps it off.
// run: test/run-v14.sh (it prepares each profile and checks store.json after the quit)
const fs = require('fs'), path = require('path');
const hoyo = require('../app/src/hoyolab.js');
module.exports = async ({ app, win, store, saveStore }) => {
  const phase = process.env.ZZZ_T14 || 'fresh';
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (c) => win.webContents.executeJavaScript(c);
  const shot = async (n) => { if (!out) return; await wait(250); fs.writeFileSync(path.join(out, n), (await win.webContents.capturePage()).toPNG()); };
  let fails = 0;
  const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} [${phase}] ${name}${detail ? `  ${detail}` : ''}`); };
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', String(msg).slice(0, 200)); });
  const fake = { connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60 };
  let logins = 0;
  hoyo.openLogin = async (_parent, onConnected) => { logins++; onConnected?.(fake); return fake; };
  hoyo.status = async () => fake;
  hoyo.fetchAll = async () => ({ owned: [], details: [] });
  hoyo.icons = async () => null;
  hoyo.notes = async () => { throw new Error('offline (test)'); };
  hoyo.checkinInfo = async () => ({ info: { is_sign: true, total_sign_day: 1, today: '2026-12-15' }, home: { month: 12, awards: [] } });
  hoyo.gachaIndex = async () => { throw new Error('offline (test)'); };
  try {
    win.setContentSize(1400, 950);
    await wait(1500);
    if (phase === 'fresh') {
      check('new install: automatic check-in off', store.settings.checkin.auto === false, JSON.stringify(store.settings.checkin));
      check('new install: "sign out on quit" off', store.settings.signOutOnQuit === false);
      check('the code comment no longer says read-only', !/Read-only endpoints only/.test(fs.readFileSync(require.resolve('../app/src/hoyolab.js'), 'utf8')));

      await js(`S.store.hoyolab = { connected: false }; renderHoyo()`);
      await js(`document.querySelector('#hoyoLogin').click()`); await wait(400);
      check('Conectar shows the notice first', await js(`!document.querySelector('#hoyoNotice').hidden`));
      check('notice: six points, in Spanish', await js(`document.querySelectorAll('#hoyoNotice .hn-list li').length === 6 && /Antes de conectar HoYoLAB/.test(document.querySelector('#hnTitle').textContent)`));
      check('notice: unofficial, official download address, password', await js(`(() => { const x = document.querySelector('#hoyoNotice').textContent; return /sin relación con HoYoverse/.test(x) && /github\\.com\\/Kirizanai\\/zzz-proxy-desk/.test(x) && /no lee ni guarda tu contraseña/.test(x); })()`));
      check('notice: check-in box unticked for a new install', await js(`document.querySelector('#hnCheckin').checked === false`));
      check('notice: the sign-in window is not open yet', logins === 0);
      await shot('h1-notice.png');
      await js(`document.querySelector('#hnCancel').click()`); await wait(300);
      check('Cancelar closes it without signing in', logins === 0 && await js(`document.querySelector('#hoyoNotice').hidden`));
      await js(`document.querySelector('#hoyoLogin').click()`); await wait(300);
      await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await wait(300);
      check('Escape closes it without signing in', logins === 0 && await js(`document.querySelector('#hoyoNotice').hidden`));

      await js(`document.querySelector('#hoyoLogin').click()`); await wait(300);
      await js(`document.querySelector('#hnCheckin').click(); document.querySelector('#hnGo').click()`);
      for (let i = 0; i < 20 && !store.hoyolab.connected; i++) await wait(250);
      await wait(800);
      check('Continuar opens the sign-in once', logins === 1, `logins=${logins}`);
      check('connected', store.hoyolab.connected === true);
      check('the ticked box turned the automatic check-in on', store.settings.checkin.auto === true);
      check('the page knows it too', await js(`S.store.settings.checkin.auto === true`));

      await js(`S.view = 'settings'; render()`); await wait(500);
      check('Settings: session card in the HoYoLAB group', await js(`!!document.querySelector('.g-hoyo #setSesQuit') && /Cerrar la sesión al salir de la app/.test(document.querySelector('.g-hoyo').textContent)`));
      check('Settings: check-in box shows the real value', await js(`document.querySelector('#setCiAuto').checked === true`));
      await js(`document.querySelector('#setCiAuto').click()`); await wait(400);
      check('Settings: unticking turns it off', store.settings.checkin.auto === false);
      await js(`document.querySelector('#setSesQuit').click()`); await wait(400);
      check('Settings: "sign out on quit" saved', store.settings.signOutOnQuit === true);
      await js(`document.querySelector('#setSesQuit').click()`); await wait(400);
      check('Settings: and off again', store.settings.signOutOnQuit === false);
      await js(`document.querySelector('#setSesQuit').click()`); await wait(400);
      await shot('h2-settings.png');
      await js(`window.__lang = 'en'; S.store.hoyolab = { connected: false }; renderHoyo(); document.querySelector('#hoyoLogin').click()`); await wait(300);
      check('English notice', await js(`/Before you connect HoYoLAB/.test(document.querySelector('#hnTitle').textContent) && /Use it at your own risk/.test(document.querySelector('#hoyoNotice').textContent)`));
      await js(`document.querySelector('#hnCancel').click(); window.__lang = 'es'`);

      // Quit with the setting on: the runner checks store.json and the marker afterwards. Let the sync that
      // follows the sign-in finish first (it saves the store too).
      for (let i = 0; i < 40 && await js('!!S.hoyoBusy'); i++) await wait(250);
      await wait(1500);
      const realLogout = hoyo.logout;
      hoyo.logout = async () => { fs.writeFileSync(path.join(app.getPath('userData'), 'logout-called'), String(Date.now())); return realLogout(); };
      check('ready to quit: connected with the setting on', store.hoyolab.connected && store.settings.signOutOnQuit);
      console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
      if (fails) app.exit(1); else app.quit();
      return;
    }
    if (phase === 'plant') {
      // Simulates a session left on disk by a quit that never finished: a cookie and a connected store, then
      // the process ends without the normal quit (app.exit skips it).
      const { session } = require('electron');
      check('this start began signed out too', store.hoyolab.connected === false);
      await session.fromPartition('persist:hoyolab').cookies.set({ url: 'https://www.hoyolab.com', name: 'test_cookie', value: 'x', expirationDate: Date.now() / 1000 + 3600 });
      await session.fromPartition('persist:hoyolab').cookies.flushStore();
      store.hoyolab = { ...fake, connected: true }; saveStore();
      check('planted', (await session.fromPartition('persist:hoyolab').cookies.get({})).length === 1);
    }
    if (phase === 'restart') {
      check('start signed out (the last quit did not finish)', store.hoyolab.connected === false, JSON.stringify(store.hoyolab));
      const { session } = require('electron');
      check('no HoYoLAB cookies left on this PC', (await session.fromPartition('persist:hoyolab').cookies.get({})).length === 0);
      check('settings kept', store.settings.signOutOnQuit === true);
      await js(`renderHoyo()`); await wait(300);
      check('the box offers to connect again', await js(`!!document.querySelector('#hoyoLogin')`));
    }
    if (phase === 'legacy') {
      check('store from 1.17 without the key: automatic check-in stays on', store.settings.checkin.auto === true, JSON.stringify(store.settings.checkin));
      check('and its other settings are kept', store.settings.lang === 'es' && store.settings.battery.at === 180);
      check('"sign out on quit" off', store.settings.signOutOnQuit === false);
      check('still connected (nothing signs out without the setting)', store.hoyolab.connected === true);
      await js(`S.store.hoyolab = { connected: false }; renderHoyo(); document.querySelector('#hoyoLogin').click()`); await wait(300);
      check('notice: box ticked for someone who had it on', await js(`document.querySelector('#hnCheckin').checked === true`));
      await js(`document.querySelector('#hnCancel').click()`);
    }
    if (phase === 'kept') {
      check('store that had turned it off keeps it off', store.settings.checkin.auto === false && store.settings.checkin.notify === false, JSON.stringify(store.settings.checkin));
    }
  } catch (e) { fails++; console.log('ERR', e.stack || e); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  app.exit(fails ? 1 : 0);
};
