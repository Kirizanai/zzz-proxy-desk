// Screenshots in Spanish and English + checks for dailies, alerts and close-to-tray. HoYoLAB calls are mocked.
const fs = require('fs'), path = require('path');
const hoyo = require('../app/src/hoyolab.js');
const rawNotes = require('./fixtures-notes.cjs');
module.exports = async ({ app, win, queueOcr, nativeImage, store, checkAlerts, fetchNotes }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (name) => { const img = await win.webContents.capturePage(); fs.writeFileSync(path.join(out, name), img.toPNG()); };
  const js = (code) => win.webContents.executeJavaScript(code);
  win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2) console.log('[renderer]', msg); });
  // mocks
  const fx = require('./fixtures-hoyolab.cjs');
  let langSeen = [];
  hoyo.status = async () => ({ connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60 });
  hoyo.fetchAll = async () => { langSeen.push(hoyo.toolUrl()); return { owned: 1, details: fx.data.list }; };
  hoyo.icons = async () => ({});
  hoyo.flush = async () => {};
  let notesCalls = 0;
  hoyo.notes = async () => { notesCalls++; return JSON.parse(JSON.stringify(rawNotes)); };
  try {
    await wait(1200);
    await fetchNotes({ reason: 'test' });
    await wait(400);
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1091').click()`); await wait(500);
    await shot('es-1-build.png');
    await js(`document.querySelector('[data-nav="dailies"]').click()`); await wait(500); await shot('es-2-dailies.png');
    await js(`document.querySelector('[data-nav="settings"]').click()`); await wait(400); await shot('es-3-settings.png');
    // switch to English
    await js(`document.querySelector('[data-lang="en"]').click()`); await wait(1800);
    console.log('lang after click', store.settings.lang, 'resync urls', langSeen);
    await shot('en-1-settings.png');
    await js(`document.querySelector('[data-nav="dailies"]').click()`); await wait(400); await shot('en-2-dailies.png');
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1091').click()`); await wait(500); await shot('en-3-build.png');
    await js(`document.querySelector('.main').scrollTo(0, 560)`); await wait(300); await shot('en-4-build-lower.png');
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1601').click()`); await wait(500);
    await js(`document.querySelector('.guide').scrollIntoView()`); await wait(300); await shot('en-5-guide.png');
    console.log('skill names', await js(`JSON.stringify([...document.querySelectorAll('.guide .gcard')].find(c => /Skills/.test(c.textContent))?.innerText.split('\\n').slice(0,4))`));
    await js(`[...document.querySelectorAll('.agent-row')].find(r => r.dataset.agent === '1091').click()`); await wait(400);
    await js(`document.querySelector('[data-compare][data-slot="Drive4"]').click()`); await wait(600);
    await js(`document.querySelector('[data-manual-cand="0"]').click()`); await wait(600); await shot('en-6-compare.png');
    await js(`document.querySelector('[data-nav="farm"]').click()`); await wait(1000); await shot('en-7-farm.png');
    await js(`document.querySelector('[data-nav="capture"]').click()`); await wait(400);
    await queueOcr(nativeImage.createFromPath(path.join(__dirname, 'shots/miyabi', 'miyabi_4.png')), 'atajo');
    await queueOcr(nativeImage.createFromPath('/tmp/thumbs/s344.jpg'), 'atajo');
    await wait(800); await shot('en-8-capture.png');
    console.log('cap log', await js(`S.cap.log.slice(0,2).join(' || ')`));
    await js(`document.querySelectorAll('.agent-row')[0].click()`); await wait(300);
    await js(`document.querySelector('#shareBtn').click()`); await wait(2500); await shot('en-9-share.png');
    await js(`document.querySelector('#shareClose').click()`);
    // leftover Spanish check across views
    const views = ['build', 'dailies', 'settings', 'capture', 'compare', 'farm'];
    for (const v of views) {
      if (v === 'build') await js(`document.querySelectorAll('.agent-row')[0].click()`); else await js(`document.querySelector('[data-nav="${v}"]').click()`);
      await wait(v === 'farm' ? 900 : 350);
      const txt = await js(`document.body.innerText`);
      const hits = txt.split('\n').filter((l) => /\b(el|la|los|las|del|que|con|para|tus?|una?|sin|discos?|ranura|agente|guardar|captura|batería|ajustes|actividad|semanales)\b/i.test(l) && !/Woodpecker|Branch|Puffer|Fanged|Monument/.test(l));
      if (hits.length) console.log('ES LEFT in', v, JSON.stringify(hits.slice(0, 6)));
    }
    // ---- alerts
    store.settings.battery = { notify: true, at: 220 };
    store.notesState.batteryNotified = false;
    store.notes.fetchedAt = Date.now() - 18000e3; // predicted 172 + 50 = 222 now
    const before = notesCalls;
    await checkAlerts();
    console.log('battery alert -> notified', store.notesState.batteryNotified, 'refetched', notesCalls - before, '(fresh data says', store.notes.battery.current, ')');
    // fresh data says 172 < 220, so no alert must fire and the flag stays off
    store.notes.battery.current = 230; store.notes.battery.restore = 3600; store.notes.fetchedAt = Date.now();
    await checkAlerts();
    console.log('battery at 230 -> notified', store.notesState.batteryNotified);
    hoyo.notes = async () => ({ ...JSON.parse(JSON.stringify(rawNotes)), energy: { progress: { max: 240, current: 150 }, restore: 32400 } });
    await fetchNotes({ reason: 'spent' });
    console.log('spent to 150 -> flag reset', store.notesState.batteryNotified === false);
    store.settings.reminder = { enabled: true, time: '00:00' }; store.notesState.reminderDay = null;
    await checkAlerts();
    console.log('reminder day set', store.notesState.reminderDay);
    // ---- close to tray
    store.settings.closeAction = 'tray';
    win.close(); await wait(400);
    console.log('after close: destroyed', win.isDestroyed(), 'visible', !win.isDestroyed() && win.isVisible());
    win.show(); await wait(300);
  } catch (e) { console.error('devshots error', e); }
  require('electron').app.emit('before-quit', { preventDefault() {} });
  app.exit(0);
};
