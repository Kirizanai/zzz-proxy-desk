'use strict';
const { tr } = require('./i18n');
/**
 * Turns OCR'd lines of a ZZZ drive-disc detail panel (EN or ES game UI) into
 * the upstream Disc model. Pure functions: no OCR, no Electron — testable.
 *
 * Input lines: [{ text, bbox: { x0, y0, x1, y1 }, confidence }]
 */

const ROLL = {
  CRIT_Rate: 2.4, CRIT_DMG: 4.8, 'ATK%': 3, 'HP%': 3, 'DEF%': 4.8,
  ATK: 19, HP: 112, DEF: 15, PEN: 9, Anomaly_Proficiency: 9,
};
const MAIN_MAX = {
  Drive1: { HP: 2200 }, Drive2: { ATK: 316 }, Drive3: { DEF: 184 },
  Drive4: { 'HP%': 30, 'ATK%': 30, 'DEF%': 48, CRIT_Rate: 24, CRIT_DMG: 48, Anomaly_Proficiency: 92 },
  Drive5: { 'HP%': 30, 'ATK%': 30, 'DEF%': 48, PEN_Ratio: 24, Element_DMG: 30 },
  Drive6: { 'HP%': 30, 'ATK%': 30, 'DEF%': 48, Anomaly_Mastery: 30, Energy_Regen: 60, Impact: 18 },
};
const SUB_TYPES = ['HP', 'HP%', 'ATK', 'ATK%', 'DEF', 'DEF%', 'CRIT_Rate', 'CRIT_DMG', 'Anomaly_Proficiency', 'PEN'];

function norm(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/ /g, ' ')
    .toLowerCase();
}

/** Canonical labels used for fuzzy fallback when keyword rules miss (OCR typos). */
const LABELS = [
  ['crit rate', 'CRIT'], ['probabilidad de critico', 'CRIT'], ['prob de critico', 'CRIT'],
  ['crit dmg', 'CDMG'], ['dano critico', 'CDMG'],
  ['pen ratio', 'PENR'], ['tasa de perforacion', 'PENR'],
  ['pen', 'PEN'], ['perforacion', 'PEN'],
  ['anomaly proficiency', 'AP'], ['maestria de anomalia', 'AP'],
  ['anomaly mastery', 'AM'], ['tasa de anomalia', 'AM'],
  ['energy regen', 'ER'], ['recuperacion de energia', 'ER'],
  ['impact', 'IMP'], ['impacto', 'IMP'],
  ['atk', 'ATK'], ['ataque', 'ATK'],
  ['def', 'DEF'], ['defensa', 'DEF'],
  ['hp', 'HP'], ['pv', 'HP'],
  ['dmg bonus', 'ELEM'], ['bono de dano', 'ELEM'],
];

