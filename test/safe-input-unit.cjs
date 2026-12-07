'use strict';
// Values from the app window: which external links open and which picture paths are read.
const { isAllowedExternal, isLocalImagePath } = require('../app/src/safe-input');

let pass = 0, fail = 0;
const check = (name, got, want) => { const ok = got === want; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); ok ? pass++ : fail++; };

for (const [u, want] of [
  ['https://www.hoyolab.com/accountCenter', true],
  ['https://act.hoyolab.com/zzz/event/gacha-record/index.html', true],
  ['https://zenless.hoyoverse.com/redemption', true],
  ['https://github.com/Kirizanai/zzz-proxy-desk/releases', true],
  ['http://www.hoyolab.com/', false],
  ['https://hoyolab.com.evil.example/', false],
  ['https://evilhoyolab.com/', false],
  ['https://user:pw@www.hoyolab.com/', false],
  ['javascript:alert(1)', false],
  ['file:///C:/Windows/win.ini', false],
  ['not a url', false],
  [null, false],
]) check(`external ${u}`, isAllowedExternal(u), want);

for (const [p, plat, want] of [
  ['C:\\Users\\a\\Pictures\\Screenshots\\shot.png', 'win32', true],
  ['D:/capturas/disco.JPG', 'win32', true],
  ['\\\\server\\share\\x.png', 'win32', false],
  ['//server/share/x.png', 'win32', false],
  ['\\\\?\\C:\\x.png', 'win32', false],
  ['\\\\.\\pipe\\x.png', 'win32', false],
  ['C:\\x.png:stream.png', 'win32', false],
  ['relative\\x.png', 'win32', false],
  ['C:\\Windows\\win.ini', 'win32', false],
  ['file:///C:/x.png', 'win32', false],
  ['/home/a/shot.png', 'linux', true],
  ['//server/x.png', 'linux', false],
  ['shot.png', 'linux', false],
  [42, 'linux', false],
]) check(`path ${p} (${plat})`, isLocalImagePath(p, plat), want);

console.log(`${pass} passed${fail ? `, ${fail} failed` : ''}`);
process.exit(fail ? 1 : 0);
