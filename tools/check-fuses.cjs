#!/usr/bin/env node
'use strict';
// Checks the Electron fuses of a packaged .exe (see "electronFuses" in app/package.json).
// Run from a folder where @electron/fuses resolves (app/ or below): node ../tools/check-fuses.cjs <exe>
const req = require('module').createRequire(`${process.cwd()}/`);
const { getCurrentFuseWire, FuseV1Options: O } = req('@electron/fuses');

const WANT = [
  [O.RunAsNode, false],
  [O.EnableNodeOptionsEnvironmentVariable, false],
  [O.EnableNodeCliInspectArguments, false],
  [O.EnableCookieEncryption, true],
  [O.GrantFileProtocolExtraPrivileges, false],
];

getCurrentFuseWire(process.argv[2]).then((wire) => {
  const bad = WANT.filter(([o, on]) => (wire[o] === 49) !== on);
  if (bad.length) { console.error(`Electron fuses not set as expected: ${bad.map(([o]) => O[o]).join(', ')}`); process.exit(1); }
  console.log('Electron fuses ok');
}).catch((e) => { console.error(e.message); process.exit(1); });