function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/** Label text (before the numbers) -> stat family, or null. */
function classifyLabel(rawLabel) {
  const l = norm(rawLabel).replace(/[^a-z% ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!l) return null;
  const has = (...w) => w.some((x) => l.includes(x));
  const tok = new Set(l.split(' '));
  if (has('crit', 'critico', 'crltico', 'crlt')) {
    if (has('rate', 'prob', 'rat')) return 'CRIT';
    if (has('dmg', 'dano', 'damage')) return 'CDMG';
  }
  if (has('dmg bonus', 'bono de dano', 'bono dano', 'dmg bon')) return 'ELEM';
  if (has('anomaly prof', 'maestria', 'proficiency')) return 'AP';
  if (has('anomaly mast', 'tasa de anomal', 'mastery')) return 'AM';
  if (has('pen ratio', 'tasa de perfor', 'ratio')) return 'PENR';
  if (tok.has('pen') || has('perforacion', 'perforac')) return 'PEN';
  if (has('energy', 'energia', 'regen')) return 'ER';
  if (has('impact', 'impacto')) return 'IMP';
  if (tok.has('atk') || has('ataque')) return 'ATK';
  if (tok.has('def') || has('defensa')) return 'DEF';
  // "PV" is often read as PY / PW / P\/ in the Spanish client
  if (tok.has('hp') || tok.has('pv') || tok.has('py') || tok.has('pw') || /^p ?v$/.test(l)) return 'HP';
  // Fuzzy fallback for OCR noise ("CRlT Rote", "Ataquc")
  let best = null, bestScore = 0;
  for (const [lab, fam] of LABELS) {
    const d = lev(l, lab);
    const score = 1 - d / Math.max(l.length, lab.length);
    if (score > bestScore) { bestScore = score; best = fam; }
  }
  return bestScore >= 0.72 ? best : null;
}

/** "2,200" -> 2200 ; "9,6" -> 9.6 ; "9.6" -> 9.6 */
function parseNum(s) {
  let t = s.replace(/[oO]/g, '0').replace(/\s/g, '');
  if (/^\d{1,3}[.,]\d{3}$/.test(t)) return parseFloat(t.replace(/[.,]/, ''));
  return parseFloat(t.replace(',', '.'));
}

/**
 * Parse one OCR line into { family, value, percent, upgrades } or null.
 * Accepts "CRIT Rate +2 7.2%", "ATK 6%", "Daño Crítico 14,4 %", "HP 2,200".
 */
function parseStatLine(text) {
  const t = String(text).replace(/[|]/g, ' ').replace(/\s+/g, ' ').trim();
  const firstDigit = t.search(/[+]?\d/);
  if (firstDigit <= 0) return null;
  const family = classifyLabel(t.slice(0, firstDigit));
  if (!family) return null;
  const rest = t.slice(firstDigit);
  let upgrades = null;
  const up = rest.match(/^\+\s?([1-5])\b/);
  let valuePart = rest;
  if (up) { upgrades = parseInt(up[1], 10); valuePart = rest.slice(up[0].length); }
  const nums = [...valuePart.matchAll(/(\d[\d.,]*)\s*(%?)/g)];
  if (!nums.length) return null;
  const last = nums[nums.length - 1];
  const value = parseNum(last[1]);
  if (!isFinite(value)) return null;
  const percent = last[2] === '%' || /%/.test(valuePart);
  return { family, value, percent, upgrades, text: t };
}

function fitRolls(type, value) {
  const r = ROLL[type];
  if (!r) return null;
  const n = value / r;
  const rolls = Math.round(n);
  return { rolls, err: Math.abs(n - rolls) / Math.max(1, rolls) };
}

/** Resolve a substat family + value into a concrete SubStatType with rolls. */
function resolveSub(p) {
  const direct = { CRIT: 'CRIT_Rate', CDMG: 'CRIT_DMG', AP: 'Anomaly_Proficiency', PEN: 'PEN' }[p.family];
  let candidates;
  if (direct) candidates = [direct];
  else if (['ATK', 'HP', 'DEF'].includes(p.family)) {
    const pct = `${p.family}%`;
    if (p.percent || !Number.isInteger(p.value)) candidates = [pct];
    else candidates = [p.family, pct];
  } else return null; // PEN Ratio / Impact / ER / AM / Elem cannot be substats
  let best = null;
  // OCR sometimes loses the decimal point ("7.2%" -> "72"): also try /10.
  // ...or reads one stray digit ("9,6%" -> "92,6%"): also try dropping one digit.
  const reads = [{ v: p.value, pen: 0 }];
  if (p.value >= 10 && Number.isInteger(p.value)) reads.push({ v: p.value / 10, pen: 0.02 });
  const digits = String(p.value);
  for (let i = 0; i < digits.length; i++) {
    if (!/\d/.test(digits[i])) continue;
    const v = parseFloat(digits.slice(0, i) + digits.slice(i + 1));
    if (isFinite(v) && v > 0) reads.push({ v, pen: 0.04 });
  }
  for (const type of candidates) {
    for (const { v, pen } of reads) {
      const f = fitRolls(type, v);
      if (!f || f.rolls < 1 || f.rolls > 6) continue;
      if (!best || f.err + pen < best.err) best = { type, ...f, err: f.err + pen };
    }
  }
  if (!best) {
    const type = candidates[0];
    const rolls = Math.max(1, Math.min(6, Math.round(p.value / ROLL[type]) || 1));
    best = { type, rolls, err: 1 };
  }
  // Snap to the exact static roll value (ZZZ rolls are fixed), keep confidence.
  const value = Math.round(ROLL[best.type] * best.rolls * 10) / 10;
  const markerRolls = p.upgrades != null ? p.upgrades + 1 : null;
  return {
    type: best.type, value, rolls: best.rolls, read: p.value,
    confident: best.err < 0.03 && (markerRolls == null || markerRolls === best.rolls),
  };
}

function resolveMain(p, slot) {
  const fam = p.family;
  const table = MAIN_MAX[slot] || {};
  let type = null;
  if (fam === 'CRIT') type = 'CRIT_Rate';
  else if (fam === 'CDMG') type = 'CRIT_DMG';
  else if (fam === 'AP') type = 'Anomaly_Proficiency';
  else if (fam === 'AM') type = 'Anomaly_Mastery';
  else if (fam === 'PENR' || fam === 'PEN') type = slot === 'Drive5' ? 'PEN_Ratio' : null;
  else if (fam === 'ER') type = 'Energy_Regen';
  else if (fam === 'IMP') type = 'Impact';
  else if (fam === 'ELEM') type = 'Element_DMG';
  else if (['ATK', 'HP', 'DEF'].includes(fam)) {
    if (['Drive1', 'Drive2', 'Drive3'].includes(slot)) type = fam;
    else type = `${fam}%`;
  }
  if (!type || table[type] === undefined) return null;
  return { type, value: table[type], read: p.value };
}

function inferSlotFromMain(p) {
  if (!p || p.percent) return null;
  if (p.family === 'HP' && Math.abs(p.value - 2200) < 300) return 'Drive1';
  if (p.family === 'ATK' && Math.abs(p.value - 316) < 60) return 'Drive2';
  if (p.family === 'DEF' && Math.abs(p.value - 184) < 40) return 'Drive3';
  return null;
}

const SLOT_RE = /[\[(\{|]\s*(?:([1-6])(?![0-9])\s*[\])\}|]?(?![0-9])|([Il|!])\s*[\])\}])/;
const SLOT_FIX = { I: '1', l: '1', '|': '1', '!': '1' };
const slotOf = (m) => `Drive${m[1] || SLOT_FIX[m[2]] || '1'}`;

