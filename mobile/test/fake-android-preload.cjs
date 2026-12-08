// Stands in for the Android side (MainActivity's ZZZNative) in a desktop browser window.
const fs = require('fs');
const enka = require('../../test/fixtures-enka.cjs');
const pages = JSON.parse(fs.readFileSync('/tmp/apkweb/pages.json', 'utf8'));
const log = (m) => console.log('[native]', m);
window.__fakeQueue = null;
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
  // sharing: records what would go to Android's share menu
  captureRect(id, x, y, w, h) { window.__nativeLog.push(['captureRect', x, y, w, h]); setTimeout(() => window.__native.done(id, '"ok"'), 50); },
  shareCaptured(id, name) { window.__nativeLog.push(['shareCaptured', name]); setTimeout(() => window.__native.done(id, 'null'), 50); },
  shareText(id, name, mime, text) { window.__nativeLog.push(['shareText', name, mime, text.length]); window.__sharedText = text; setTimeout(() => window.__native.done(id, 'null'), 50); },
  openUrl(u) { window.__nativeLog.push(['openUrl', u]); },
  // new version notice: answers window.__fakeRelease ({ status, body }) or an empty release list
  latestRelease(id) {
    window.__nativeLog.push(['latestRelease']);
    const r = window.__fakeRelease || { status: 200, body: '[]' };
    setTimeout(() => window.__native.done(id, JSON.stringify(r)), 80);
  },
};
