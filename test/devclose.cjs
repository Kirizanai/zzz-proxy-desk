'use strict';
// Closing and reopening the app. Two runs (the shell around them checks timing):
//   ZZZ_CLOSE_TEST=quit   "Close the app" setting + a hidden HoYoLAB window: closing must end the process quickly.
//   ZZZ_CLOSE_TEST=reopen the window is gone (e.g. a crash) and the .exe is opened again: a new window appears.
// run: ZZZ_USERDATA=/tmp/udq ZZZ_DEVSCRIPT=$PWD/test/devclose.cjs ZZZ_CLOSE_TEST=quit xvfb-run -a electron app
const { spawn } = require('child_process');
const path = require('path');

module.exports = async ({ app, win, store }) => {
  const { BrowserWindow } = require('electron');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await wait(1500);
  if (process.env.ZZZ_CLOSE_TEST === 'quit') {
    store.settings.closeAction = 'quit';
    const hidden = new BrowserWindow({ show: false });
    await hidden.loadURL('about:blank');
    console.log('CLOSING at ' + Date.now());
    win.close();
    return; // the process should now exit on its own
  }
  if (process.env.ZZZ_CLOSE_TEST === 'reopen') {
    store.settings.closeAction = 'tray';
    const hidden = new BrowserWindow({ show: false }); // like a HoYoLAB window, keeps the app running
    await hidden.loadURL('about:blank');
    win.destroy();
    await wait(300);
    // Second launch of the same app: it must hand over to this copy and exit.
    const second = spawn(process.execPath, [path.join(__dirname, '..', 'app'), '--no-sandbox'], { env: { ...process.env, ZZZ_DEVSCRIPT: '' }, stdio: 'ignore' });
    const code = await new Promise((r) => second.on('exit', r));
    await wait(2500);
    const shown = BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed() && w.isVisible());
    hidden.destroy();
    console.log(`${shown.length === 1 ? 'PASS' : 'FAIL'} reopen: second copy exited (${code}), visible windows ${shown.length}`);
    app.exit(shown.length === 1 ? 0 : 1);
  }
};
