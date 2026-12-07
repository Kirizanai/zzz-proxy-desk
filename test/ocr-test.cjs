const fs = require('fs'), path = require('path');
const ocr = require('../app/src/ocr.js');
const P = require('../app/src/ocr-parse.js');
const locale = require('../app/data/assets/data/locale.json');
(async () => {
  const eng = await require('./load.cjs')();
  const ctx = { matchSet: P.buildSetMatcher(locale), matchAgent: P.buildAgentMatcher(eng.agents, locale) };
  const dir = path.join(__dirname, 'shots');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.png')).sort()) {
    const r = await ocr.recognizeRGBA(ocr.decodePNG(fs.readFileSync(path.join(dir, f))), ctx);
    console.log(`\n## ${f}  (${r.ms} ms, ${r.lines} lines) ok=${r.ok} slot=${r.slot} agent=${r.agentId}`);
    if (r.ok) console.log('  set:', r.disc.set, '| lv', r.disc.level, '| main:', r.disc.mainStat.type, r.disc.mainStat.value, '\n  subs:', r.disc.subStats.map(s => `${s.type}=${s.value}(${s.rolls})`).join(', '));
    if (r.warnings?.length) console.log('  warn:', r.warnings.join(' | '));
    if (!r.ok) console.log('  ERR', r.error, '\n', r.rawText);
  }
  await ocr.terminate();
})().catch(e => { console.error(e); process.exit(1); });
