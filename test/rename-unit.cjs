'use strict';
// Data folder move from the former name "ZZZ Score" to "ZZZ - Proxy Desk".
const fs = require('fs');
const os = require('os');
const path = require('path');
const { migrateUserData } = require('../app/src/rename-migrate');

let pass = 0, fail = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); ok ? pass++ : fail++; };
const NEW = 'ZZZ - Proxy Desk';
const fresh = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mig-'));
const put = (dir, file, text = '{}') => { fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true }); fs.writeFileSync(path.join(dir, file), text); };

// 1) Old data, nothing new: the whole folder is renamed, contents intact.
let root = fresh();
put(path.join(root, 'ZZZ Score'), 'store.json', '{"uid":"1"}');
put(path.join(root, 'ZZZ Score'), 'Partitions/hoyolab/Cookies', 'x');
let got = migrateUserData(root, NEW);
check('moves old folder', got === path.join(root, NEW) && !fs.existsSync(path.join(root, 'ZZZ Score')));
check('keeps store and HoYoLAB session files', fs.readFileSync(path.join(got, 'store.json'), 'utf8') === '{"uid":"1"}' && fs.existsSync(path.join(got, 'Partitions/hoyolab/Cookies')));
// Second start: nothing left to move.
check('second start uses new folder', migrateUserData(root, NEW) === path.join(root, NEW));

// 2) New name already in use: never touched, old folder left alone.
root = fresh();
put(path.join(root, 'ZZZ Score'), 'store.json', 'old');
put(path.join(root, NEW), 'store.json', 'new');
got = migrateUserData(root, NEW);
check('new data wins, old untouched', got === path.join(root, NEW) && fs.readFileSync(path.join(root, 'ZZZ Score', 'store.json'), 'utf8') === 'old');

// 3) An empty new folder made early does not block the move.
root = fresh();
put(path.join(root, 'ZZZ Score'), 'store.json');
fs.mkdirSync(path.join(root, NEW));
got = migrateUserData(root, NEW);
check('empty new folder replaced', got === path.join(root, NEW) && fs.existsSync(path.join(got, 'store.json')));

// 4) New folder with other files but no data: keep using the old folder, change nothing.
root = fresh();
put(path.join(root, 'ZZZ Score'), 'store.json');
put(path.join(root, NEW), 'Local State');
got = migrateUserData(root, NEW);
check('non-empty new folder: use old', got === path.join(root, 'ZZZ Score') && fs.existsSync(path.join(root, NEW, 'Local State')));

// 5) Old copy still open (rename refused): use the old folder this time.
root = fresh();
put(path.join(root, 'ZZZ Score'), 'store.json');
const busy = { ...fs, renameSync: () => { throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); } };
got = migrateUserData(root, NEW, undefined, busy);
check('rename refused: use old folder', got === path.join(root, 'ZZZ Score'));

// 6) First install, no old data.
root = fresh();
check('no old data: new folder', migrateUserData(root, NEW) === path.join(root, NEW) && !fs.existsSync(path.join(root, NEW)));

// 7) Old folder without data (e.g. only caches) is not moved.
root = fresh();
put(path.join(root, 'ZZZ Score'), 'GPUCache/x');
check('old folder without store.json ignored', migrateUserData(root, NEW) === path.join(root, NEW) && fs.existsSync(path.join(root, 'ZZZ Score')));

console.log(`${pass} passed${fail ? `, ${fail} failed` : ''}`);
process.exit(fail ? 1 : 0);
