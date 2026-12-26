'use strict';
/**
 * HoYoLAB "Guía de mejora de agente" (nap_cultivate_tool) -> engine BuildInput + official guide.
 * Pure functions, no network. Shapes observed on batch_avatar_detail_v2 / avatar_calc (Dec 2026).
 */

const SUB_BY_ID = {
  11103: 'HP', 11102: 'HP%', 12103: 'ATK', 12102: 'ATK%', 13103: 'DEF', 13102: 'DEF%',
  20103: 'CRIT_Rate', 21103: 'CRIT_DMG', 23203: 'PEN', 31203: 'Anomaly_Proficiency',
};
const MAIN_BY_ID = {
  11103: 'HP', 11102: 'HP%', 12103: 'ATK', 12102: 'ATK%', 13103: 'DEF', 13102: 'DEF%',
  20103: 'CRIT_Rate', 21103: 'CRIT_DMG', 23103: 'PEN_Ratio', 31203: 'Anomaly_Proficiency',
  31402: 'Anomaly_Mastery', 31403: 'Anomaly_Mastery', 30502: 'Energy_Regen', 30503: 'Energy_Regen', 12202: 'Impact',
};
const FAMILY_BY_SYSTEM = {
  111: 'HP', 121: 'ATK', 131: 'DEF', 201: 'CRIT_Rate', 211: 'CRIT_DMG', 231: 'PEN_Ratio', 232: 'PEN',
  312: 'Anomaly_Proficiency', 314: 'Anomaly_Mastery', 305: 'Energy_Regen', 122: 'Impact',
};
const ROLL = { CRIT_Rate: 2.4, CRIT_DMG: 4.8, 'ATK%': 3, 'HP%': 3, 'DEF%': 4.8, ATK: 19, HP: 112, DEF: 15, PEN: 9, Anomaly_Proficiency: 9 };
const MAIN_MAX = {
  Drive1: { HP: 2200 }, Drive2: { ATK: 316 }, Drive3: { DEF: 184 },
  Drive4: { 'HP%': 30, 'ATK%': 30, 'DEF%': 48, CRIT_Rate: 24, CRIT_DMG: 48, Anomaly_Proficiency: 92 },
  Drive5: { 'HP%': 30, 'ATK%': 30, 'DEF%': 48, PEN_Ratio: 24, Element_DMG: 30 },
  Drive6: { 'HP%': 30, 'ATK%': 30, 'DEF%': 48, Anomaly_Mastery: 30, Energy_Regen: 60, Impact: 18 },
};
const { tr, T } = require('./i18n');
const SKILL_NAME = Object.fromEntries([0, 1, 2, 3, 5, 6].map((n) => [n, T[`skill.${n}`][0]]));
const skillName = (t, lang) => (T[`skill.${t}`] ? tr(lang, `skill.${t}`) : tr(lang, 'skill.n', t));
const SKILL_ORDER = [0, 2, 6, 1, 3, 5];

const num = (s) => { const n = parseFloat(String(s ?? '').replace('%', '').replace(',', '.')); return isFinite(n) ? n : null; };

function familyOf(p) {
  const sys = Number(p?.system_id);
  if (FAMILY_BY_SYSTEM[sys]) return FAMILY_BY_SYSTEM[sys];
  if (sys >= 315 && sys <= 330) return 'Element_DMG';
  const id = Number(p?.property_id);
  if (MAIN_BY_ID[id]) return MAIN_BY_ID[id].replace('%', '');
  if (id >= 31500 && id <= 33000) return 'Element_DMG';
  if (id >= 315 && id <= 330) return 'Element_DMG';
  return null;
}

/** Family + slot -> concrete main stat type (HP/ATK/DEF are % on slots 4–6). */
function mainTypeForSlot(family, slot) {
  if (!family) return null;
  if (['HP', 'ATK', 'DEF'].includes(family)) return ['Drive1', 'Drive2', 'Drive3'].includes(slot) ? family : `${family}%`;
  if (family === 'PEN') return 'PEN_Ratio';
  return family;
}

