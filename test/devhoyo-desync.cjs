// PC 1.18.2: HoYoLAB state stays consistent after the session was seen as closed (HoYoLAB calls are mocked).
// Before the fix, a read that ran while disconnected left its "busy" slot stuck: battery/dailies, Señales,
// check-in and codes then never read again until the app restarted, and the sidebar kept an old battery.
// run: test/run-desync.sh
const hoyo = require('../app/src/hoyolab.js');
const rawNotes = require('./fixtures-notes.cjs');
module.exports = async ({ app, win, store, fetchNotes, fetchSignals, runCheckin, runCodes, autoSyncHoyolab }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code);
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  let fails = 0;
  const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); if (!ok) fails++; };
  let session = 'ok';
  const me = { connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60 };
  hoyo.status = async () => (session === 'ok' ? { ...me } : { connected: false, reason: null });
  hoyo.openLogin = async (_parent, onConnected) => { const st = await hoyo.status(); if (st.connected) onConnected?.(st); return st; };
  hoyo.fetchAll = async () => ({ owned: 0, details: [] });
  hoyo.icons = async () => ({});
  hoyo.flush = async () => {};
  let notesCalls = 0, checkinCalls = 0;
  hoyo.notes = async () => { notesCalls++; return JSON.parse(JSON.stringify(rawNotes)); };
  const offline = async () => { throw Object.assign(new Error('mock offline'), { retcode: -1 }); };
  hoyo.checkinInfo = async () => { checkinCalls++; return offline(); };
  for (const k of ['gachaIndex', 'gachaCurrent', 'gachaHistory']) hoyo[k] = offline;
  const ui = () => js(`(() => { S.view = 'dailies'; renderRoster(); render();
    return { sidebar: !!S.store.hoyolab?.connected, battMini: !!document.querySelector('#battMini'),
      connectMsg: !!document.querySelector('.dl-msg'), battery: !!document.querySelector('.dl-batt') }; })()`);
  try {
    await wait(5500);
    await fetchNotes({ reason: 'test' }); await wait(300);
    let s = await ui();
    check(s.sidebar && s.battery && !s.connectMsg, 'baseline: connected, dailies show the battery');

    // 1. An automatic sync finds the session closed, then the 15-minute notes read runs while disconnected.
    session = 'closed';
    if (autoSyncHoyolab) await autoSyncHoyolab().catch(() => {});
    else store.hoyolab = { ...store.hoyolab, connected: false }; // old build: same effect, no notice to the window
    await fetchNotes({ reason: 'poll' }); await wait(300);
    s = await ui();
    check(!store.hoyolab.connected, 'the closed session is recorded');
    check(!s.sidebar && !s.battMini && s.connectMsg, 'sidebar and dailies agree: both ask to connect, no old battery');

    // 2. The person signs in again (notice -> Conectar), which syncs and must read the notes again.
    session = 'ok';
    const before = notesCalls;
    await js(`document.querySelector('#hoyoLogin')?.click()`); await wait(400);
    await js(`document.querySelector('#hnGo')?.click()`); await wait(3000);
    s = await ui();
    check(store.hoyolab.connected && s.sidebar, 'signed in again');
    check(notesCalls > before, `the notes were read again after signing in (${notesCalls - before} reads)`);
    check(s.battery && !s.connectMsg, 'dailies show the battery again');

    // 3. Each busy slot is freed after a call that ran while disconnected.
    store.hoyolab = { ...store.hoyolab, connected: false };
    const slot = async (name, fn) => { const p1 = fn(); await p1; const p2 = fn(); await p2; check(p1 !== p2, `${name}: a later call runs again`); };
    await slot('notes', () => fetchNotes({ reason: 'test' }));
    await slot('signals', () => fetchSignals({ reason: 'test' }));
    await slot('check-in', () => runCheckin({ claim: false }));
    if (runCodes) await slot('codes', () => runCodes({ codes: ['TESTCODE'] }));
    store.hoyolab = { ...store.hoyolab, connected: true };
    const ci = checkinCalls; await runCheckin({ claim: false });
    check(checkinCalls === ci + 1, 'check-in reads HoYoLAB once connected again');
    const nc = notesCalls; await fetchNotes({ reason: 'test' });
    check(notesCalls === nc + 1, 'notes read HoYoLAB once connected again');
  } catch (e) { console.error('ERR', e); fails++; }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  app.exit(fails ? 1 : 0);
};
