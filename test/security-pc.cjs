// Main window hardening: it must stay on the app page, open nothing, and get no web permissions.
const { session } = require('electron');
module.exports = async ({ app, win }) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (c) => win.webContents.executeJavaScript(c);
  try {
    await wait(1500);
    const home = win.webContents.getURL();
    console.log('sandboxed preload works:', await js(`typeof window.zzz?.init === 'function' && typeof window.zzz?.ocrFiles === 'function'`));
    console.log('page has Node:', await js(`typeof require !== 'undefined' || typeof process !== 'undefined'`));
    await js(`location.href = 'https://example.com/'`).catch(() => {}); await wait(800);
    console.log('navigate away blocked:', win.webContents.getURL() === home);
    await js(`(() => { const a = document.createElement('a'); a.href = 'https://example.com/x'; document.body.appendChild(a); a.click(); a.remove(); })()`); await wait(800);
    console.log('link click blocked:', win.webContents.getURL() === home);
    await js(`(() => { const m = document.createElement('meta'); m.httpEquiv = 'refresh'; m.content = '0;url=https://example.com/'; document.head.appendChild(m); })()`); await wait(1500);
    console.log('meta refresh blocked:', win.webContents.getURL() === home);
    console.log('window.open returns:', await js(`String(window.open('https://example.com/'))`), '| windows open:', require('electron').BrowserWindow.getAllWindows().filter((w) => w.isVisible() || w === win).length);
    console.log('notification permission:', await js(`Notification.requestPermission()`));
    console.log('geolocation:', await js(`new Promise((r) => navigator.geolocation.getCurrentPosition(() => r('granted'), (e) => r('denied ' + e.code), { timeout: 3000 }))`));
    console.log('camera:', await js(`navigator.mediaDevices?.getUserMedia ? navigator.mediaDevices.getUserMedia({ video: true }).then(() => 'granted', (e) => 'denied ' + e.name) : 'no api'`));
    const hoyo = session.fromPartition('persist:hoyolab');
    console.log('hoyolab partition check (notifications):', await new Promise((r) => { const w = new (require('electron').BrowserWindow)({ show: false, webPreferences: { partition: 'persist:hoyolab', sandbox: true } }); w.loadURL('data:text/html,<p>x</p>').then(() => w.webContents.executeJavaScript(`Notification.requestPermission()`)).then((v) => { w.destroy(); r(v); }); }));
    console.log('webview tag allowed:', await js(`(() => { const v = document.createElement('webview'); return typeof v.loadURL === 'function'; })()`));
    console.log('app still renders roster:', await js(`document.querySelectorAll('.agent-row').length`));
  } catch (e) { console.error('security test error', e); }
  app.exit(0);
};
