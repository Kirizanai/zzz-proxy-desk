// Reads HoYoLAB "Agent Details" screenshots the way the phone does: words with boxes (Tesseract here,
// standing in for ML Kit) go to the HoYoLAB reader. Prints what each picture gives.
// usage: node mobile/test/hoyolab-ocr.cjs <image> [...]   (JSON=1 prints the full result)
const { execFileSync } = require('child_process');
const P = require('../../app/src/ocr-parse.js');
const { readHoyolab, buildNameMatcher } = require('../src/hoyolab-ocr.js');
const locale = require('../../app/data/assets/data/locale.json');
const agentsRaw = require('../../app/data/assets/data/agents.json');
const wRaw = require('../../app/data/assets/data/wengines.json');

function wordsOf(file) {
  const tsv = execFileSync('tesseract', [file, '-', '--psm', '11', '-l', 'eng', 'tsv'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 });
  const out = [];
  let W = 0, H = 0;
  for (const row of tsv.split('\n').slice(1)) {
    const c = row.split('\t');
    if (c.length < 12) continue;
    const [level, , , , , , left, top, width, height, conf, text] = c;
    if (level === '1') { W = +width; H = +height; }
    if (level !== '5' || !text || !text.trim()) continue;
    out.push({ text, conf: +conf, bbox: { x0: +left, y0: +top, x1: +left + +width, y1: +top + +height } });
  }
  return { width: W, height: H, words: out };
}

const agents = agentsRaw.map((a) => ({ id: String(a.id), name: a.name }));
const wEngines = Object.entries(wRaw).map(([id, w]) => ({ id, name: w.Name }));
const ctx = {
  lang: 'es',
  matchSet: P.buildSetMatcher(locale),
  matchAgent: P.buildAgentMatcher(agents, locale),
  matchWEngine: buildNameMatcher(wEngines, locale.wengines),
};
const sig = (d) => `${d.slot} ${d.set} | ${d.mainStat.type} | ${d.subStats.map((s) => `${s.type}+${s.rolls - 1}`).join(', ')}`;
// ADD="text,x0,y0,x1,y1;..." adds words a better reader would find (Tesseract misses stylized titles).
const extra = (process.env.ADD || '').split(';').filter(Boolean).map((s) => { const [text, ...n] = s.split(','); const [x0, y0, x1, y1] = n.map(Number); return { text, conf: 90, bbox: { x0, y0, x1, y1 } }; });
for (const f of process.argv.slice(2)) {
  const page = wordsOf(f);
  page.words.push(...extra);
  const r = readHoyolab(page, ctx);
  console.log(`\n${f.split('/').pop()}  ${page.width}x${page.height}  words ${page.words.length}`);
  if (!r) { console.log('  not a HoYoLAB page'); continue; }
  console.log(`  agent: ${r.agentId || '-'}  w-engine: ${r.wEngineId || '-'}  discs: ${r.discs.length}`);
  for (const d of r.discs) {
    if (!d.ok) { console.log(`  FAIL ${d.error}`); continue; }
    console.log(`  ${sig(d.disc)}  lv${d.disc.level}${d.partial ? '  (partial)' : ''}${d.warnings.length ? `  warn: ${d.warnings.join(' / ')}` : ''}`);
  }
  if (process.env.JSON) console.log(JSON.stringify(r, null, 1));
}
