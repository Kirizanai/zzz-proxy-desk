'use strict';
/*
 * Disc screenshot reading for the Android app. The phone's text recognizer (ML Kit) returns words with
 * their boxes; this file turns them into the same rows the PC builds from Tesseract and runs the PC's
 * disc parser on them (find the detail panel, keep only the panel, parse title/main stat/sub-stats).
 */
const P = require('../../app/src/ocr-parse.js');
const { tr } = require('../../app/src/i18n.js');

/** Words [{text,bbox,conf}] in image pixels, scaled by `scale`. */
function scaleWords(words, scale, dx = 0, dy = 0) {
  return words.map((w) => ({
    text: w.text, conf: w.conf,
    bbox: { x0: (w.bbox.x0 - dx) * scale, y0: (w.bbox.y0 - dy) * scale, x1: (w.bbox.x1 - dx) * scale, y1: (w.bbox.y1 - dy) * scale },
  }));
}

/**
 * Rebuild visual rows from words (same rule as the PC): words that share a baseline join into one line
 * unless the horizontal gap is huge, which means another panel.
 */
function collectLines(wordsIn, imgWidth, maxGapFrac = 0.22) {
  const words = wordsIn.filter((w) => w.text && w.text.trim()).map((w) => ({ ...w, text: w.text.trim() }));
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
        seg.text += ' ' + w.text;
        seg.bbox = { x0: seg.bbox.x0, y0: Math.min(seg.bbox.y0, w.bbox.y0), x1: w.bbox.x1, y1: Math.max(seg.bbox.y1, w.bbox.y1) };
        seg.conf.push(w.conf); seg.words.push({ text: w.text, bbox: w.bbox });
      } else {
        if (seg) lines.push(seg);
        seg = { text: w.text, bbox: { ...w.bbox }, conf: [w.conf], words: [{ text: w.text, bbox: w.bbox }] };
      }
    }
    if (seg) lines.push(seg);
  }
  return lines.map((l) => ({ text: l.text, bbox: l.bbox, words: l.words, confidence: l.conf.reduce((a, b) => a + (b ?? 90), 0) / l.conf.length }));
}

/**
 * page = { width, height, words:[{text,bbox:{x0,y0,x1,y1},conf}] } in image pixels.
 * ctx = { matchSet, matchAgent, lang } (same as the PC).
 * Returns the PC result shape: { ok, slot, disc, agentId, warnings, region, error }.
 */
function readDisc(page, ctx) {
  const t0 = Date.now();
  const W = page.width, H = page.height;
  if (!W || !H || !page.words?.length) return { ok: false, error: tr(ctx.lang, 'ocr.noStats'), ms: 0 };
  // Pass 1: whole picture at the PC's working width, only to find the disc detail panel.
  const s1 = 2400 / W;
  const lines1 = collectLines(scaleWords(page.words, s1), W * s1);
  const anchor = P.findAnchor(lines1, ctx.matchSet);
  let result = null;
  if (anchor) {
    // Pass 2: only the words inside the panel, at the PC's panel scale; every row is "label … value".
    const ax = anchor.bbox.x0 / s1, ay = anchor.bbox.y0 / s1;
    const back = { title: 0.07, main: 0.16, stats: 0.2, sub: 0.25 }[anchor.kind] ?? 0.16;
    // Phone screens are wider than 16:9, so the panel takes a bigger share of the height than of the width.
    const wide = W / H > 1.9;
    const x = Math.max(0, Math.round(ax - W * 0.01));
    const y = Math.max(0, Math.round(ay - H * back));
    const crop = { x, y, width: Math.min(W - x, Math.round(W * (wide ? 0.26 : 0.22))), height: Math.min(H - y, Math.round(H * (wide ? 0.7 : 0.6))) };
    const inside = page.words.filter((w) => {
      const cx = (w.bbox.x0 + w.bbox.x1) / 2, cy = (w.bbox.y0 + w.bbox.y1) / 2;
      return cx >= crop.x && cx <= crop.x + crop.width && cy >= crop.y && cy <= crop.y + crop.height;
    });
    const s2 = 1900 / crop.width;
    const lines2 = collectLines(scaleWords(inside, s2, crop.x, crop.y), crop.width * s2, 10);
    result = P.parseDiscPanel(lines2, { ...ctx, cropped: true });
    if (result.ok) {
      const r = result.region || { x0: 0, y0: 0, x1: crop.width * s2, y1: crop.height * s2 };
      result.region = { x0: crop.x + r.x0 / s2, y0: crop.y + r.y0 / s2, x1: crop.x + r.x1 / s2, y1: crop.y + r.y1 / s2 };
      if (!result.agentId && ctx.matchAgent) result.agentId = ctx.matchAgent(lines1.map((l) => l.text).join(' '));
    }
  }
  if (!result || !result.ok) {
    const fallback = P.parseDiscPanel(lines1, ctx);
    if (fallback.ok || !result) {
      result = fallback;
      if (result.region) { const r = result.region; result.region = { x0: r.x0 / s1, y0: r.y0 / s1, x1: r.x1 / s1, y1: r.y1 / s1 }; }
    }
  }
  // Found only by a column of stat names (or nothing) and no disc name: another screen, not a disc.
  if (result.ok && (!anchor || anchor.kind === 'stats') && (!result.disc?.set || result.disc.set === 'Unknown')) result = { ok: false, error: tr(ctx.lang, 'ocr.noStats') };
  result.ms = Date.now() - t0;
  result.lines = lines1.length;
  return result;
}

module.exports = { readDisc, collectLines, scaleWords };
