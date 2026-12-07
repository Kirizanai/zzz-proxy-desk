'use strict';
// Hidden HoYoLAB window: retries once, never leaves a failed window behind, and explains the cause.
// run: ZZZ_USERDATA=/tmp/udr ZZZ_DEVSCRIPT=$PWD/test/devhoyo-retry.cjs xvfb-run -a app/node_modules/.bin/electron app
const fs = require('fs');

module.exports = async ({ app }) => {
  const { session, BrowserWindow } = require('electron');
  const hoyo = require('../app/src/hoyolab.js');
  const ses = session.fromPartition('persist:hoyolab');
  let ok = true;
  const check = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); if (!cond) ok = false; };
  const hidden = () => BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed() && !w.isVisible()).length;
  const before = hidden();

  // Official page answers with an error the first N times, then a tiny page; the gacha API answers ok.
  let pageFails = 0, pageLoads = 0;
  ses.protocol.handle('https', (req) => {
    const u = new URL(req.url);
    if (u.hostname === 'act.hoyolab.com') {
      pageLoads++;
      if (pageFails > 0) { pageFails--; return Response.error(); }
      return new Response('<!doctype html><title>ok</title>', { headers: { 'content-type': 'text/html' } });
    }
    if (u.hostname === 'sg-act-public-api.hoyolab.com') {
      return new Response(JSON.stringify({ retcode: 0, message: 'OK', data: { list: [] } }), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': 'https://act.hoyolab.com', 'access-control-allow-credentials': 'true' } });
    }
    return Response.error();
  });
  const st = { uid: '1000000001', region: 'prod_gf_us' };
  const run = async () => { try { await hoyo.gachaIndex(st); return null; } catch (e) { return e.message; } };

  // 1) First load fails, second works.
  pageFails = 1; pageLoads = 0;
  let t = Date.now(); let err = await run();
  check('fails once, then works', !err && pageLoads === 2, `err=${err} loads=${pageLoads} ${Date.now() - t}ms`);
  check('one hidden window kept', hidden() === before + 1, `hidden=${hidden()}`);
  hoyo.closeApiWindow();
  check('closed on request', hidden() === before, `hidden=${hidden()}`);

  // 2) Both loads fail: clear message with the short code, no window left behind.
  pageFails = 2; pageLoads = 0;
  err = await run();
  check('fails twice → message', /HoYoLAB no cargó \(ERR_FAILED\)|HoYoLAB did not load \(ERR_FAILED\)/.test(err || ''), err);
  check('no window left after failure', hidden() === before, `hidden=${hidden()}`);
  check('message has no URL', !/https?:/.test(err || ''));

  // 3) After a failure, the next call starts fresh and works.
  pageFails = 0; pageLoads = 0;
  err = await run();
  check('next call recovers', !err && pageLoads === 1, `err=${err} loads=${pageLoads}`);
  hoyo.closeApiWindow();

  // 4) Two calls at once share one load.
  pageFails = 0; pageLoads = 0;
  const [a, b] = await Promise.all([run(), run()]);
  check('parallel calls share one window', !a && !b && pageLoads === 1 && hidden() === before + 1, `loads=${pageLoads} hidden=${hidden()}`);
  // Closing while a load is in flight must not leave the late window open.
  hoyo.closeApiWindow();
  pageFails = 0;
  const late = run();
  hoyo.closeApiWindow();
  await late;
  await new Promise((r) => setTimeout(r, 300));
  check('close during load leaves nothing', hidden() === before, `hidden=${hidden()}`);

  // 5) App files gone (old portable build deleted them) → tells the person to restart.
  pageFails = 2;
  const real = fs.existsSync;
  fs.existsSync = (p) => (/index\.html$|manifest\.json$/.test(String(p)) ? false : real(p));
  err = await run();
  fs.existsSync = real;
  check('files gone → restart message', /Faltan archivos|Some app files are missing/.test(err || ''), err);
  check('appFilesOk is true normally', hoyo.appFilesOk());

  // 6) Offline wording kept.
  ses.protocol.unhandle('https');
  ses.protocol.handle('https', () => { throw Object.assign(new Error('net::ERR_INTERNET_DISCONNECTED'), {}); });
  hoyo.closeApiWindow();
  err = await run();
  check('still ends with a message offline', typeof err === 'string' && err.length > 0, err);
  ses.protocol.unhandle('https');

  hoyo.closeApiWindow();
  console.log(ok ? 'ALL PASSED' : 'SOME FAILED');
  app.exit(ok ? 0 : 1);
};