function discFromEquip(e, setNameFor) {
  const idStr = String(e.id);
  const slotNum = Number(e.equipment_type) || Number(idStr.slice(-1));
  const slot = `Drive${slotNum}`;
  if (!MAIN_MAX[slot]) return null;
  const rarityDigit = Number(idStr[idStr.length - 2]);
  const rarity = rarityDigit === 2 ? 'B' : rarityDigit === 3 ? 'A' : 'S';
  const mp = e.main_properties?.[0];
  let mainType = MAIN_BY_ID[mp?.property_id] || null;
  if (mainType && ['HP', 'ATK', 'DEF'].includes(mainType) && !['Drive1', 'Drive2', 'Drive3'].includes(slot)) mainType = `${mainType}%`;
  if (!mainType) mainType = mainTypeForSlot(familyOf(mp), slot);
  if (!mainType || MAIN_MAX[slot][mainType] === undefined) mainType = Object.keys(MAIN_MAX[slot])[0];
  const subStats = [];
  for (const p of e.properties || []) {
    const type = SUB_BY_ID[p.property_id];
    if (!type) continue;
    // `level` is the number of rolls (1 = never upgraded); `add` is upgrades.
    let rolls = Number(p.level) || (Number(p.add) + 1) || 1;
    const read = num(p.base);
    if (read != null && ROLL[type]) { const r = Math.round(read / ROLL[type]); if (r >= 1 && r <= 6) rolls = r; }
    subStats.push({ type, value: Math.round(ROLL[type] * rolls * 10) / 10, rolls });
  }
  const suitId = e.equip_suit?.suit_id;
  return {
    uid: `hyl-${idStr}-${slot}-${subStats.map((s) => s.type + s.rolls).join('')}`,
    slot, set: setNameFor(suitId, e.equip_suit?.name), rarity, level: Number(e.level) || 15,
    mainStat: { type: mainType, value: MAIN_MAX[slot][mainType] }, subStats, lock: false,
  };
}

/**
 * One batch_avatar_detail_v2 list item -> { input, guide }.
 * `locale` is data/assets/data/locale.json (suit id -> English set name used by the engine).
 */
function parseDetail(L, { locale, lang = 'es' } = {}) {
  const setNameFor = (suitId, fallback) => locale?.suits?.[suitId]?.en || fallback || `Set ${suitId}`;
  const a = L.avatar || {};
  const discs = {};
  for (const e of L.equip || []) { const d = discFromEquip(e, setNameFor); if (d) discs[d.slot] = d; }
  const input = {
    agentId: String(a.id), level: Number(a.level) || 60, mindscapeLevel: Number(a.rank) || 0,
    wEngineId: L.weapon ? String(L.weapon.id) : null,
    wEngineRefinement: Math.max(1, Math.min(5, Number(L.weapon?.star) || 1)),
    discs,
  };

  // ---------- official guide
  const props = new Map((a.properties || []).map((p) => [Number(p.property_id), p]));
  const plan = L.plan?.item || null;
  let guide = null;
  if (plan) {
    const targets = (plan.avatar || []).filter((t) => num(t.high)).map((t) => {
      const cur = props.get(Number(t.property_id));
      const current = num(cur?.final);
      const goal = num(t.high);
      const pct = /%/.test(String(cur?.final || ''));
      return { id: Number(t.property_id), name: t.property_name || cur?.property_name, current, goal, percent: pct, met: current != null && current >= goal };
    });
    const ownSuits = {};
    for (const e of L.equip || []) { const id = e.equip_suit?.suit_id; if (id) ownSuits[id] = (ownSuits[id] || 0) + 1; }
    const sets = (plan.equip?.equip || []).map((s) => ({ suitId: s.suit_id, name: s.name, set: setNameFor(s.suit_id, s.name), need: Number(s.cnt) || 0, have: ownSuits[s.suit_id] || 0 }))
      .map((s) => ({ ...s, met: s.have >= s.need }));
    const mains = ['4', '5', '6'].map((n) => {
      const slot = `Drive${n}`;
      const wanted = [...new Set((plan.equip?.[`main_properties_${n}`] || []).map((p) => mainTypeForSlot(familyOf(p), slot)).filter(Boolean))];
      const names = (plan.equip?.[`main_properties_${n}`] || []).map((p) => p.property_name);
      const current = discs[slot]?.mainStat?.type || null;
      return { slot, wanted, names, current, met: !!current && (!wanted.length || wanted.includes(current)) };
    });
    const subs = (plan.equip?.sub_properties || []).map((p) => ({ type: SUB_BY_ID[p.property_id] || mainTypeForSlot(familyOf(p), 'Drive4'), name: p.property_name }));
    const wMain = plan.weapon?.main, wBack = plan.weapon?.backup;
    const weapons = [wMain, wBack].filter(Boolean).map((w, i) => ({ id: String(w.id), name: w.name, rarity: w.rarity, rank: i + 1, equipped: String(w.id) === String(L.weapon?.id) }));
    const curSkills = Object.fromEntries((a.skills || []).map((s) => [s.skill_type, Number(s.level)]));
    const skills = SKILL_ORDER.filter((t) => curSkills[t] != null || (plan.skill || []).some((s) => s.skill_type === t)).map((t) => {
      const want = (plan.skill || []).find((s) => s.skill_type === t)?.level ?? null;
      return { type: t, name: skillName(t, lang), current: curSkills[t] ?? null, wanted: want, met: want == null || (curSkills[t] ?? 0) >= want };
    });
    const tm = plan.team?.main || {};
    const team = (tm.avatar_list || []).map((m, i) => ({
      id: String(m.id), name: m.name_mi18n || m.full_name_mi18n,
      alternates: ((tm.team_avatar_ext_info || tm.ext || [])[i]?.backup_avatar_list || []).map((b) => ({ id: String(b.id), name: b.name_mi18n })),
    }));
    const bangboo = (tm.buddy_list || []).map((b) => ({ id: String(b.id), name: b.name, rarity: b.rarity }));
    guide = { planName: L.plan?.name || null, targets, sets, mains, subs, weapons, skills, team, bangboo };
  }
  return {
    input, guide,
    meta: {
      name: a.name_mi18n, level: a.level, rank: a.rank, promotes: a.promotes,
      weapon: L.weapon ? { id: String(L.weapon.id), name: L.weapon.name, level: L.weapon.level, star: L.weapon.star } : null,
      skills: (a.skills || []).map((s) => ({ type: s.skill_type, level: s.level })),
      planSkills: (plan?.skill || []).map((s) => ({ type: s.skill_type, level: s.level })),
      panel: panelStats(a),
    },
  };
}

