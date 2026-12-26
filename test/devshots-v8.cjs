// "Pasar builds al celular" on the PC: Settings section, QR, download by the Android code, server stops after.
// run: ZZZ_DEVSCRIPT=$PWD/test/devshots-v8.cjs ZZZ_SHOTDIR=/tmp/shots8 electron app
const fs = require('fs'), os = require('os'), path = require('path');
const { execFile, execFileSync } = require('child_process');
module.exports = async ({ app, win, store, transfer }) => {
  const out = process.env.ZZZ_SHOTDIR;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (c) => win.webContents.executeJavaScript(c);
  const shot = async (n) => fs.writeFileSync(path.join(out, n), (await win.webContents.capturePage()).toPNG());
  let fails = 0;
  const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };
  try {
    await wait(1500);
    // the sandbox has no Wi-Fi; pretend the PC is on a home network
    const realIf = os.networkInterfaces;
    os.networkInterfaces = () => ({ ...realIf(), 'Wi-Fi': [{ address: '192.168.1.50', family: 'IPv4', internal: false }] });
    let text = null;
    const start = transfer.start;
    transfer.start = (a) => { const r = start.call(transfer, a); text = r.text; return r; };

    await js(`S.view = 'settings'; render();`); await wait(800);
    check('section shown', await js(`!!document.querySelector('#xferSec #xferStart')`));
    await js(`document.querySelector('#xferSec').scrollIntoView()`); await wait(300);
    await shot('x1-idle.png');
    await js(`document.querySelector('#xferStart').click()`); await wait(1500);
    check('QR shown', await js(`!!document.querySelector('#xferSec img')`));
    check('PC shows where it waits', /192\.168\.1\.50:87\d\d/.test(await js(`document.querySelector('.xfer-where')?.textContent || ''`)));
    check('QR carries the home address', /a=192\.168\.1\.50:\d+/.test(text || ''), text);
    check('no phone-mode section any more', await js(`!document.querySelector('#mobileSec')`));
    await js(`document.querySelector('#xferSec').scrollIntoView()`); await wait(300);
    await shot('x2-waiting.png');

    // The Android download code, against the running app (loopback stands in for the Wi-Fi).
    const port = Number(/a=192\.168\.1\.50:(\d+)/.exec(text)[1]);
    const cls = fs.mkdtempSync(path.join(os.tmpdir(), 'xfer8-'));
    const ROOT = path.join(__dirname, '..');
    execFileSync('javac', ['-d', cls, path.join(ROOT, 'mobile/repo/app/src/main/java/com/nano/zzzscore/PcTransfer.java'), path.join(ROOT, 'mobile/test/PcTransferCli.java')]);
    const qr = text.replace(/a=[^&]+/, `a=127.0.0.1:${port}`);
    const got = await new Promise((res) => execFile('java', ['-cp', cls, 'com.nano.zzzscore.PcTransferCli', qr], { encoding: 'utf8', maxBuffer: 64 << 20 }, (e, so) => res((so || '').trim())));
    let data = null;
    try { data = JSON.parse(got.replace(/^OK /, '')); } catch { /* checked below */ }
    check('phone gets every build', data?.builds?.length === Object.keys(store.builds).length, `${data?.builds?.length} of ${Object.keys(store.builds).length}`);
    check('and the same discs', JSON.stringify(data?.builds?.[0]?.input) === JSON.stringify(store.builds[data?.builds?.[0]?.agentId]?.input));
    await wait(1200);
    check('PC says it was sent', /4 builds|builds enviadas/.test(await js(`document.querySelector('#xferSec').innerText`)), await js(`document.querySelector('#xferSec .ok-txt')?.innerText || ''`));
    await shot('x3-done.png');
    check('server stopped after sending', !(await js(`fetch('http://127.0.0.1:${port}/api/transfer/x').then(() => true, () => false)`)));
    const again = await new Promise((res) => execFile('java', ['-cp', cls, 'com.nano.zzzscore.PcTransferCli', qr], { encoding: 'utf8' }, (e, so) => res((so || '').trim())));
    check('used code refused', again === 'FAIL unreachable' || again === 'FAIL expired', again);

    // Cancel while waiting.
    await js(`document.querySelector('#xferStart').click()`); await wait(1200);
    await js(`document.querySelector('#xferCancel').click()`); await wait(800);
    check('cancel shows a message', /cancel/i.test(await js(`document.querySelector('#xferSec').innerText`)));
    fs.rmSync(cls, { recursive: true, force: true });
  } catch (e) { console.error('ERR', e); fails++; }
  console.log(fails ? `${fails} failed` : 'all passed');
  app.exit(fails ? 1 : 0);
};