function buildSetMatcher(locale) {
  const names = [];
  for (const s of Object.values(locale?.suits || {})) {
    if (!s?.en) continue;
    names.push({ key: norm(s.en).replace(/[^a-z ]/g, ''), set: s.en });
    if (s.es) names.push({ key: norm(s.es).replace(/[^a-z ]/g, ''), set: s.en });
  }
  return (text) => {
    const t = norm(text).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    let best = null, bestScore = 0;
    for (const n of names) {
      if (t.includes(n.key)) return { set: n.set, score: 1 };
      const d = lev(t.slice(0, n.key.length + 2), n.key);
      const score = 1 - d / Math.max(n.key.length, 1);
      if (score > bestScore) { bestScore = score; best = n.set; }
    }
    return bestScore >= 0.7 ? { set: best, score: bestScore } : null;
  };
}

function buildAgentMatcher(agents, locale) {
  const names = [];
  for (const a of agents || []) {
    names.push({ key: norm(a.name), id: a.id });
    const es = locale?.agents?.[a.id]?.es;
    if (es && norm(es) !== norm(a.name)) names.push({ key: norm(es), id: a.id });
  }
  names.sort((a, b) => b.key.length - a.key.length);
  return (fullText) => {
    const t = ' ' + norm(fullText).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ';
    for (const n of names) {
      const k = n.key.replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
      if (k.length >= 3 && t.includes(' ' + k + ' ')) return n.id;
    }
    return null;
  };
}

