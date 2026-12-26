'use strict';
const { tr } = require('./i18n');
/**
 * OCR of a ZZZ disc screenshot: raw RGBA -> preprocessed PNG -> tesseract.js
 * (eng+spa, bundled offline) -> lines with bboxes -> ocr-parse.
 */
const path = require('path');
const { PNG } = require('pngjs');
const { createWorker, PSM } = require('tesseract.js');
const { parseDiscPanel, findAnchor } = require('./ocr-parse');

let workerPromise = null;
let opts = { langPath: path.join(__dirname, '..', 'tessdata'), cachePath: null };
function configure(o) { opts = { ...opts, ...o }; }

function getWorker() {
  if (!workerPromise) {
    workerPromise = createWorker(['eng', 'spa'], 1, {
      langPath: opts.langPath, gzip: true, cacheMethod: 'none',
      ...(opts.cachePath ? { cachePath: opts.cachePath } : {}),
    }).then(async (w) => { await w.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT, preserve_interword_spaces: '1' }); return w; });
  }
  return workerPromise;
}

/** RGBA {width,height,data} -> grayscale, inverted, rescaled PNG buffer. */
function preprocess(img, targetWidth = 2880) {
  const { width: W, height: H, data } = img;
  // Full screens go to ~2900px wide (4K -> 0.75, 1080p -> 1.5); a cropped panel is enlarged up to 3x.
  const scale = Math.max(0.5, Math.min(3, targetWidth / W));
  const w = Math.round(W * scale), h = Math.round(H * scale);
  const out = new PNG({ width: w, height: h, colorType: 0 });
  const gray = new Uint8Array(W * H);
  for (let i = 0, p = 0; i < W * H; i++, p += 4) gray[i] = Math.max(data[p], data[p + 1], data[p + 2]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // bilinear sample
      const fx = Math.min(W - 1.001, (x + 0.5) / scale - 0.5), fy = Math.min(H - 1.001, (y + 0.5) / scale - 0.5);
      const x0 = Math.max(0, Math.floor(fx)), y0 = Math.max(0, Math.floor(fy));
      const ax = Math.max(0, fx - x0), ay = Math.max(0, fy - y0);
      const i = y0 * W + x0;
      const v = (gray[i] * (1 - ax) + gray[i + 1] * ax) * (1 - ay) + (gray[i + W] * (1 - ax) + gray[i + W + 1] * ax) * ay;
      // invert (game UI = light text on dark) and stretch contrast
      let t = 255 - Math.round(v);
      t = t < 40 ? 0 : t > 215 ? 255 : Math.round((t - 40) * 255 / 175);
      const o = (y * w + x) << 2;
      out.data[o] = out.data[o + 1] = out.data[o + 2] = t; out.data[o + 3] = 255;
    }
  }
  return { png: PNG.sync.write(out, { colorType: 0 }), scale };
}

/**
 * Rebuild visual rows from words. The game right-aligns values far from their
 * labels, so tesseract often returns "CRIT Rate" and "7.2%" as separate lines;
 * we join words that share a baseline unless the horizontal gap is huge
 * (which means a different panel, e.g. the agent stats on the left).
 */
function collectLines(data, imgWidth, maxGapFrac = 0.22) {
  const words = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) for (const w of l.words || []) {
    const t = (w.text || '').trim();
    if (t) words.push({ text: t, bbox: w.bbox, conf: w.confidence });
  }
  words.sort((a, b) => (a.bbox.y0 + a.bbox.y1) - (b.bbox.y0 + b.bbox.y1));
  const hs = words.map((w) => w.bbox.y1 - w.bbox.y0).sort((a, b) => a - b);
  const medH = hs[Math.floor(hs.length / 2)] || 20;
  const rows = [];
  for (const w of words) {
    const cy = (w.bbox.y0 + w.bbox.y1) / 2, h = Math.min(w.bbox.y1 - w.bbox.y0, medH * 1.6);
    const row = rows.find((r) => Math.abs(r.cy - cy) < Math.min(r.h, h) * 0.6);
    if (row) { row.words.push(w); row.cy = (row.cy * (row.words.length - 1) + cy) / row.words.length; row.h = Math.max(row.h, h); }
    else rows.push({ cy, h, words: [w] });
  }
  const maxGap = imgWidth * maxGapFrac;
  const lines = [];
  for (const r of rows) {
    r.words.sort((a, b) => a.bbox.x0 - b.bbox.x0);
    let seg = null;
    for (const w of r.words) {
      if (seg && w.bbox.x0 - seg.bbox.x1 <= maxGap) {
        seg.text += ' ' + w.text; seg.bbox = { x0: seg.bbox.x0, y0: Math.min(seg.bbox.y0, w.bbox.y0), x1: w.bbox.x1, y1: Math.max(seg.bbox.y1, w.bbox.y1) };
        seg.conf.push(w.conf); seg.words.push({ text: w.text, bbox: w.bbox });
      } else {
        if (seg) lines.push(seg);
        seg = { text: w.text, bbox: { ...w.bbox }, conf: [w.conf], words: [{ text: w.text, bbox: w.bbox }] };
      }
    }
    if (seg) lines.push(seg);
  }
  return lines.map((l) => ({ text: l.text, bbox: l.bbox, words: l.words, confidence: l.conf.reduce((a, b) => a + b, 0) / l.conf.length }));
}

/**
 * Tesseract tends to drop lone single digits ("PEN   9"). For every row that has
 * a stat label but no number, re-read the strip to its right as a single line
 * with a digits-only whitelist.
 */
