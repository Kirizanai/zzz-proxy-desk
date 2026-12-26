// Builds what the Android side would send for a screenshot: picture size, words with boxes, small JPEG.
// (Words come from Tesseract here; on the phone they come from ML Kit.)
const fs = require('fs');
const { PNG } = require('../../app/node_modules/pngjs');
const ocr = require('../../app/src/ocr.js');
const P = require('../../app/src/ocr-parse.js');
const locale = require('../../app/data/assets/data/locale.json');
ocr.configure({ langPath: require('path').join(__dirname, '../../app/tessdata') });
(async () => {
  const { readLines, getWorker, cropRGBA } = ocr._dbg;
  const w = await getWorker();
  const out = {};
  for (const f of process.argv.slice(3)) {
    const img = ocr.decodePNG(fs.readFileSync(f));
    const p1 = await readLines(w, img, 2400, { rescue: false });
    const toImg = (bb, sc, dx = 0, dy = 0) => [dx + bb.x0 / sc, dy + bb.y0 / sc, dx + bb.x1 / sc, dy + bb.y1 / sc].map(Math.round);
    let words = p1.lines.flatMap((l) => l.words.map((x) => [x.text, ...toImg(x.bbox, p1.scale), 90]));
    const a = P.findAnchor(p1.lines, P.buildSetMatcher(locale));
    if (a) {
      const W = img.width, H = img.height, ax = a.bbox.x0 / p1.scale, ay = a.bbox.y0 / p1.scale;
      const back = { title: 0.07, main: 0.16, stats: 0.2, sub: 0.25 }[a.kind] ?? 0.16;
      const x = Math.max(0, Math.round(ax - W * 0.01)), y = Math.max(0, Math.round(ay - H * back));
      const crop = { x, y, width: Math.min(W - x, Math.round(W * 0.22)), height: Math.min(H - y, Math.round(H * 0.6)) };
      const p2 = await readLines(w, cropRGBA(img, crop), 1900, { panel: true });
      const inC = (q) => { const cx = (q[1] + q[3]) / 2, cy = (q[2] + q[4]) / 2; return cx >= crop.x && cx <= crop.x + crop.width && cy >= crop.y && cy <= crop.y + crop.height; };
      words = words.filter((q) => !inC(q));
      for (const l of p2.lines) {
        for (const x of l.words) words.push([x.text, ...toImg(x.bbox, p2.scale, crop.x, crop.y), 90]);
        const base = l.words.map((x) => x.text).join(' ');
        if (l.rescued && l.text.length > base.length) { const e = l.text.slice(base.length).trim(), hh = l.bbox.y1 - l.bbox.y0; words.push([e, ...toImg({ x0: l.bbox.x1 + hh, y0: l.bbox.y0, x1: l.bbox.x1 + hh * (1 + e.length * 0.6), y1: l.bbox.y1 }, p2.scale, crop.x, crop.y), 90]); }
      }
    }
    // reduced picture (nearest neighbour, 1280 wide) like the phone sends
    const tw = 1280, th = Math.round(img.height * tw / img.width), small = new PNG({ width: tw, height: th });
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const sx = Math.floor(x * img.width / tw), sy = Math.floor(y * img.height / th); img.data.copy(small.data, (y * tw + x) * 4, (sy * img.width + sx) * 4, (sy * img.width + sx) * 4 + 4); }
    out[f.split('/').pop()] = { width: img.width, height: img.height, words, ms: 900, thumb: 'data:image/png;base64,' + PNG.sync.write(small).toString('base64') };
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(out));
  await ocr.terminate();
  console.log('pages', Object.keys(out).length);
})();