/**
 * Main entry: OCR lines -> { slot, disc, warnings, agentId }.
 */
/** Where the disc detail panel is: the "<set> [N]" title, else the main/sub stat headers. */
// First word of a stat label in the English or Spanish game (accents removed).
const STAT_HEADS = ['hp', 'atk', 'def', 'crit', 'anomaly', 'pen', 'impact', 'energy', 'fire', 'ice', 'electric', 'ether', 'physical', 'wind', 'frost', 'sheer',
  'pv', 'ataque', 'defensa', 'probabilidad', 'prob', 'dano', 'maestria', 'tasa', 'perforacion', 'impacto', 'recuperacion', 'bono'];
function isStatHead(raw) {
  const a = norm(raw).replace(/[^a-z]/g, '');
  if (!a) return false;
  if (STAT_HEADS.includes(a)) return true;
  return a.length >= 5 && STAT_HEADS.some((h) => h.length >= 5 && lev(a, h) <= 1);
}

/**
 * Where the disc detail panel is on a full screenshot. Tried in order:
 *  1. the "Main Stat" header (English; a few Spanish wordings),
 *  2. the title "<set name> [N]" in either language,
 *  3. a column of stat names (language independent: main stat + sub-stats stacked at the same x),
 *  4. the "Sub-Stats" header.
 */
function findAnchor(lines, matchSet) {
  const L = (lines || []).filter((l) => l?.text && l.bbox).sort((a, b) => a.bbox.y0 - b.bbox.y0);
  const W = (l) => l.words || [{ text: l.text, bbox: l.bbox }];
  const clean = (t) => norm(t).replace(/[^a-z-]/g, '');
  const imgW = Math.max(1, ...L.map((l) => l.bbox.x1));
  const imgH = Math.max(1, ...L.map((l) => l.bbox.y1));
  for (const l of L) {
    const ws = W(l);
    for (let i = 0; i < ws.length; i++) {
      const a = clean(ws[i].text), b = clean(ws[i + 1]?.text || '');
      if ((lev(a, 'main') <= 1 && b.startsWith('stat')) || (/^atributos?$|^estadisticas?$/.test(a) && /^princip|^base$/.test(b))) return { kind: 'main', bbox: ws[i].bbox };
    }
  }
  if (matchSet) {
    for (let i = 0; i < L.length; i++) {
      const ws = W(L[i]);
      const wi = ws.findIndex((w) => SLOT_RE.test(w.text) || SLOT_RE.test(`${w.text} ${ws[ws.indexOf(w) + 1]?.text || ''}`));
      if (wi < 0) continue;
      // Words of the title only: drop text far to the left of the slot marker (inventory noise on the same row).
      const mx = ws[wi].bbox.x0;
      const near = ws.slice(0, wi + 1).filter((w) => w.bbox.x0 >= mx - imgW * 0.17);
      const marker = near[near.length - 1].text.match(SLOT_RE);
      const tail = near[near.length - 1].text.slice(0, marker ? marker.index : undefined);
      // The set name may wrap onto the line above; stray text may sit on the left of either line. Try every suffix.
      const prev = L.slice(0, i).reverse().find((p) => p.bbox.y0 < L[i].bbox.y0 && L[i].bbox.y0 - p.bbox.y0 < imgH * 0.06 && W(p).some((w) => w.bbox.x0 >= mx - imgW * 0.17 && w.bbox.x0 <= mx + imgW * 0.05));
      const prevNear = prev ? W(prev).filter((w) => w.bbox.x0 >= mx - imgW * 0.17 && w.bbox.x0 <= mx + imgW * 0.05) : [];
      for (let k = 0; k < near.length; k++) {
        const head = `${near.slice(k, -1).map((w) => w.text).join(' ')} ${tail}`.trim();
        if (head && matchSet(head)) return { kind: 'title', bbox: near[k].bbox };
        for (let k2 = 0; k2 < prevNear.length; k2++) {
          if (matchSet(`${prevNear.slice(k2).map((w) => w.text).join(' ')} ${head}`.trim())) return { kind: 'title', bbox: prevNear[k2].bbox };
        }
      }
    }
  }
  // Column of stat names: at least 3 label starts lined up vertically.
  const heads = [];
  for (const l of L) {
    const ws = W(l);
    ws.forEach((w, i) => { if (isStatHead(w.text) && (i === 0 || w.bbox.x0 - ws[i - 1].bbox.x1 > (w.bbox.y1 - w.bbox.y0) * 1.2 || !isStatHead(ws[i - 1].text))) heads.push(w); });
  }
  let best = null;
  for (const h of heads) {
    const col = heads.filter((o) => Math.abs(o.bbox.x0 - h.bbox.x0) < imgW * 0.012 && o.bbox.y0 >= h.bbox.y0 - 2 && o.bbox.y0 - h.bbox.y0 < imgH * 0.45);
    const rows = new Set(col.map((o) => Math.round(o.bbox.y0 / (imgH * 0.02))));
    if (rows.size >= 3 && (!best || rows.size > best.n)) best = { n: rows.size, bbox: h.bbox };
  }
  if (best) return { kind: 'stats', bbox: best.bbox };
  for (const l of L) {
    for (const w of W(l)) {
      const a = clean(w.text);
      if (/^sub-?stats?$/.test(a) || lev(a, 'secundarios') <= 2 || lev(a, 'aleatorios') <= 2) return { kind: 'sub', bbox: w.bbox };
    }
  }
  return null;
}

