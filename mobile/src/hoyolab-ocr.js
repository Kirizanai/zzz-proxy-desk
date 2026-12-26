'use strict';
/*
 * Screenshots of the HoYoLAB app's "Agent Details" page. The page shows the agent (name, stats, W-Engine)
 * and, further down, the six discs as cards in two columns: "<set> [slot]", "Lv. 15", the main stat and the
 * four sub-stats with their "+N" upgrade badges. One screenshot holds several discs, so this reader cuts the
 * picture into cards and runs the PC's disc parser on each card.
 *
 * Works on any number of screenshots of the same page (each disc is read where its title is visible) and on
 * one long "scroll capture" of the whole page.
 */
const P = require('../../app/src/ocr-parse.js');
const { tr } = require('../../app/src/i18n.js');
const { collectLines } = require('./disc-ocr.js');

// Page headings (English and Spanish HoYoLAB), accents removed.
const MARKERS = /agent details|agent stats|obtained effective|detalles del agente|estadisticas del agente|datos del agente|informacion del agente|atributos del agente/;
const W_ENGINE_HEAD = /w-?engine|amplificador|motor w/;
// An icon read as text in front of a stat name: "4$", "©", "@", "€}", "4".
const ICON = /^[^A-Za-zÀ-ɏ]{1,3}$/;

/** Name matcher for a list of { id, name } with Spanish names in `es` ({ [id]: { es } }). */
function buildNameMatcher(list, es) {
  return P.buildAgentMatcher(list, { agents: es || {} });
}

const center = (b) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });
const union = (a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) });

/** Drop icon glyphs read in front of the stat names. */
function stripIcons(line) {
  const words = [...line.words];
  while (words.length > 1 && ICON.test(words[0].text)) words.shift();
  if (words.length === line.words.length) return line;
  return { ...line, text: words.map((w) => w.text).join(' '), words, bbox: words.reduce((a, w) => union(a, w.bbox), { ...words[0].bbox }) };
}

