// Stands in for the Android side (MainActivity's ZZZNative) in a desktop browser window.
const fs = require('fs');
const enka = require('../../test/fixtures-enka.cjs');
const pages = JSON.parse(fs.readFileSync('/tmp/apkweb/pages.json', 'utf8'));
const log = (m) => console.log('[native]', m);
window.__fakeQueue = null;
// The fake HoYoLAB session lives in sessionStorage, like the real one outlives a reload of the page.
Object.defineProperty(window, '__fakeHoyo', {
  get() { try { const v = JSON.parse(sessionStorage.getItem('fakeHoyo') || 'null'); return v && new Proxy(v, { set(o, k, val) { o[k] = val; sessionStorage.setItem('fakeHoyo', JSON.stringify(o)); return true; } }); } catch { return null; } },
  set(v) { sessionStorage.setItem('fakeHoyo', JSON.stringify(v)); },
  configurable: true,
});
window.__nativeLog = [];
window.ZZZNative = {
  httpGet(id, url) {
    window.__nativeLog.push(['httpGet', url]);
    setTimeout(() => window.__native.done(id, JSON.stringify({ status: url.includes('/uid/1000000001') ? 200 : 404, body: JSON.stringify(enka) })), 150);
  },
  pickImages(id) {
    const names = window.__fakeQueue || Object.keys(pages);
    window.__nativeLog.push(['pickImages', names.length]);
    setTimeout(() => {
      for (const n of names) { const key = Object.keys(pages).find((k) => k.includes(n)); window.__native.page(JSON.stringify(pages[key]), 'galeria'); }
      window.__native.done(id, String(names.length));
    }, 200);
  },
  // "Traer builds de la PC": answers window.__fakeTransfer (JSON text) or fails with window.__fakeTransferFail.
  scanTransfer(id) {
    window.__nativeLog.push(['scanTransfer']);
    setTimeout(() => {
      if (window.__fakeTransferFail) window.__native.fail(id, window.__fakeTransferFail);
      else window.__native.done(id, window.__fakeTransfer || '');
    }, 200);
  },
  ready() { window.__nativeLog.push(['ready']); log('ready'); },
  // New agents without a PC: the public stat files from test/fixtures-enka-stats.json plus a made-up agent 1999.
  gameGet(id, url) {
    window.__nativeLog.push(['gameGet', url]);
    const FX = require('../../test/fixtures-enka-stats.json');
    const f = (url.match(/\/(avatars|weapons|locs)\.json$/) || [])[1];
    const avatars = { ...FX.avatars, 1999: { ...FX.avatars['1651'], Name: 'Avatar_Test_1999', Image: '/ui/zzz/IconRoleTest1999.png' } };
    const k = FX.avatars['1651'].Name;
    const body = f === 'avatars' ? avatars : f === 'weapons' ? FX.weapons : f === 'locs' ? { en: { [k]: 'Kafka', Avatar_Test_1999: 'Tester' }, es: { [k]: 'Kafka', Avatar_Test_1999: 'Probador' } } : null;
    setTimeout(() => window.__native.done(id, JSON.stringify(window.__fakeGameOffline || !body ? { status: 0, body: '' } : { status: 200, body: JSON.stringify(body) })), 60);
  },
  gameIcon(id, url) {
    window.__nativeLog.push(['gameIcon', url]);
    const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    setTimeout(() => window.__native.done(id, JSON.stringify({ status: 200, mime: 'image/png', b64: png })), 30);
  },
  // HoYoLAB on the phone (Hoyo.java): window.__fakeHoyo = { session: bool, fail: { op: retcode } }. The answers
  // carry a fake secret next to the data, so the tests can check that nothing but the data is ever kept.
  hoyoState(id) { setTimeout(() => window.__native.done(id, JSON.stringify({ connected: !!window.__fakeHoyo?.session, separate: true })), 20); },
  hoyoLogin(id, lang) {
    window.__nativeLog.push(['hoyoLogin', lang]);
    if (!window.__fakeHoyo) window.__fakeHoyo = {};
    const f = window.__fakeHoyo;
    setTimeout(() => {
      if (f.cancel) { window.__native.fail(id, 'hoyo:closed'); return; }
      f.session = true;
      window.__native.done(id, JSON.stringify({ retcode: 0, message: 'OK', data: { game_uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60, __cookie: 'ltoken_v2=FAKESECRET' } }));
    }, 150);
  },
  hoyoLogout(id) { window.__nativeLog.push(['hoyoLogout']); try { sessionStorage.setItem('fakeHoyoLogout', String(Date.now())); } catch { /* noop */ } if (window.__fakeHoyo) window.__fakeHoyo.session = false; setTimeout(() => window.__native.done(id, 'true'), 30); },
  hoyoCall(id, op, args) {
    const a = JSON.parse(args);
    window.__nativeLog.push(['hoyoCall', op, a]);
    const f = window.__fakeHoyo || {};
    const H = require('../../test/fixtures-hoyolab.cjs'), NO = require('../../test/fixtures-notes.cjs'), GA = require('../../test/fixtures-gacha.cjs'), CH = require('../../test/fixtures-challenges.cjs');
    const ok = (data) => JSON.stringify({ retcode: 0, message: 'OK', data, __cookie: 'cookie_token_v2=FAKESECRET' });
    setTimeout(() => {
      if (!f.session) { window.__native.fail(id, 'hoyo:signedOut'); return; }
      if (f.fail?.[op] != null) { window.__native.done(id, JSON.stringify({ retcode: f.fail[op], message: 'fake error', data: null })); return; }
      const ids = new Set((a.ids || []).map(Number));
      const answers = {
        status: () => ok({ game_uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60, __cookie: 'ltuid_v2=FAKESECRET' }),
        basicList: () => ok({ list: H.data.list.map((x) => ({ unlocked: true, avatar: { id: x.avatar.id } })) }),
        details: () => ok({ list: H.data.list.filter((x) => ids.has(x.avatar.id)).map((x) => ({ ...x, __cookie: 'account_id=FAKESECRET' })) }),
        notes: () => ok(NO),
        checkinInfo: () => ok(CH.checkinInfo.info),
        checkinHome: () => ok(CH.checkinInfo.home),
        gachaIndex: () => ok(GA.index),
        gachaCurrent: () => ok(GA.cur[a.type] || { list: [] }),
        gachaHistory: () => ok(GA.hist(Number(a.type), String(a.vers).split(','))),
        shiyu: () => ok(CH.shiyuV2),
        assault: () => ok(CH.assault),
      };
      if (!answers[op]) { window.__native.fail(id, 'blocked'); return; }
      window.__native.done(id, answers[op]());
    }, 40);
  },
  // Paired PC (auto-sync) and reminders: answered from window.__fakePaired / __fakeTransfer, recorded in the log.
  pcPairing(id) { setTimeout(() => window.__native.done(id, JSON.stringify({ paired: !!window.__fakePaired })), 30); },
  syncTransfer(id) {
    window.__nativeLog.push(['syncTransfer']);
    setTimeout(() => { if (window.__fakeTransferFail) window.__native.fail(id, window.__fakeTransferFail); else window.__native.done(id, window.__fakeTransfer || ''); }, 150);
  },
  scheduleReminders(id, json) { window.__nativeLog.push(['scheduleReminders', json]); window.__reminders = JSON.parse(json); setTimeout(() => window.__native.done(id, 'true'), 20); },
  notifyState(id) { setTimeout(() => window.__native.done(id, JSON.stringify({ enabled: !!window.__fakeNotify, canAsk: true })), 20); },
  notifyAsk(id) { window.__nativeLog.push(['notifyAsk']); window.__fakeNotify = true; setTimeout(() => window.__native.done(id, JSON.stringify({ enabled: true })), 20); },
  // sharing: records what would go to Android's share menu
  captureRect(id, x, y, w, h) { window.__nativeLog.push(['captureRect', x, y, w, h]); setTimeout(() => window.__native.done(id, '"ok"'), 50); },
  shareCaptured(id, name) { window.__nativeLog.push(['shareCaptured', name]); setTimeout(() => window.__native.done(id, 'null'), 50); },
  shareText(id, name, mime, text) { window.__nativeLog.push(['shareText', name, mime, text.length]); window.__sharedText = text; setTimeout(() => window.__native.done(id, 'null'), 50); },
  openUrl(u) { window.__nativeLog.push(['openUrl', u]); },
  // "Comparar guías": Prydwen pages from test/fixtures-prydwen.cjs (hand-written, nothing from their site).
  prydwenGet(id, url) {
    window.__nativeLog.push(['prydwenGet', url, Date.now()]);
    const P = require('../../test/fixtures-prydwen.cjs');
    const body = /\/zenless\/characters$/.test(url) ? P.index : /\/sunbringer$/.test(url) ? P.sunbringer : /\/ellen$/.test(url) ? P.noBuild : null;
    const r = window.__fakePrydwenOffline ? { status: 0, body: '' } : body == null ? { status: 404, body: '', url } : { status: 200, body, url };
    setTimeout(() => window.__native.done(id, JSON.stringify(r)), 60);
  },
  // new version notice: answers window.__fakeRelease ({ status, body }) or an empty release list
  latestRelease(id) {
    window.__nativeLog.push(['latestRelease']);
    const r = window.__fakeRelease || { status: 200, body: '[]' };
    setTimeout(() => window.__native.done(id, JSON.stringify(r)), 80);
  },
};