function parseDiscPanel(lines, ctx = {}) {
  const warnings = [];
  const matchSet = ctx.matchSet || buildSetMatcher(ctx.locale);
  const L = (lines || []).filter((l) => l && l.text && l.text.trim()).map((l, i) => ({ ...l, i, text: l.text.trim() }))
    .sort((a, b) => (a.bbox?.y0 ?? a.i) - (b.bbox?.y0 ?? b.i));

  // 1) Title line: "<Set name> [N]"
  let title = null, slot = null, set = null;
  for (let li = 0; li < L.length; li++) {
    const l = L[li];
    const m = l.text.match(SLOT_RE);
    if (!m) continue;
    const head = l.text.slice(0, m.index).trim();
    const prev = li > 0 ? L[li - 1].text : '';
    const s = matchSet(head) || (prev && matchSet(`${prev} ${head}`)) || matchSet(l.text);
    if (s || !title) {
      title = l; slot = slotOf(m); set = s?.set || set;
      if (s) break;
    }
  }
  if (!set) for (const l of L) { const s = matchSet(l.text); if (s && s.score >= 0.85) { set = s.set; if (!title) title = l; break; } }

  // 2) Level
  let level = 15;
  for (const l of L) {
    const m = norm(l.text).match(/\b(?:lv|nv|niv|nivel)\.?\s*(\d{1,2})(?:\s*\/\s*15)?/);
    if (m) { level = Math.min(15, parseInt(m[1], 10)); break; }
  }

  // 3) Stat lines in the title's column, below it.
  // A long name can wrap ("Bono de daño" / "ígneo 30%"): join a name-only line with the value line right under it.
  const used = new Set();
  const joined = [];
  for (let k = 0; k < L.length; k++) {
    if (used.has(k)) continue;
    const l = L[k];
    let text = l.text;
    if (!parseStatLine(text) && classifyLabel(text.replace(/[+]\s?\d.*$/, '')) && l.bbox) {
      const hgt = Math.max(8, l.bbox.y1 - l.bbox.y0);
      for (let j = k + 1; j < Math.min(L.length, k + 4); j++) {
        const n = L[j];
        if (!n.bbox || n.bbox.y0 - l.bbox.y1 > hgt * 1.8) break;
        if (n.bbox.x0 > l.bbox.x0 + (l.bbox.x1 - l.bbox.x0) * 3) { if (/\d/.test(n.text) && parseStatLine(`${text} ${n.text}`)) { text = `${text} ${n.text}`; used.add(j); } continue; }
        const nLabel = n.text.replace(/[+\d.,%\s]+$/, '');
        if (nLabel && classifyLabel(nLabel) && !/^\W*$/.test(nLabel) && parseStatLine(n.text)) break; // next row is its own stat
        const cand = `${text} ${n.text}`;
        if (parseStatLine(cand) || !/\d/.test(n.text)) { text = cand; used.add(j); if (parseStatLine(text)) break; }
      }
    }
    joined.push(text === l.text ? l : { ...l, text, bbox: l.bbox });
  }
  let stats = joined.map((l) => ({ l, p: parseStatLine(l.text) })).filter((x) => x.p);
  if (title?.bbox && !ctx.cropped) {
    const tw = Math.max(40, title.bbox.x1 - title.bbox.x0);
    stats = stats.filter(({ l }) => !l.bbox || (l.bbox.y0 >= title.bbox.y0 && l.bbox.x0 > title.bbox.x0 - tw * 0.6 && l.bbox.x0 < title.bbox.x0 + tw * 1.2));
  }
  stats = stats.slice(0, 5);
  const M = (k, ...a) => tr(ctx.lang, k, ...a);
  if (!stats.length) return { ok: false, error: M('ocr.noStats'), slot, set, rawText: L.map((l) => l.text).join('\n') };

  const mainP = stats[0].p;
  let slotInferred = false;
  if (!slot) { slot = inferSlotFromMain(mainP); if (slot) { slotInferred = true; warnings.push(M('ocr.slotFromMain')); } }
  if (!slot) return { ok: false, error: M('ocr.noSlot'), set, rawText: L.map((l) => l.text).join('\n') };

  const main = resolveMain(mainP, slot);
  if (!main) warnings.push(M('ocr.mainUnknown', stats[0].l.text));
  const subStats = [];
  for (const { l, p } of stats.slice(1)) {
    const s = resolveSub(p);
    if (!s) { warnings.push(M('ocr.subIgnored', l.text)); continue; }
    if (subStats.some((x) => x.type === s.type) || s.type === main?.type) { warnings.push(M('ocr.subDup', l.text)); continue; }
    if (!s.confident) warnings.push(M('ocr.subAdjusted', M(`stat.${s.type}`), s.read, s.value, s.rolls));
    subStats.push({ type: s.type, value: s.value, rolls: s.rolls });
  }
  if (!set) warnings.push(M('ocr.noSet'));
  if (subStats.length < 3) warnings.push(M('ocr.fewSubs', subStats.length));

  const agentId = ctx.matchAgent ? ctx.matchAgent(L.map((l) => l.text).join(' ')) : null;
  const boxes = [title?.bbox, ...stats.map((x) => x.l.bbox)].filter(Boolean);
  const region = boxes.length ? boxes.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) })) : null;
  return {
    ok: true, slot, slotInferred, agentId, warnings, region,
    disc: {
      uid: `ocr-${slot}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      slot, set: set || 'Unknown', rarity: 'S', level,
      mainStat: main ? { type: main.type, value: main.value } : { type: Object.keys(MAIN_MAX[slot])[0], value: Object.values(MAIN_MAX[slot])[0] },
      subStats, lock: false,
    },
    rawText: L.map((l) => l.text).join('\n'),
  };
}

module.exports = { findAnchor, parseDiscPanel, parseStatLine, classifyLabel, resolveSub, resolveMain, buildSetMatcher, buildAgentMatcher, norm, ROLL, MAIN_MAX, SUB_TYPES, SLOT_RE, slotOf };
