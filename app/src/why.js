'use strict';
/**
 * "Por qué se recomienda" (Comparar guías): what a W-Engine or a disc set does, from the game data, with the
 * app's own Spanish summary (assets/data/why-es.json) when there is one. Shared by the PC and the phone.
 * Only reads the game data; the reasons for one agent are put together in the window (app.js).
 */

// Stat names in the game texts -> the app's stat codes (the ones the scoring profiles use).
const STAT_OF = {
  'CRIT Rate': 'CRIT_Rate', 'CRIT DMG': 'CRIT_DMG', ATK: 'ATK%', HP: 'HP%', DEF: 'DEF%', 'PEN Ratio': 'PEN_Ratio',
  'Anomaly Proficiency': 'Anomaly_Proficiency', 'Anomaly Mastery': 'Anomaly_Mastery', Impact: 'Impact',
  'Energy Regen': 'Energy_Regen', 'Sheer Force': 'Sheer_Force',
};
const ELEMENTS = ['Physical', 'Fire', 'Ice', 'Electric', 'Ether', 'Wind'];
const ROLES = ['Attack', 'Stun', 'Anomaly', 'Support', 'Defense', 'Rupture'];
// Stats a condition can ask for -> the key in the build's stats (engine result.stats).
const COND_STAT = { 'Anomaly Mastery': 'anomalyMastery', 'Anomaly Proficiency': 'anomalyProficiency', DEF: 'def', ATK: 'atk', 'CRIT Rate': 'critRate', HP: 'hp' };

const clean = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

/** A set's 2-piece text -> { stat, elem } (what it raises), or {}. */
function twoPiece(desc2) {
  const d = clean(desc2);
  const el = d.match(/^(Physical|Fire|Ice|Electric|Ether|Wind) DMG \+/i);
  if (el) return { stat: 'Element_DMG', elem: ELEMENTS.find((e) => e.toLowerCase() === el[1].toLowerCase()) };
  const st = d.match(/^(CRIT Rate|CRIT DMG|ATK|HP|DEF|PEN Ratio|Anomaly Proficiency|Anomaly Mastery|Impact|Energy Regen|Sheer Force) \+/i);
  if (st) { const k = Object.keys(STAT_OF).find((x) => x.toLowerCase() === st[1].toLowerCase()); return { stat: STAT_OF[k] }; }
  return {};
}

/** Conditions an effect sets on who wears it: a role, an element, or a minimum stat. */
function conditions(text) {
  const d = clean(text);
  const out = [];
  const role = d.match(/equipper is an? (Attack|Stun|Anomaly|Support|Defense|Rupture) (?:character|Agent)/i);
  if (role) out.push({ kind: 'role', role: ROLES.find((r) => r.toLowerCase() === role[1].toLowerCase()) });
  const el = d.match(/equipper is an? (Physical|Fire|Ice|Electric|Ether|Wind)(?: attribute)? (?:character|Agent)/i) || d.match(/When an? (Physical|Fire|Ice|Electric|Ether|Wind) equipper/i);
  if (el) out.push({ kind: 'elem', elem: ELEMENTS.find((e) => e.toLowerCase() === el[1].toLowerCase()) });
  const re = /(Anomaly Mastery|Anomaly Proficiency|DEF|ATK|CRIT Rate|HP) (?:exceeds or equals|is greater than or equal to|is more than or equal to|greater than or equal to)\s*(\d+)(%?)/gi;
  for (let m; (m = re.exec(d));) {
    const k = Object.keys(COND_STAT).find((x) => x.toLowerCase() === m[1].toLowerCase());
    out.push({ kind: 'stat', stat: STAT_OF[k] || k, key: COND_STAT[k], min: Number(m[2]), pct: m[3] === '%' });
  }
  return out;
}

/**
 * What the window needs for one W-Engine ('w') or set ('s'). load(path) reads game data (bundled or updated).
 * Returns null for an unknown id. en is the game's English text (shown in English, or in Spanish until a summary exists).
 */
async function info(load, kind, id) {
  id = String(id || '');
  if (!/^\d{4,7}$/.test(id)) return null;
  let es = null;
  try { const all = await load('assets/data/why-es.json'); es = kind === 'w' ? all?.wengines?.[id] || null : all?.sets?.[id] || null; } catch { es = null; }
  if (kind === 'w') {
    let w = null;
    try { w = (await load('assets/data/wengines.json'))?.[id] || null; } catch { w = null; }
    if (!w) { try { w = (await load('assets/data/provisional.json'))?.wengines?.[id] || null; } catch { w = null; } }
    if (!w) return null;
    // The game text leaves out the numbers that depend on refinement ("by %", "[NUMBER]"): drop those gaps.
    const desc = clean(w.Effect?.Desc).replace(/\s+by\s+(?:an additional\s+)?(?:%|\/s|\[NUMBERS?\])(?=[\s,.;])/gi, '').replace(/\[NUMBERS?\]\s*/g, '').replace(/\s+([,.;])/g, '$1');
    const type = Object.values(w.WeaponType || {})[0] || null;
    return { kind, id, type, stat: STAT_OF[w.RandProperty?.Name] || null, es: typeof es === 'string' ? es : null, en: desc || null, conds: conditions(desc) };
  }
  if (kind === 's') {
    let s = null;
    try { s = await load(`assets/data/equipment/${id}.json`); } catch { s = null; }
    if (!s) return null;
    const d2 = clean(s.Desc2), d4 = clean(s.Desc4);
    const ok = es && typeof es['2'] === 'string' && typeof es['4'] === 'string';
    return { kind, id, ...twoPiece(d2), es: ok ? { 2: es['2'], 4: es['4'] } : null, en: { 2: d2, 4: d4 }, conds: conditions(d4) };
  }
  return null;
}

module.exports = { info, twoPiece, conditions, STAT_OF };