/** Disc titles "<set name> [N]" in one column; the set name may wrap onto the line above. */
function findTitles(lines, matchSet, colX0, colW) {
  const titles = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const ws = l.words;
    let wi = -1, m = null, joinedNext = false;
    for (let k = 0; k < ws.length && wi < 0; k++) {
      const one = ws[k].text.match(P.SLOT_RE);
      if (one) { wi = k; m = one; break; }
      const two = `${ws[k].text}${ws[k + 1]?.text || ''}`.match(P.SLOT_RE);
      if (two && two.index < ws[k].text.length) { wi = k; m = two; joinedNext = true; }
    }
    if (wi < 0) continue;
    const before = ws.slice(0, wi).map((w) => w.text);
    const tail = (joinedNext ? ws[wi].text : ws[wi].text.slice(0, m.index)).replace(/[\[(\{|]+$/, '').trim();
    if (tail) before.push(tail);
    const head = before.join(' ').trim();
    // Other text on the title row (the set logo sits to the right) must not be read as part of the name.
    if (/\d/.test(head)) continue;
    const lh = Math.max(8, l.bbox.y1 - l.bbox.y0);
    const titleX = (ws[0] || ws[wi]).bbox.x0;
    const prev = lines.slice(0, i).reverse().find((p) => p.bbox.y1 <= l.bbox.y0 + lh * 0.3);
    const prevOk = prev && l.bbox.y0 - prev.bbox.y0 <= lh * 2.2 && !/\d/.test(prev.text) && Math.abs(prev.bbox.x0 - titleX) < colW * 0.12;
    const prevText = prevOk ? prev.words.filter((w) => w.bbox.x0 < titleX + colW * 0.5).map((w) => w.text).join(' ') : '';
    let set = null, usedPrev = false;
    const both = prevText ? matchSet(`${prevText} ${head}`) : null;
    const alone = head ? matchSet(head) : null;
    if (both && both.score >= 0.75 && (!alone || both.score >= alone.score)) { set = both.set; usedPrev = true; }
    else if (alone && alone.score >= 0.8) set = alone.set;
    // A slot marker with no set name in a short line can still be a title (unknown or new set).
    if (!set && (before.length > 5 || !head)) continue;
    const box = usedPrev ? union(prev.bbox, l.bbox) : l.bbox;
    titles.push({ slot: P.slotOf(m), set, bbox: box, lines: usedPrev ? [prev, l] : [l], matched: !!set });
  }
  return titles;
}

const LEVEL = /\b(?:lv|nv|niv|v|w)\s*\.?\s*\d{1,2}\b/;
const SLOT_NO = (slot) => Number(slot.slice(-1));

/**
 * A card whose "[N]" was not read: its set name sits on a line of its own with the "Lv. 15" row under it, or
 * beside a card of the other column. Left cards hold the odd slots and right cards the even ones, row by row.
 */
function addUnmarkedTitles(cols, matchSet) {
  cols.forEach((c, ci) => {
    const used = new Set(c.titles.flatMap((x) => x.lines));
    const other = cols[1 - ci];
    for (let i = 0; i < c.lines.length; i++) {
      const l = c.lines[i];
      if (used.has(l) || /\d/.test(l.text) || l.words.length > 5) continue;
      const s = matchSet(l.text);
      if (!s || s.score < 0.9) continue;
      const lh = Math.max(8, l.bbox.y1 - l.bbox.y0);
      const near = (t) => Math.abs(t.bbox.y0 - l.bbox.y0) < lh * 2.5;
      const sib = other.titles.find(near);
      const levelBelow = c.lines.slice(i + 1, i + 4).some((n) => n.bbox.y0 - l.bbox.y1 < lh * 3 && LEVEL.test(P.norm(n.text)));
      if (!sib && !levelBelow) continue;
      let n = null;
      if (sib) n = SLOT_NO(sib.slot) + (ci === 1 ? 1 : -1);
      else {
        // Count cards between this one and a known title in the same column (two slots per row).
        const known = [...c.titles].sort((a, b) => a.bbox.y0 - b.bbox.y0);
        const above = known.filter((t) => t.bbox.y0 < l.bbox.y0).pop();
        const below = known.find((t) => t.bbox.y0 > l.bbox.y0);
        if (above) n = SLOT_NO(above.slot) + 2;
        else if (below) n = SLOT_NO(below.slot) - 2;
      }
      if (!n || n < 1 || n > 6 || (n % 2 === 1) !== (ci === 0) || c.titles.some((t) => SLOT_NO(t.slot) === n)) continue;
      c.titles.push({ slot: `Drive${n}`, set: s.set, bbox: l.bbox, lines: [l], matched: true, guessed: true });
    }
  });
}

/**
 * A sub-stat row whose name was not read ("Oa +2 14.4%"): the value and the "+N" badge usually leave one
 * possible stat once the disc's other stats are taken out.
 */
function guessSub(line, taken) {
  const t = line.text.replace(/\s+/g, ' ');
  const v = t.match(/(\d+(?:[.,]\d)?)\s*(%?)\s*$/);
  if (!v || LEVEL.test(P.norm(t))) return null;
  const value = parseFloat(v[1].replace(',', '.'));
  const badge = t.match(/\+\s?([1-5])\b/);
  const rolls = badge ? Number(badge[1]) + 1 : 1;
  const types = v[2] ? ['HP%', 'ATK%', 'DEF%', 'CRIT_Rate', 'CRIT_DMG'] : ['HP', 'ATK', 'DEF', 'PEN', 'Anomaly_Proficiency'];
  const fits = types.filter((ty) => !taken.has(ty) && Math.abs(value - P.ROLL[ty] * rolls) < 0.05 + P.ROLL[ty] * 0.01);
  return fits.length === 1 ? { type: fits[0], value: Math.round(P.ROLL[fits[0]] * rolls * 10) / 10, rolls } : null;
}

/**
 * page = { width, height, words:[{text,bbox,conf}] } in image pixels; ctx = { matchSet, matchAgent, matchWEngine, lang }.
 * Returns null when this is not a HoYoLAB agent page, else
 * { agentId, wEngineId, discs:[result like readDisc's, plus `partial` when sub-stats are cut off] }.
 */
function readHoyolab(page, ctx) {
  const t0 = Date.now();
  const W = page.width, H = page.height;
  if (!W || !H || !page.words?.length) return null;
  const words = page.words.filter((w) => w.text && w.text.trim()).map((w) => ({ ...w, text: w.text.trim() }));
  const allText = P.norm(collectLines(words, W).map((l) => l.text).join(' '));
  const marked = MARKERS.test(allText);

  // Two columns of disc cards, split down the middle.
  const half = W / 2;
  const cols = [
    { x0: 0, x1: half, words: words.filter((w) => center(w.bbox).x < half) },
    { x0: half, x1: W, words: words.filter((w) => center(w.bbox).x >= half) },
  ];
  for (const c of cols) {
    c.lines = collectLines(c.words, c.x1 - c.x0, 10);
    c.titles = findTitles(c.lines, ctx.matchSet, c.x0, c.x1 - c.x0);
  }
  const matched = new Set(cols.flatMap((c) => c.titles.filter((x) => x.matched).map((x) => x.slot)));
  const grid = matched.size >= 2 || (marked && matched.size >= 1);
  if (grid) addUnmarkedTitles(cols, ctx.matchSet);

  // Above the cards: agent name and W-Engine (only when the page shows them).
  const topY = grid ? Math.min(...cols.flatMap((c) => c.titles.map((x) => x.bbox.y0))) : H;
  const top = collectLines(words.filter((w) => center(w.bbox).y < topY), W);
  const topText = top.map((l) => l.text).join(' ');
  const agentId = ctx.matchAgent ? ctx.matchAgent(topText) : null;
  let wEngineId = null;
  if (ctx.matchWEngine) {
    const hi = top.findIndex((l) => W_ENGINE_HEAD.test(P.norm(l.text)));
    if (hi >= 0) for (const l of top.slice(hi, hi + 4)) { wEngineId = ctx.matchWEngine(l.text); if (wEngineId) break; }
    if (!wEngineId && marked) wEngineId = ctx.matchWEngine(topText);
  }
  if (!grid && !(marked && (agentId || wEngineId))) return null;

  const discs = [];
  if (grid) {
    // Card height: the distance between two titles of a column (a row of cards), else about one card width.
    const gaps = cols.flatMap((c) => {
      const ys = c.titles.map((x) => x.bbox.y0).sort((a, b) => a - b);
      return ys.slice(1).map((y, i) => y - ys[i]).filter((d) => d > (c.x1 - c.x0) * 0.6);
    }).sort((a, b) => a - b);
    const pitch = gaps.length ? gaps[0] : half * 1.15;
    for (const c of cols) {
      const ts = [...c.titles].sort((a, b) => a.bbox.y0 - b.bbox.y0);
      ts.forEach((ti, k) => {
        const y0 = ti.bbox.y0 - 2;
        // The last card ends one card height down, not at the bottom of a long capture (set effects follow).
        const y1 = Math.min(k + 1 < ts.length ? ts[k + 1].bbox.y0 - 2 : H, y0 + pitch);
        const titleLines = new Set(ti.lines);
        const body = c.lines.filter((l) => !titleLines.has(l) && center(l.bbox).y >= y0 && center(l.bbox).y < y1).map(stripIcons);
        const synthetic = { text: `${ti.set || '?'} [${ti.slot.slice(-1)}]`, bbox: ti.bbox, words: [{ text: `${ti.set || '?'}`, bbox: ti.bbox }], confidence: 90 };
        // Discs 1-3 always have the same main stat (flat HP, ATK, DEF). If its row was not read, the first
        // sub-stat must not take its place.
        const fixed = { Drive1: 'HP', Drive2: 'ATK', Drive3: 'DEF' }[ti.slot];
        if (fixed) {
          const first = body.map((l) => P.parseStatLine(l.text)).find(Boolean);
          if (first && (first.family !== fixed || first.percent)) {
            const v = P.MAIN_MAX[ti.slot][fixed];
            body.unshift({ text: `${fixed} ${v}`, bbox: { ...ti.bbox, y0: ti.bbox.y1 + 1, y1: ti.bbox.y1 + 2 }, words: [{ text: `${fixed} ${v}`, bbox: ti.bbox }], confidence: 50 });
          }
        }
        const r = P.parseDiscPanel([synthetic, ...body], { ...ctx, matchAgent: null, cropped: true });
        if (!r.ok) { discs.push({ ok: false, slot: ti.slot, error: r.error }); return; }
        r.slot = ti.slot; r.disc.slot = ti.slot;
        if (r.disc.subStats.length < 4) {
          // Rows under the main stat that the parser could not name.
          const before = r.disc.subStats.length;
          const mainAt = body.findIndex((l) => P.parseStatLine(l.text));
          const taken = new Set([r.disc.mainStat.type, ...r.disc.subStats.map((x) => x.type)]);
          for (const l of body.slice(mainAt + 1)) {
            if (r.disc.subStats.length >= 4 || P.parseStatLine(l.text)) continue;
            const g = guessSub(l, taken);
            if (!g) continue;
            taken.add(g.type);
            r.disc.subStats.push(g);
            r.warnings.push(tr(ctx.lang, 'ocr.subGuessed', tr(ctx.lang, `stat.${g.type}`), g.value));
          }
          if (before < 3 && r.disc.subStats.length >= 3) r.warnings = r.warnings.filter((w) => w !== tr(ctx.lang, 'ocr.fewSubs', before));
        }
        if (ti.set) r.disc.set = ti.set;
        r.agentId = agentId || null;
        // A card cut off by the bottom of the picture misses its last sub-stats.
        r.partial = r.disc.subStats.length < 4;
        // Thumbnail: the whole card, down to its last row of text.
        const lastY = Math.max(ti.bbox.y1, ...body.map((l) => l.bbox.y1));
        r.region = { x0: c.x0, y0, x1: c.x1, y1: Math.min(y1, lastY + (ti.bbox.y1 - ti.bbox.y0)) };
        r.ms = Date.now() - t0;
        discs.push(r);
      });
    }
    const order = { Drive1: 1, Drive2: 2, Drive3: 3, Drive4: 4, Drive5: 5, Drive6: 6 };
    discs.sort((a, b) => order[a.slot] - order[b.slot]);
  }
  return { kind: 'hoyolab', agentId: agentId || null, wEngineId: wEngineId || null, discs, ms: Date.now() - t0, error: discs.length || agentId ? null : tr(ctx.lang, 'ocr.noStats') };
}

module.exports = { readHoyolab, buildNameMatcher };
