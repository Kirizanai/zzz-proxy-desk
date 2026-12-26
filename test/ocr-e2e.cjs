// OCR the 6 Miyabi shots, build the same input the app builds, compare with the Enka-path score.
const fs = require('fs'), path = require('path');
const ocr = require('../app/src/ocr.js'); const P = require('../app/src/ocr-parse.js');
const locale = require('../app/data/assets/data/locale.json');
(async () => {
  const eng = await require('./load.cjs')();
  const ctx = { matchSet: P.buildSetMatcher(locale), matchAgent: P.buildAgentMatcher(eng.agents, locale) };
  const discs = {}; let agentId = null; const t0 = Date.now();
  for (let i = 1; i <= 6; i++) {
    const r = await ocr.recognizeRGBA(ocr.decodePNG(fs.readFileSync(path.join(__dirname, 'shots/miyabi', `miyabi_${i}.png`))), ctx);
    if (!r.ok) { console.log(i, 'FAIL', r.error); continue; }
    discs[r.slot] = r.disc; agentId = agentId || r.agentId;
    console.log(r.slot, r.disc.set, r.disc.mainStat.type, r.disc.subStats.map(s => `${s.type}+${s.rolls - 1}`).join(' '), r.warnings.length ? 'WARN ' + r.warnings.join('|') : '');
  }
  console.log('total OCR', Date.now() - t0, 'ms, agent', agentId);
  const enka = (await eng.parseEnka('1', require('./fixtures-enka.cjs'))).builds.find(b => b.agentId === '1091');
  const a = eng.evaluate({ ...enka, discs });
  const b = eng.evaluate(enka);
  console.log('OCR path :', a.composite.score, a.composite.rating.grade);
  console.log('Enka path:', b.composite.score, b.composite.rating.grade);
  for (const s of Object.keys(b.discs)) {
    const x = JSON.stringify([a.discs[s]?.set, a.discs[s]?.mainStat, (a.discs[s]?.subStats || []).map(q => [q.type, q.value, q.rolls]).sort()]);
    const y = JSON.stringify([b.discs[s].set, b.discs[s].mainStat, b.discs[s].subStats.map(q => [q.type, q.value, q.rolls]).sort()]);
    if (x !== y) console.log('DIFF', s, '\n  ocr ', x, '\n  enka', y);
  }
  await ocr.terminate();
})();
