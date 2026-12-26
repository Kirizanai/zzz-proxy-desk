'use strict';
// Provisional data for agents and W-Engines that the game data (agents.json / wengines.json) does not have yet,
// built from the public name and stat files the app already downloads (store/zzz/avatars.json and weapons.json).
// The engine uses an entry only while the real one is missing, and marks those agents "provisional"; when a data
// update brings the real entry, it wins on its own. Shared by the PC updater, the build and the tests.

const ELEMENT = { Physics: [200, 'Physical'], Fire: [201, 'Fire'], Ice: [202, 'Ice'], Elec: [203, 'Electric'], Wind: [204, 'Wind'], Ether: [205, 'Ether'], Lumen: [206, 'Lumen'] };
const SPECIALTY = { Attack: 1, Stun: 2, Anomaly: 3, Support: 4, Defense: 5, Rupture: 6, Armorer: 7 };
// W-Engine secondary stat: property id → the names the game data uses.
const RAND = {
  11102: ['HP', 'Percent HP', '{0:0.#%}'], 12102: ['ATK', 'ATK', '{0:0.#%}'], 12202: ['Impact', 'Impact', '{0:0.#%}'],
  13102: ['DEF', 'DEF', '{0:0.#%}'], 20103: ['CRIT Rate', 'CRIT Rate', '{0:0.#%}'], 21103: ['CRIT DMG', 'CRIT DMG', '{0:0.#%}'],
  23103: ['PEN Ratio', 'PEN Ratio', '{0:0.#%}'], 30502: ['Energy Regen', 'Energy Regen', '{0:0.#%}'],
  31203: ['Anomaly Proficiency', 'Anomaly Proficiency', '{0:0.#}'], 31402: ['Anomaly Mastery', 'Anomaly Mastery', '{0:0.#%}'],
};
// Level 60 = base + growth × 59 / 10000 + last promotion + last core skill level (checked against 60 of the 64
// agents in the game data; the 4 that differ have kit-specific conversions).
const LV60 = (e, id) => Math.floor((e.BaseProps?.[id] || 0) + ((e.GrowthProps?.[id] || 0) * 59) / 10000
  + ((e.PromotionProps || []).at(-1)?.[id] || 0) + ((e.CoreEnhancementProps || []).at(-1)?.[id] || 0));
const W_ATK_60 = 14.86; // W-Engine base ATK at level 60 / level 1 (every rarity)
const W_SUB_60 = 2.5; // W-Engine secondary stat at level 60 / level 1

const fileOf = (p) => String(p || '').split('/').pop();
const iconName = (name) => String(name || '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '_');

function agentEntry(id, e, names) {
  const el = (e.ElementTypes || []).map((x) => ELEMENT[x]).filter(Boolean).at(-1);
  const spec = SPECIALTY[e.ProfessionType];
  const name = names?.en || names?.es;
  if (!el || !spec || !name || !e.BaseProps) return null;
  const regen = LV60(e, '30501');
  const lvl60 = {
    HpMax: LV60(e, '11101'), Defence: LV60(e, '13101'), Attack: LV60(e, '12101'), Crit: LV60(e, '20101'), CritDamage: LV60(e, '21101'),
    PenRate: LV60(e, '23101'), BreakStun: LV60(e, '12201'), ElementAbnormalPower: LV60(e, '31401'), ElementMystery: LV60(e, '31201'),
    SpBarPoint: regen ? regen / 10 : 12,
  };
  if (!(lvl60.HpMax > 0 && lvl60.Attack > 0 && lvl60.Defence > 0)) return null;
  return {
    id: Number(id), name, rarity: e.Rarity >= 4 ? 'S' : 'A', element: { id: el[0], name: el[1] },
    specialty: { id: spec, name: e.ProfessionType }, attack_type: { id: 0, name: '' },
    stats: { HpMax: e.BaseProps['11101'] || 0, Attack: e.BaseProps['12101'] || 0, Defence: e.BaseProps['13101'] || 0, Crit: e.BaseProps['20101'] || 0, CritDamage: e.BaseProps['21101'] || 0, BreakStun: e.BaseProps['12201'] || 0, ElementAbnormalPower: e.BaseProps['31401'] || 0, ElementMystery: e.BaseProps['31201'] || 0 },
    lvl60_stats: lvl60, scoring: { buffs: [], debuffs: [], dazeBonus: 0 }, ascension: [], Icon: iconName(name), provisional: true,
  };
}

function wengineEntry(id, w, names) {
  const rand = RAND[w.SecondaryStat?.PropertyId];
  const name = names?.en || names?.es;
  const spec = SPECIALTY[w.ProfessionType];
  if (!rand || !name || !spec || !(w.MainStat?.PropertyValue > 0)) return null;
  return {
    Id: Number(id), CodeName: fileOf(w.ImagePath).replace(/\.\w+$/, ''), Name: name, Rarity: Math.max(2, Math.min(4, w.Rarity || 4)),
    Icon: `${fileOf(w.ImagePath).replace(/\.\w+$/, '')}.png`, WeaponType: { [spec]: w.ProfessionType }, // same form as the game data (shown as .webp)
    BaseProperty: { Name: 'Base ATK', Name2: 'Base ATK', Format: '{0:0.#}', Value: Math.round(w.MainStat.PropertyValue * W_ATK_60) },
    RandProperty: { Name: rand[0], Name2: rand[1], Format: rand[2], Value: Math.round(w.SecondaryStat.PropertyValue * W_SUB_60) },
    scoring: { buffs: [], debuffs: [], dazeBonus: 0 }, provisional: true,
  };
}

/**
 * @param {object} o
 * @param {object} o.avatars   store/zzz/avatars.json
 * @param {object} o.weapons   store/zzz/weapons.json
 * @param {object} o.locale    { agents: { id: { en, es } }, wengines: { id: { en, es } } }
 * @param {object|Array} o.agents     the game data's agents.json (only to see which agents it already has)
 * @param {object|Array} o.wengines   the game data's wengines.json
 * @returns {{ agents: object, wengines: object, icons: Array<{ url: string, rel: string }> }}
 */
function buildProvisional({ avatars, weapons, locale, agents, wengines }) {
  const haveA = new Set((Array.isArray(agents) ? agents : Object.values(agents || {})).map((a) => String(a.id)));
  const haveW = new Set((Array.isArray(wengines) ? wengines : Object.values(wengines || {})).map((w) => String(w.Id ?? w.id)));
  const out = { agents: {}, wengines: {}, icons: [] };
  for (const [id, e] of Object.entries(avatars || {})) {
    if (haveA.has(id) || !/^\d{4,5}$/.test(id)) continue;
    const a = agentEntry(id, e, locale?.agents?.[id]);
    if (!a) continue;
    out.agents[id] = a;
    if (e.Image) {
      const url = `https://enka.network${e.Image}`;
      out.icons.push({ url, rel: `assets/data/images/agents/${a.Icon}.webp` }, { url, rel: `assets/data/images/agents/thumbs/${a.Icon}.webp` });
    }
  }
  for (const [id, w] of Object.entries(weapons || {})) {
    if (haveW.has(id) || !/^\d{5}$/.test(id)) continue;
    const x = wengineEntry(id, w, locale?.wengines?.[id]);
    if (!x) continue;
    out.wengines[id] = x;
    if (w.ImagePath) out.icons.push({ url: `https://enka.network${w.ImagePath}`, rel: `assets/data/images/wengines/${x.Icon.replace(/\.png$/, '')}.webp` });
  }
  return out;
}

module.exports = { buildProvisional, agentEntry, wengineEntry, LV60 };
