// Feeds word lists (Tesseract on the full screenshot, standing in for ML Kit) to the phone's disc reader
// and compares with the PC result on the same screenshot.
const fs = require('fs');
const ocr = require('../../app/src/ocr.js');
const P = require('../../app/src/ocr-parse.js');
const { readDisc } = require('../src/disc-ocr.js');
const locale = require('../../app/data/assets/data/locale.json');
const agents = require('../../app/data/assets/data/agents.json');
ocr.configure({ langPath: require('path').join(__dirname, '../../app/tessdata') });
const sig = (r) => r.ok ? `${r.slot} ${r.disc.set} | ${r.disc.mainStat.type} | ${r.disc.subStats.map((s) => `${s.type}+${s.rolls - 1}`).join(', ')}` : `FAIL ${r.error}`;
(async () => {
  const matchSet = P.buildSetMatcher(locale);
  const agentList = Object.entries(agents).map(([id, a]) => ({ id, name: a.name }));
  const matchAgent = P.buildAgentMatcher(agentList, locale);
  const ctx = { matchSet, matchAgent, lang: 'es' };
  const { readLines, getWorker } = ocr._dbg;
  const w = await getWorker();
  let same = 0, n = 0;
  for (const f of process.argv.slice(2)) {
    const img = ocr.decodePNG(fs.readFileSync(f));
    const pc = await ocr.recognizeRGBA(img, ctx);
    // A good reader: the PC's enlarged panel pass (with rescued digits) mapped back to full-image pixels,
    // plus the full-screen words outside the panel.
    const p1 = await readLines(w, img, 2400, { rescue: false });
    const toImg = (bb, sc, dx = 0, dy = 0) => ({ x0: dx + bb.x0 / sc, y0: dy + bb.y0 / sc, x1: dx + bb.x1 / sc, y1: dy + bb.y1 / sc });
    let words = p1.lines.flatMap((l) => l.words.map((x) => ({ text: x.text, conf: 90, bbox: toImg(x.bbox, p1.scale) })));
    const a = P.findAnchor(p1.lines, ctx.matchSet);
    if (a && !process.env.NOPANEL) {
      const W = img.width, H = img.height;
      const ax = a.bbox.x0 / p1.scale, ay = a.bbox.y0 / p1.scale;
      const back = { title: 0.07, main: 0.16, stats: 0.2, sub: 0.25 }[a.kind] ?? 0.16;
      const x = Math.max(0, Math.round(ax - W * 0.01)), y = Math.max(0, Math.round(ay - H * back));
      const crop = { x, y, width: Math.min(W - x, Math.round(W * 0.22)), height: Math.min(H - y, Math.round(H * 0.6)) };
      const p2 = await readLines(w, ocr._dbg.cropRGBA(img, crop), 1900, { panel: true });
      const inCrop = (bb) => { const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2; return cx >= crop.x && cx <= crop.x + crop.width && cy >= crop.y && cy <= crop.y + crop.height; };
      words = words.filter((x) => !inCrop(x.bbox));
      for (const l of p2.lines) {
        for (const x of l.words) words.push({ text: x.text, conf: 90, bbox: toImg(x.bbox, p2.scale, crop.x, crop.y) });
        const base = l.words.map((x) => x.text).join(' ');
        if (l.rescued && l.text.length > base.length) {
          const extra = l.text.slice(base.length).trim(); const hh = l.bbox.y1 - l.bbox.y0;
          words.push({ text: extra, conf: 90, bbox: toImg({ x0: l.bbox.x1 + hh, y0: l.bbox.y0, x1: l.bbox.x1 + hh * (1 + extra.length * 0.6), y1: l.bbox.y1 }, p2.scale, crop.x, crop.y) });
        }
      }
    }
    const ph = readDisc({ width: img.width, height: img.height, words }, ctx);
    n++; if (sig(pc) === sig(ph)) same++;
    console.log(`${f.split('/').pop()}  ${img.width}x${img.height}  words ${words.length}\n  PC   : ${sig(pc)}\n  phone: ${sig(ph)}${sig(pc) === sig(ph) ? '  ✓' : '  ✗'}`);
  }
  console.log(`same result: ${same}/${n}`);
  await ocr.terminate();
})();