// Agent panel stats (avatar.properties): the numbers the in-game agent menu shows.
const PANEL_ID = { 1: 'hp', 2: 'atk', 3: 'def', 4: 'impact', 5: 'critRate', 6: 'critDmg', 7: 'anomalyMastery', 8: 'anomalyProficiency', 9: 'penRatio', 11: 'energyRegen', 232: 'pen' };
const PANEL_NAME = [
  [/^(hp|pv)$/, 'hp'], [/^(atk|ataque)$/, 'atk'], [/^(def|defensa)$/, 'def'], [/^(impact|impacto)$/, 'impact'],
  [/^(crit rate|probabilidad de critico)$/, 'critRate'], [/^(crit dmg|dano critico)$/, 'critDmg'],
  [/^(anomaly mastery|tasa de anomalia)$/, 'anomalyMastery'], [/^(anomaly proficiency|maestria de anomalia)$/, 'anomalyProficiency'],
  [/^(pen ratio|tasa de perforacion)$/, 'penRatio'], [/^(pen|perforacion)$/, 'pen'], [/^(energy regen|recuperacion de energia)$/, 'energyRegen'],
  [/^(sheer force|fuerza bruta)$/, 'sheerForce'],
];
const plain = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
function panelStats(a) {
  const out = {};
  for (const p of a.properties || []) {
    const key = PANEL_ID[p.property_id] || PANEL_NAME.find(([re]) => re.test(plain(p.property_name)))?.[1];
    const v = parseFloat(String(p.final ?? '').replace(/[%,\s]/g, ''));
    if (key && !isNaN(v) && out[key] == null) out[key] = v;
  }
  return Object.keys(out).length ? out : null;
}

/** Body for avatar_calc: agent to 60 + skills up to the official suggestion (never below current). */
function calcBody(meta, agentId) {
  const cur = Object.fromEntries((meta.skills || []).map((s) => [s.type, Number(s.level) || 1]));
  const want = Object.fromEntries((meta.planSkills || []).map((s) => [s.type, Number(s.level) || 1]));
  const types = [...new Set([...Object.keys(cur), ...Object.keys(want)].map(Number))];
  return {
    avatar_id: Number(agentId), avatar_level: 60, avatar_current_level: Number(meta.level) || 1, avatar_current_promotes: Number(meta.promotes) || 0,
    skills: types.map((t) => ({ skill_type: t, level: Math.max(want[t] ?? cur[t] ?? 1, cur[t] ?? 1), init_level: cur[t] ?? 1 })),
  };
}

/** avatar_calc response -> rows { name, icon, need, have, missing }. */
function parseCalc(data) {
  if (!data) return { rows: [], coin: null };
  const need = new Map();
  for (const k of ['avatar_consume', 'weapon_consume', 'skill_consume']) {
    for (const it of data[k] || []) {
      const cur = need.get(it.id) || { id: it.id, name: it.name, icon: it.icon, rarity: it.rarity, need: 0 };
      cur.need += Number(it.cnt) || 0; need.set(it.id, cur);
    }
  }
  const owns = data.user_owns_materials || {};
  const rows = [...need.values()].map((r) => ({ ...r, have: Number(owns[r.id]) || 0 })).map((r) => ({ ...r, missing: Math.max(0, r.need - r.have) }));
  rows.sort((a, b) => (a.id === data.coin_id) - (b.id === data.coin_id) || b.missing - a.missing);
  return { rows, coinId: data.coin_id };
}

module.exports = { parseDetail, calcBody, parseCalc, discFromEquip, SKILL_NAME, PANEL_ID };
