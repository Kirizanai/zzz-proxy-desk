// Adds what Inicio shows (test/devshots-v12.cjs): Señales from the gacha fixture with its live channels moved to
// now, and battery/dailies notes from the notes fixture. Run after seed-store.cjs and seed-hoyo.cjs.
const fs = require('fs'), path = require('path');
const G = require('../app/src/gacha.js');
const N = require('../app/src/notes.js');
const FG = require('./fixtures-gacha.cjs');
const dir = process.argv[2];
const st = JSON.parse(fs.readFileSync(path.join(dir, 'store.json'), 'utf8'));
const hist = {};
for (const ts of FG.index.type_stats) {
  const n = G.BY_KEY[ts.gacha_type.replace('GACHA_TYPE_', '')].num;
  const vers = ts.has_data_vers.filter((v) => v !== FG.index.cur_ver);
  hist[n] = [];
  for (let i = 0; i < vers.length; i += 8) hist[n].push(FG.hist(n, vers.slice(i, i + 8)));
}
const { snapshot, records } = G.normalize({ index: FG.index, cur: FG.cur, hist }, FG.NOW);
const shift = Date.now() - FG.NOW;
for (const p of snapshot.pools) { if (p.start) p.start += shift; if (p.end) p.end += shift; }
snapshot.at = Date.now();
st.signals = { uid: st.hoyolab?.uid, snapshot, records, fetchedAt: Date.now(), histDone: {}, poolTotals: {}, alerts: {}, savings: [G.savingsPoint(snapshot)] };
// Since 1.17 showcase builds are kept apart from your own: make the fixture builds your own (screenshots).
for (const b of Object.values(st.builds || {})) if (b.source === 'enka') b.source = 'ocr';
st.notes = N.parseNotes(require('./fixtures-notes.cjs'), Date.now());
fs.writeFileSync(path.join(dir, 'store.json'), JSON.stringify(st));
console.log('home seeded');
