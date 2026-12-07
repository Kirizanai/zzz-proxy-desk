const fs = require('fs'), path = require('path');
const ocr = require('../app/src/ocr.js'); const P = require('../app/src/ocr-parse.js');
const locale = require('../app/data/assets/data/locale.json');
(async () => {
  const eng = await require('./load.cjs')();
  const ctx = { matchSet: P.buildSetMatcher(locale), matchAgent: P.buildAgentMatcher(eng.agents, locale) };
  for (const f of process.argv.slice(2)) {
    const t0 = Date.now();
    const r = await ocr.recognizeRGBA(ocr.decodePNG(fs.readFileSync(f)), ctx);
    console.log(`\n## ${path.basename(f)} ok=${r.ok} slot=${r.slot} ${Date.now() - t0}ms lines=${r.lines}`);
    if (r.ok) console.log(' set', r.disc.set, '| main', r.disc.mainStat.type, '| subs', r.disc.subStats.map(s => `${s.type}+${s.rolls - 1}`).join(' '), '| warn', r.warnings.join(' / '));
    else console.log(' ERR', r.error);
    if (process.env.RAW) console.log(r.rawText);
  }
  await ocr.terminate();
})();