async function rescueValues(worker, png, lines, width, height, toEdge = false) {
  const { classifyLabel, parseStatLine } = require('./ocr-parse');
  // rows with a stat name but no readable value ("PEN", "DEF +2" where "45" was missed)
  const targets = lines.filter((l) => classifyLabel(l.text.replace(/[+]\s?\d.*$/, '')) && !parseStatLine(l.text));
  if (!targets.length) return;
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE, tessedit_char_whitelist: '0123456789.,%+' });
  try {
    for (const l of targets) {
      const h = l.bbox.y1 - l.bbox.y0;
      const left = Math.round(l.bbox.x1 + h * 0.3);
      const top = Math.max(0, Math.round(l.bbox.y0 - h * 0.35));
      const rect = { left, top, width: Math.max(10, toEdge ? width - left : Math.min(width - left, Math.round(width * 0.32))), height: Math.min(height - top, Math.round(h * 1.7)) };
      if (rect.width < 10 || rect.height < 5) continue;
      const { data } = await worker.recognize(png, { rectangle: rect });
      const v = (data.text || '').replace(/\s+/g, ' ').trim();
      const tryText = `${l.text} ${v.replace(/^\+\s?\d\s+/, '')}`;
      if (/\d/.test(v) && parseStatLine(tryText)) { l.text = tryText; l.rescued = true; }
    }
  } finally {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT, tessedit_char_whitelist: '' });
  }
}

async function readLines(worker, img, targetWidth, { rescue = true, panel = false } = {}) {
  const { png, scale } = preprocess(img, targetWidth);
  const { data } = await worker.recognize(png, {}, { blocks: true, text: true });
  // In the panel crop every row is "label … value", so never split a row.
  const lines = collectLines(data, img.width * scale, panel ? 10 : 0.22);
  if (rescue) await rescueValues(worker, png, lines, Math.round(img.width * scale), Math.round(img.height * scale), panel);
  return { lines, scale, png };
}

function cropRGBA(img, r) {
  const out = Buffer.alloc(r.width * r.height * 4);
  for (let y = 0; y < r.height; y++) img.data.copy(out, y * r.width * 4, ((r.y + y) * img.width + r.x) * 4, ((r.y + y) * img.width + r.x + r.width) * 4);
  return { width: r.width, height: r.height, data: out };
}

async function recognizeRGBA(img, ctx) {
  const t0 = Date.now();
  const worker = await getWorker();
  // Pass 1: whole screen, only to find the disc detail panel.
  const p1 = await readLines(worker, img, 2400, { rescue: false });
  const anchor = findAnchor(p1.lines, ctx.matchSet);
  let result = null;
  if (anchor) {
    // Pass 2: just the panel (title, level, main stat, 4 sub-stats), enlarged.
    const W = img.width, H = img.height;
    const ax = anchor.bbox.x0 / p1.scale, ay = anchor.bbox.y0 / p1.scale;
    const x = Math.max(0, Math.round(ax - W * 0.01));
    const back = { title: 0.07, main: 0.16, stats: 0.2, sub: 0.25 }[anchor.kind] ?? 0.16;
    const y = Math.max(0, Math.round(ay - H * back));
    const crop = { x, y, width: Math.min(W - x, Math.round(W * 0.22)), height: Math.min(H - y, Math.round(H * 0.6)) };
    const sub = cropRGBA(img, crop);
    const p2 = await readLines(worker, sub, 1900, { panel: true });
    result = parseDiscPanel(p2.lines, { ...ctx, cropped: true });
    if (result.ok) {
      const r = result.region || { x0: 0, y0: 0, x1: crop.width * p2.scale, y1: crop.height * p2.scale };
      result.region = { x0: crop.x + r.x0 / p2.scale, y0: crop.y + r.y0 / p2.scale, x1: crop.x + r.x1 / p2.scale, y1: crop.y + r.y1 / p2.scale };
      // agent names live outside the panel
      if (!result.agentId && ctx.matchAgent) result.agentId = ctx.matchAgent(p1.lines.map((l) => l.text).join(' '));
    }
  }
  if (!result || !result.ok) {
    await rescueValues(worker, p1.png, p1.lines, Math.round(img.width * p1.scale), Math.round(img.height * p1.scale));
    const fallback = parseDiscPanel(p1.lines, ctx);
    if (fallback.ok || !result) {
      result = fallback;
      if (result.region) { const r = result.region; result.region = { x0: r.x0 / p1.scale, y0: r.y0 / p1.scale, x1: r.x1 / p1.scale, y1: r.y1 / p1.scale }; }
    }
  }
  // Found only by a column of stat names (or nothing) and no disc name read: it is another screen
  // (agent stats, inventory…), not a disc detail panel.
  if (result.ok && (!anchor || anchor.kind === 'stats') && (!result.disc?.set || result.disc.set === 'Unknown')) result = { ok: false, error: tr(ctx.lang, 'ocr.noStats') };
  const lines = p1.lines;
  result.ms = Date.now() - t0;
  result.lines = lines.length;
  return result;
}

function decodePNG(buf) { const p = PNG.sync.read(buf); return { width: p.width, height: p.height, data: p.data }; }

async function terminate() { if (workerPromise) { const w = await workerPromise; await w.terminate(); workerPromise = null; } }

module.exports = { configure, recognizeRGBA, decodePNG, preprocess, collectLines, terminate, _dbg: { readLines: (...a) => readLines(...a), cropRGBA, getWorker: () => getWorker() } };
