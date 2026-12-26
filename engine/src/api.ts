/**
 * ZZZ Score engine — thin wrapper around the unmodified scoring code of
 * southxpaw/zzz.optimizer (services/, constants/, models/ are copied verbatim).
 * The only new logic here is wiring, plus the "which disc to change" helper.
 */
import { setLoader, HttpClient, Loader } from '../shims/http';
import { DbService } from '../shims/db.service';
import { ScoringService } from './services/scoring.service';
import { StatCalculatorService } from './services/stat-calculator.service';
import { SkillParserService } from './services/skill-parser.service';
import { DiscSetDataService } from './services/disc-set-data.service';
import { DataTransformerService } from './services/data-transformer.service';
import { DataMappingService } from './services/data-mapping.service';
import { EnkaApiService } from './services/enka-api.service';
import { SUBSTAT_ROLL_VALUES } from './constants/substat-rolls';
import { DISC_MAIN_STAT_MAX, MAIN_STAT_BY_SLOT } from './constants/main-stat-possibilities';
import { BUILD_SCORE_WEIGHTS, DISC_RATING_THRESHOLDS, BUILD_RATING_THRESHOLDS } from './constants/disc-scoring';
import { DISC_SET_EQUIPMENT_IDS } from './constants/disc-set-ids';

export const SLOTS = ['Drive1', 'Drive2', 'Drive3', 'Drive4', 'Drive5', 'Drive6'] as const;
export const FIXED_MAIN: Record<string, { type: string; value: number }> = {
  Drive1: { type: 'HP', value: 2200 },
  Drive2: { type: 'ATK', value: 316 },
  Drive3: { type: 'DEF', value: 184 },
};

/** Nano's own rank scale. Thresholds stay the upstream ones; only label + color change. */
const RANKS: Record<string, { label: string; color: string }> = {
  VH: { label: 'X', color: 'linear-gradient(120deg, #d7ff1e 0%, #ffe14d 45%, #ffb800 100%)' },
  PHT: { label: 'S+', color: '#ff4d6d' },
  SSS: { label: 'S', color: '#ffb800' },
  SS: { label: 'A+', color: '#d68bff' },
  S: { label: 'A', color: '#b85cff' },
  A: { label: 'B', color: '#33a6ff' },
  B: { label: 'C', color: '#45c9b5' },
  C: { label: 'D', color: '#8c8c8c' },
  D: { label: 'E', color: '#6e6e6e' },
  F: { label: 'F', color: '#505050' },
};
RANKS['VOID HUNTER'] = RANKS.VH;
RANKS.PHAETHON = RANKS.PHT;
export const RANK_ORDER = ['X', 'S+', 'S', 'A+', 'A', 'B', 'C', 'D', 'E', 'F'];
function relabel(rating: any) {
  if (!rating) return rating;
  const m = RANKS[rating.grade];
  return m ? { grade: m.label, color: m.color, minPoints: rating.minPoints } : { grade: rating.grade, color: rating.color };
}

export interface BuildInput {
  agentId: string;
  level?: number;
  mindscapeLevel?: number;
  wEngineId?: string | null;
  wEngineRefinement?: number;
  preferredBuildType?: string;
  discs: Record<string, any>; // Drive1..Drive6 -> upstream Disc model
}

export async function createEngine(loader: Loader, opts: { extraEquipmentIds?: string[] } = {}) {
  setLoader(loader);
  // Disc sets released after this build: their equipment files arrive with a data update.
  for (const id of opts.extraEquipmentIds || []) if (!DISC_SET_EQUIPMENT_IDS.includes(id)) DISC_SET_EQUIPMENT_IDS.push(id);
  const http = new HttpClient(loader) as any;
  const discSetData = new DiscSetDataService(http);
  const skillParser = new SkillParserService(http);
  const scoring = new ScoringService(http, skillParser, discSetData);
  const statCalc = new StatCalculatorService(discSetData, http);
  // ZZZ Score fix: count each HP/ATK/DEF/Anomaly Mastery % bonus once. Upstream re-applies the % formula after
  // passives and the W-Engine effect and counts the first pass's % gains a second time.
  (statCalc as any).idempotentPercent = true;
  const transformer = new DataTransformerService(new DataMappingService());

  // Same reference-data path as upstream DataImportService.importReferenceDataFromIndividualFiles
  const agentsData = await loader('assets/data/agents.json');
  const wEnginesIndex = await loader('assets/data/wengines.json');
  const agentsIndex: Record<string, any> = {};
  if (Array.isArray(agentsData)) agentsData.forEach((a: any) => (agentsIndex[String(a.id)] = a));
  else Object.assign(agentsIndex, agentsData);
  // ZZZ - Proxy Desk: agents and W-Engines the game data does not have yet come from provisional.json (built by the
  // app from the public name/stat files, see app/src/provisional.js). A real entry always wins.
  const provisional: any = await loader('assets/data/provisional.json').catch(() => null);
  const provisionalAgents = new Set<string>();
  for (const [id, a] of Object.entries<any>(provisional?.agents || {})) if (!agentsIndex[id]) { agentsIndex[id] = a; provisionalAgents.add(id); }
  const wIds = new Set(Object.values<any>(wEnginesIndex || {}).map((w: any) => String(w?.Id ?? w?.id)));
  for (const [id, w] of Object.entries<any>(provisional?.wengines || {})) if (!wIds.has(id)) (wEnginesIndex as any)[id] = w;
  const agents = Object.keys(agentsIndex)
    .map((id) => { try { return transformer.transformAgentWithDetailedStats(id, agentsIndex[id]); } catch { return null; } })
    .filter(Boolean) as any[];
  const wEngines = Object.keys(wEnginesIndex)
    .map((id) => { try { return transformer.transformWEngines({ [id]: wEnginesIndex[id] })[0]; } catch { return null; } })
    .filter(Boolean) as any[];
  const agentsById = new Map(agents.map((a) => [String(a.id), a]));
  const wById = new Map(wEngines.map((w) => [String(w.id), w]));

  await Promise.all([
    (scoring as any).loadAllData(),
    discSetData.loadDiscSetData(),
    (statCalc as any).mindscapeDataPromise,
  ]);
  const rawWeights = await loader('assets/data/agent-stat-weights.json');

  // ---- Role profiles, added by ZZZ - Proxy Desk: the game data only has damage profiles (CRIT, Anomaly), also for
  // supports and defenders. Support agents get "Support" (Apoyo) and Defense agents "Defense" (Defensa): a general
  // profile until the app passes the official HoYoLAB guide for that agent (setRoleGuide), whose main stats,
  // substats and targets it then follows. Their score has no estimated-damage part.
  const specOf = (a: any) => String(a?.specialty?.name || a?.specialty || '');
  const ROLE_OF: Record<string, string> = { Support: 'Support', Defense: 'Defense' };
  const SUB_STATS = ['HP%', 'DEF%', 'ATK%', 'CRIT_Rate', 'CRIT_DMG', 'ATK', 'HP', 'DEF', 'PEN', 'Anomaly_Proficiency'];
  const GENERAL: Record<string, { subs: Record<string, number>; mains: Record<string, string[]> }> = {
    Support: { subs: { 'ATK%': 1.42, ATK: 0.5, CRIT_Rate: 0.5, CRIT_DMG: 0.5, PEN: 0.17 }, mains: { Drive4: ['ATK%'], Drive5: ['ATK%'], Drive6: ['Energy_Regen', 'ATK%'] } },
    Defense: { subs: { 'DEF%': 1.42, DEF: 0.5, 'ATK%': 0.67, CRIT_Rate: 0.5, CRIT_DMG: 0.5, PEN: 0.17 }, mains: { Drive4: ['DEF%', 'ATK%'], Drive5: ['DEF%', 'ATK%'], Drive6: ['Impact', 'DEF%', 'Energy_Regen'] } },
  };
  function roleWeights(role: string, mains: Record<string, string[]>, subs: Record<string, number>) {
    const sub = (main: string) => Object.fromEntries(SUB_STATS.map((k) => [k, k === main ? 0 : subs[k] || 0]));
    const cw: any = { Drive1: { HP: { mainStatPoints: 3, substatWeights: sub('HP') } }, Drive2: { ATK: { mainStatPoints: 3, substatWeights: sub('ATK') } }, Drive3: { DEF: { mainStatPoints: 3, substatWeights: sub('DEF') } } };
    for (const slot of ['Drive4', 'Drive5', 'Drive6']) {
      cw[slot] = {};
      for (const m of (mains[slot]?.length ? mains[slot] : GENERAL[role].mains[slot])) cw[slot][m] = { mainStatPoints: 3, substatWeights: sub(m) };
    }
    return cw;
  }
  function applyRole(agentId: string, role: string, cw: any, breakpoints: any) {
    (scoring as any).setRoleProfile(agentId, role, cw, breakpoints);
    if (rawWeights?.agents) {
      const a = rawWeights.agents[agentId] || (rawWeights.agents[agentId] = { builds: {} });
      a.builds = { ...(a.builds || {}), [role]: { contextualWeights: cw } };
    }
  }
  for (const a of agents) { const role = ROLE_OF[specOf(a)]; if (role) applyRole(String(a.id), role, roleWeights(role, {}, GENERAL[role].subs), null); }
  // ---- Provisional profile, added by ZZZ - Proxy Desk: an agent the game data has no weights for yet (a new
  // release) gets the average profile of the agents of its specialty — Anomalía for Anomaly agents, Crítico for the
  // rest (Support and Defense agents already have their role profile above). It is replaced as soon as a data
  // update brings the agent's own weights.
  const provisionalProfiles = new Set<string>();
  const provisionalAvg = new Map<string, any>(); // the average profile given to each new agent (kept to undo a plan)
  function averageProfile(spec: string, type: string) {
    const peers = agents.filter((a) => specOf(a) === spec && rawWeights?.agents?.[String(a.id)]?.builds?.[type]?.contextualWeights).map((a) => rawWeights.agents[String(a.id)].builds[type].contextualWeights);
    const pool = peers.length ? peers : agents.map((a) => rawWeights?.agents?.[String(a.id)]?.builds?.[type]?.contextualWeights).filter(Boolean);
    if (!pool.length) return null;
    const cw: any = {};
    for (const slot of ['Drive1', 'Drive2', 'Drive3', 'Drive4', 'Drive5', 'Drive6']) {
      const mains = new Map<string, any[]>();
      for (const p of pool) for (const [m, v] of Object.entries<any>(p[slot] || {})) { if (!mains.has(m)) mains.set(m, []); mains.get(m)!.push(v); }
      cw[slot] = {};
      for (const [m, list] of mains) {
        if (list.length * 2 < pool.length && slot !== 'Drive1' && slot !== 'Drive2' && slot !== 'Drive3') continue; // a main most of them use
        const subs: Record<string, number> = {};
        for (const v of list) for (const [k, w] of Object.entries<any>(v.substatWeights || {})) subs[k] = (subs[k] || 0) + (Number(w) || 0) / list.length;
        for (const k of Object.keys(subs)) subs[k] = Math.round(subs[k] * 100) / 100;
        cw[slot][m] = { mainStatPoints: Math.round(list.reduce((n, v) => n + (Number(v.mainStatPoints) || 0), 0) / list.length), substatWeights: subs };
      }
    }
    return cw;
  }
  for (const a of agents) {
    const id = String(a.id), spec = specOf(a);
    if (ROLE_OF[spec] || rawWeights?.agents?.[id]?.builds?.CRIT || rawWeights?.agents?.[id]?.builds?.Anomaly) continue;
    const type = spec === 'Anomaly' ? 'Anomaly' : 'CRIT';
    const cw = averageProfile(spec, type);
    if (!cw) continue;
    provisionalAvg.set(id, cw);
    (scoring as any).setRoleProfile(id, type, cw, null);
    if (rawWeights?.agents) rawWeights.agents[id] = { ...(rawWeights.agents[id] || {}), builds: { ...(rawWeights.agents[id]?.builds || {}), [type]: { contextualWeights: cw } } };
    provisionalProfiles.add(id);
  }
  // Breakpoints (stat targets) for an agent that has none yet: the average of its specialty. HP, ATK and DEF targets
  // are scaled by the agent's own level-60 base, the rest (crit, anomaly, energy, impact, PEN) averaged as they are.
  const bpAll: Record<string, any> = (scoring as any).agentBreakpoints || {};
  const base60 = (id: string) => agentsIndex[id]?.lvl60_stats || {};
  const BASE_KEY: Record<string, string> = { hp: 'HpMax', atk: 'Attack', def: 'Defence' };
  for (const a of agents) {
    const id = String(a.id);
    if (bpAll[id]) continue;
    const peers = agents.filter((p) => specOf(p) === specOf(a) && bpAll[String(p.id)]?.breakpoints).map((p) => String(p.id));
    if (!peers.length) continue;
    const bp: any = {};
    for (const key of Object.keys(bpAll[peers[0]].breakpoints)) {
      const own = BASE_KEY[key] ? Number(base60(id)[BASE_KEY[key]]) || 0 : 0;
      const avg = (f: 'min' | 'optimal') => {
        const vals = peers.map((pid) => {
          const v = Number(bpAll[pid].breakpoints[key]?.[f]) || 0;
          const b = BASE_KEY[key] ? Number(base60(pid)[BASE_KEY[key]]) || 0 : 0;
          return BASE_KEY[key] && own && b ? (v / b) * own : v;
        });
        return Math.round(vals.reduce((n, v) => n + v, 0) / vals.length);
      };
      bp[key] = { min: avg('min'), optimal: avg('optimal') };
    }
    const sw: Record<string, number> = {};
    for (const pid of peers) for (const [k, w] of Object.entries<any>(bpAll[pid].statWeights || {})) sw[k] = (sw[k] || 0) + (Number(w) || 0) / peers.length;
    const priority = Object.entries(sw).sort((x, y) => y[1] - x[1]).map(([k]) => k);
    bpAll[id] = { name: a.name, breakpoints: bp, priorityStats: priority, statWeights: sw, provisional: true };
    if (!provisionalAgents.has(id)) provisionalProfiles.add(id);
  }
  const roleGuided = new Set<string>();
  // Plan of each agent as the last setRoleGuide saw it: its name and whether it was used (false = a damage plan).
  const rolePlans = new Map<string, { name: string | null; used: boolean }>();
  /**
   * HoYoLAB's plan for an agent is often a player's build, and some are damage builds (Nicole "M6, Anomaly").
   * A plan is used for the Apoyo/Defensa profile only when it looks like one: its name says support/defense, or it
   * does not say damage/anomaly and its disc 6 is not only Anomaly Mastery.
   */
  function planFitsRole(guide: any) {
    const name = String(guide?.name || '');
    if (/support|apoyo|soporte|defen[cs]|tank|stun|サポ|辅助|支援|防護|防护/i.test(name)) return true;
    if (/\b(dps|anomaly|anomal[ií]a|damage|dmg|da[ñn]o|attacker|atacante|carry)\b|アノマリー|異常|异常|输出|輸出|アタッカー/i.test(name)) return false;
    const d6 = ((guide?.mains || []).find((m: any) => m?.slot === 'Drive6')?.wanted || []).filter((x: any) => typeof x === 'string');
    if (d6.length && d6.every((x: string) => x === 'Anomaly_Mastery')) return false;
    return true;
  }
  /**
   * guide: { name, mains: [{ slot, wanted: [stat] }], subs: [stat, in priority order], targets: [{ key, goal }] }, where key is
   * a breakpoint name (atk, def, energyRegen, impact…). null puts the general profile back. Only Support and Defense
   * agents. Returns false when the plan is a damage plan and the general profile is used instead.
   */
  function setRoleGuide(agentId: string, guide: any) {
    agentId = String(agentId);
    const agent = agentsById.get(agentId);
    const role = agent && ROLE_OF[specOf(agent)];
    if (!role) return false;
    const general = () => { applyRole(agentId, role, roleWeights(role, {}, GENERAL[role].subs), null); roleGuided.delete(agentId); };
    if (!guide) { general(); rolePlans.delete(agentId); return true; }
    const planName = typeof guide.name === 'string' && guide.name.trim() ? guide.name.trim().slice(0, 80) : null;
    if (!planFitsRole(guide)) { general(); rolePlans.set(agentId, { name: planName, used: false }); return false; }
    rolePlans.set(agentId, { name: planName, used: true });
    const mains = guideMains(guide);
    const subs = guideSubs(guide);
    if (!Object.keys(subs).length) Object.assign(subs, GENERAL[role].subs);
    applyRole(agentId, role, roleWeights(role, mains, subs), guideBreakpoints(agentId, guide, mains, subs));
    roleGuided.add(agentId);
    return true;
  }
  // What a HoYoLAB plan asks for, in the game data's own scale (its top stat goes up to 1.42), so a well-rolled disc
  // of a plan scores like a well-rolled disc of the data's profiles.
  function guideMains(guide: any) {
    const mains: Record<string, string[]> = {};
    for (const m of guide?.mains || []) if (['Drive4', 'Drive5', 'Drive6'].includes(m?.slot)) mains[m.slot] = (m.wanted || []).filter((x: any) => typeof x === 'string');
    return mains;
  }
  function guideSubs(guide: any) {
    const order = [1.42, 1, 0.67, 0.5, 0.33, 0.25];
    const subs: Record<string, number> = {};
    (guide?.subs || []).filter((x: any) => SUB_STATS.includes(x)).forEach((x: string, i: number) => { subs[x] = order[i] ?? 0.25; });
    // A flat stat is worth about a third of its % version when the plan only names the %.
    for (const [pct, flat] of [['ATK%', 'ATK'], ['HP%', 'HP'], ['DEF%', 'DEF']]) if (subs[pct] && !subs[flat]) subs[flat] = Math.round(subs[pct] * 0.35 * 100) / 100;
    return subs;
  }
  function guideBreakpoints(agentId: string, guide: any, mains: Record<string, string[]>, subs: Record<string, number>) {
    const base = (scoring as any).getAgentBreakpoints(agentId);
    if (!base || !(guide?.targets || []).length) return null;
    const bp = JSON.parse(JSON.stringify(base));
    for (const t of guide.targets) {
      if (!t || !(t.key in bp.breakpoints) || !(Number(t.goal) > 0)) continue;
      const goal = Number(t.goal);
      bp.breakpoints[t.key] = { min: Math.round(goal * 0.85 * 100) / 100, optimal: goal };
    }
    bp.priorityStats = [...new Set([...Object.values(mains).flat(), ...Object.keys(subs).filter((k) => subs[k] >= 0.5)])];
    return bp;
  }

  /**
   * ZZZ - Proxy Desk: the agent's HoYoLAB plan as a profile, for agents scored by damage (Support and Defense agents
   * already follow their plan, see setRoleGuide).
   *  - always: an extra "Plan" profile, shown next to the others and used only when picked by hand;
   *  - for a new agent the game data has no weights for yet: its provisional profile follows the plan instead of the
   *    average of its specialty.
   * guide as in setRoleGuide; null takes the plan away. Returns whether a plan profile is in place.
   */
  const planInfo = new Map<string, string | null>();
  const provisionalByPlan = new Map<string, string | null>();
  function setPlan(agentId: string, guide: any) {
    agentId = String(agentId);
    const agent = agentsById.get(agentId);
    if (!agent || ROLE_OF[specOf(agent)]) return false;
    const subs = guideSubs(guide);
    const own = rawWeights?.agents?.[agentId]?.builds || {};
    const mainType = Object.keys(own).find((k) => k !== 'Plan');
    if (!guide || !Object.keys(subs).length || !mainType) {
      (scoring as any).removeProfile(agentId, 'Plan');
      if (rawWeights?.agents?.[agentId]?.builds?.Plan) delete rawWeights.agents[agentId].builds.Plan;
      planInfo.delete(agentId);
      if (provisionalByPlan.has(agentId) && provisionalAvg.has(agentId)) { applyRole(agentId, mainType || 'CRIT', provisionalAvg.get(agentId), null); provisionalByPlan.delete(agentId); }
      return false;
    }
    const mains = guideMains(guide);
    const sub = (main: string) => Object.fromEntries(SUB_STATS.map((k) => [k, k === main ? 0 : subs[k] || 0]));
    const base = provisionalAvg.get(agentId) || own[mainType]?.contextualWeights || {};
    const cw: any = { Drive1: { HP: { mainStatPoints: 3, substatWeights: sub('HP') } }, Drive2: { ATK: { mainStatPoints: 3, substatWeights: sub('ATK') } }, Drive3: { DEF: { mainStatPoints: 3, substatWeights: sub('DEF') } } };
    for (const slot of ['Drive4', 'Drive5', 'Drive6']) {
      cw[slot] = {};
      if (mains[slot]?.length) for (const m of mains[slot]) cw[slot][m] = { mainStatPoints: 3, substatWeights: sub(m) };
      else for (const [m, v] of Object.entries<any>(base[slot] || {})) cw[slot][m] = { mainStatPoints: v.mainStatPoints, substatWeights: sub(m) };
    }
    const name = typeof guide.name === 'string' && guide.name.trim() ? guide.name.trim().slice(0, 80) : null;
    applyRole(agentId, 'Plan', cw, guideBreakpoints(agentId, guide, mains, subs));
    planInfo.set(agentId, name);
    // A new agent without its own weights: its provisional profile follows the plan.
    if (provisionalAvg.has(agentId)) { applyRole(agentId, mainType, cw, null); provisionalByPlan.set(agentId, name); }
    return true;
  }
  /**
   * Which profile scores a build: one picked by hand (if the agent has it); else the role profile for Support and
   * Defense agents; else the disc-based choice between CRIT and Anomaly (scoring.resolveBuildType).
   */
  function profileFor(agent: any, preferred?: string) {
    const builds = rawWeights?.agents?.[String(agent.id)]?.builds || {};
    if (preferred && preferred in builds) return { profile: preferred, why: 'picked' };
    const role = ROLE_OF[specOf(agent)];
    if (role && builds[role]) return { profile: role, why: 'role' };
    return { profile: preferred, why: Object.keys(builds).filter((k) => k !== 'Plan').length > 1 ? 'discs' : 'only' };
  }

  const db = new DbService();
  db.agents = agents;
  db.wengines = wEngines;
  const enka = new EnkaApiService(http, db as any);

  /** Ideal main stats + substat priorities for a slot, from upstream contextual weights. */
  function slotAdvice(agentId: string, buildType: string | undefined, slot: string, currentMain?: string) {
    const builds = rawWeights?.agents?.[agentId]?.builds || {};
    const b = builds[buildType || ''] || builds[Object.keys(builds)[0]];
    const ctx = b?.contextualWeights?.[slot] || {};
    const mains = Object.entries(ctx)
      .map(([stat, v]: any) => ({ stat, points: v?.mainStatPoints ?? 0, sub: v?.substatWeights || {} }))
      .sort((a, b) => b.points - a.points);
    const best = mains[0];
    const idealMains = mains.filter((m) => best && m.points === best.points).map((m) => m.stat);
    // Substat wishes depend on the main stat: use the disc's own main if it is an ideal one.
    const ref = (currentMain && idealMains.includes(currentMain) && mains.find((m) => m.stat === currentMain)) || best;
    const subs = ref
      ? Object.entries(ref.sub as Record<string, number>)
          .filter(([s, w]) => w > 0 && s !== ref.stat)
          .sort((a, b) => b[1] - a[1])
          .map(([stat, weight]) => ({ stat, weight }))
      : [];
    return { idealMains, mainPoints: Object.fromEntries(mains.map((m) => [m.stat, m.points])), substats: subs };
  }

  /** Resolved inputs shared by evaluate() and the stat views. */
  function resolve(input: BuildInput) {
    const agent = agentsById.get(String(input.agentId));
    if (!agent) throw new Error(`Agente desconocido: ${input.agentId}`);
    const wEngine = input.wEngineId ? wById.get(String(input.wEngineId)) || null : null;
    const discs: Record<string, any> = {};
    for (const s of SLOTS) if (input.discs?.[s]) discs[s] = input.discs[s];
    return { agent, wEngine, level: input.level ?? 60, ms: input.mindscapeLevel ?? 0, ref: Math.max(1, Math.min(5, input.wEngineRefinement ?? 1)), discs };
  }
  type StatFlags = { wengine?: boolean; mindscape?: boolean; passives?: boolean; fourPiece?: boolean };
  // ZZZ Score: passive stat conversions that the in-game agent menu already shows (checked against
  // HoYoLAB's official numbers). Every other passive only counts in combat. Sunbringer: CRIT Rate from CRIT DMG.
  const MENU_CONVERSIONS: Record<string, string[]> = { '1601': ['CRITRateBonus'] };
  const BUFF_STAT: Record<string, string> = { CRITRateBonus: 'critRate', CRITDMGBonus: 'critDmg' };
  function addMenuConversions(agent: any, st: any) {
    const types = MENU_CONVERSIONS[String(agent.id)];
    if (!types) return st;
    for (const b of agent.scoring?.buffs || []) {
      const key = BUFF_STAT[b.type];
      if (!b.condition || !key || !types.includes(b.type)) continue;
      let v = Math.max(0, (st[b.condition.sourceStat] ?? 0) - b.condition.threshold) * b.condition.ratio;
      if (b.condition.cap !== undefined) v = Math.min(v, b.condition.cap);
      st[key] = (st[key] ?? 0) + v;
    }
    return st;
  }
  /** Stats with any mix of combat bonuses. All off = in-game agent screen (base + W-Engine + discs + 2-piece). */
  function statsWith(input: BuildInput, f: StatFlags = {}) {
    const x = resolve(input);
    statCalc.clearCache();
    try {
      const st = statCalc.calculateFinalStats(x.agent, x.level, x.wEngine, x.discs as any, x.ms, x.ref, !!f.wengine, !!f.mindscape, !!f.passives, {}, true, !!f.fourPiece);
      // With passives on, the conversions are already in; without them, add the ones the menu shows.
      return f.passives ? st : addMenuConversions(x.agent, { ...st });
    } finally {
      statCalc.clearCache();
    }
  }
  const STAT_KEYS = ['hp', 'atk', 'def', 'impact', 'critRate', 'critDmg', 'anomalyMastery', 'anomalyProficiency', 'pen', 'penRatio', 'energyRegen', 'sheerForce'];
  /** What each group of combat bonuses adds on its own over the in-game screen stats. */
  function battleParts(input: BuildInput) {
    const x = resolve(input);
    const screen: any = statsWith(input, {});
    const delta = (f: StatFlags) => {
      const st: any = statsWith(input, f);
      const out: Record<string, number> = {};
      for (const k of STAT_KEYS) { const d = Math.round(((st[k] ?? 0) - (screen[k] ?? 0)) * 10) / 10; if (Math.abs(d) >= 0.1) out[k] = d; }
      return out;
    };
    const sets: Record<string, number> = {};
    for (const d of Object.values(x.discs) as any[]) if (d?.set) sets[d.set] = (sets[d.set] || 0) + 1;
    const w = x.wEngine as any;
    const wReason = !w ? 'none' : w.specialty !== x.agent.specialty ? 'specialty' : !(w.effect?.properties?.length) ? 'noStats' : null;
    return {
      wengine: { applies: !wReason, reason: wReason, name: w?.name || null, refinement: x.ref, delta: wReason ? {} : delta({ wengine: true }) },
      mindscape: { applies: x.ms > 0, level: x.ms, delta: x.ms > 0 ? delta({ mindscape: true }) : {} },
      passives: { applies: !!(x.agent as any).scoring?.buffs?.length, delta: delta({ passives: true }) },
      fourPiece: { applies: Object.values(sets).some((n) => n >= 4), sets: Object.entries(sets).filter(([, n]) => n >= 4).map(([n]) => n), delta: delta({ fourPiece: true }) },
    };
  }

  function evaluate(input: BuildInput) {
    const agent = agentsById.get(String(input.agentId));
    if (!agent) throw new Error(`Agente desconocido: ${input.agentId}`);
    const wEngine = input.wEngineId ? wById.get(String(input.wEngineId)) || null : null;
    const level = input.level ?? 60;
    const ms = input.mindscapeLevel ?? 0;
    const ref = Math.max(1, Math.min(5, input.wEngineRefinement ?? 1));
    const discs: Record<string, any> = {};
    for (const s of SLOTS) if (input.discs?.[s]) discs[s] = input.discs[s];
    const discArr = Object.values(discs);

    statCalc.clearCache();
    const stats = statCalc.calculateFinalStats(agent, level, wEngine, discs as any, ms, ref, true, true, true, {}, true, true);
    // What the in-game agent screen shows: base + W-Engine base/substat + discs + 2-piece bonuses
    // (no W-Engine passive, Mindscape, agent passives or 4-piece effects). Same as the site's "In-Game Stats".
    const screenStats = statsWith(input, {});
    const { profile, why: profileWhy } = profileFor(agent, input.preferredBuildType);
    const composite = scoring.calculateCompositeBuildScore(
      agent.id, stats, discArr as any, wEngine || undefined, ref, ms,
      agent.name, agent.specialty, agent.element, level, undefined, undefined, undefined, profile,
    );
    const buildType = discArr.length ? scoring.resolveBuildType(discArr as any, agent.id, profile) : undefined;
    const discScores: Record<string, any> = {};
    for (const s of SLOTS) {
      if (!discs[s]) { discScores[s] = null; continue; }
      const r = scoring.calculateDiscScore(discs[s], agent.id, buildType);
      discScores[s] = { score: r.score, rating: relabel(r.rating), breakdown: r.breakdown };
    }
    let feedback: any[] = [];
    try {
      feedback = scoring.generateBuildFeedback(
        agent.id, stats, discs as any, !!wEngine, !!wEngine && wEngine.specialty === agent.specialty,
        undefined, profile, agent.specialty,
      );
    } catch { feedback = []; }

    // "Qué disco cambiar": rank slots by disc score, flag off-meta main stats.
    const upgrades = SLOTS.map((slot) => {
      const d = discs[slot];
      const advice = slotAdvice(agent.id, buildType, slot, d?.mainStat?.type);
      const sc = discScores[slot];
      const mainOk = !d || ['Drive1', 'Drive2', 'Drive3'].includes(slot) || advice.idealMains.includes(d.mainStat.type);
      const have = new Set((d?.subStats || []).map((x: any) => x.type));
      const dead = (d?.subStats || []).filter((x: any) => !advice.substats.some((a) => a.stat === x.type)).map((x: any) => x.type);
      // Only substats that really count are recommended (weight 0.5 or more); some profiles give a little weight to
      // stats the agent barely uses (crit on an anomaly build), and those must not show up as advice.
      const useful = advice.substats.filter((a) => a.weight >= 0.5).slice(0, 4).map((a) => a.stat);
      return {
        slot, missing: !d, score: sc?.score ?? 0, grade: sc?.rating?.grade ?? '—',
        mainOk, currentMain: d?.mainStat?.type, idealMains: advice.idealMains,
        wantedSubs: useful,
        missingSubs: useful.filter((s) => !have.has(s)),
        deadSubs: dead,
      };
    }).sort((a, b) => (a.missing === b.missing ? 0 : a.missing ? -1 : 1) || (a.mainOk === b.mainOk ? 0 : a.mainOk ? 1 : -1) || a.score - b.score);

    if (composite?.rating) composite.rating = relabel(composite.rating);
    return {
      agent: pickAgent(agent), wEngine: wEngine ? pickW(wEngine) : null, level, mindscapeLevel: ms, wEngineRefinement: ref,
      buildType, availableBuildTypes: scoring.getAvailableBuildTypes(agent.id), roleGuided: roleGuided.has(String(agent.id)), supportGuided: roleGuided.has(String(agent.id)), rolePlan: rolePlans.get(String(agent.id)) || null, profileWhy,
      // 'data': the agent is not in the game data yet (provisional stats); 'profile': it is, but without its own weights.
      provisional: provisionalAgents.has(String(agent.id)) ? 'data' : provisionalProfiles.has(String(agent.id)) ? 'profile' : null,
      provisionalPlan: provisionalByPlan.has(String(agent.id)) ? provisionalByPlan.get(String(agent.id)) || '' : null,
      plan: planInfo.has(String(agent.id)) ? { name: planInfo.get(String(agent.id)) || null } : null,
      stats, screenStats, composite, discScores, feedback, upgrades, discs, preferredBuildType: input.preferredBuildType || null,
    };
  }

  const pickAgent = (a: any) => ({ id: String(a.id), name: a.name, element: a.element, specialty: a.specialty, rarity: a.rarity, icon: a.icon, elementIcon: a.elementIcon, specialtyIcon: a.specialtyIcon, faction: a.faction });
  const pickW = (w: any) => ({ id: String(w.id), name: w.name, rarity: w.rarity, specialty: w.specialty, icon: w.icon });

  return {
    version: (await loader('upstream-version').catch(() => null)) || null,
    agents: agents.map(pickAgent).sort((a, b) => a.name.localeCompare(b.name)),
    wEngines: wEngines.map(pickW).sort((a, b) => a.name.localeCompare(b.name)),
    discSetNames: Object.keys(discSetData.getDiscSetEquipmentData()).sort(),
    discSetIcons: Object.fromEntries(Object.entries(discSetData.getDiscSetEquipmentData()).map(([name, d]: any) => [
      name, d?.Icon ? `assets/data/images/discs/${String(d.Icon).split('/').pop().replace(/\.png$/i, '.webp')}` : null,
    ])),
    rankOrder: RANK_ORDER,
    constants: { SLOTS, FIXED_MAIN, SUBSTAT_ROLL_VALUES, DISC_MAIN_STAT_MAX, MAIN_STAT_BY_SLOT, BUILD_SCORE_WEIGHTS, DISC_RATING_THRESHOLDS, BUILD_RATING_THRESHOLDS },
    /** Raw Enka /api/zzz/uid response -> builds (upstream parser, unchanged). */
    async parseEnka(uid: string, json: any) {
      const res = await (enka as any).transformEnkaData(uid, json);
      res.builds = res.builds.map((b: any) => ({
        agentId: b.agentId, level: b.level, mindscapeLevel: b.mindscapeLevel,
        wEngineId: b.wEngine ? String(b.wEngine.id) : null, wEngineRefinement: b.wEngineRefinement, discs: b.discs,
      }));
      return res;
    },
    evaluate,
    statsWith,
    battleParts,
    setRoleGuide,
    setPlan,
    setSupportGuide: setRoleGuide,
    slotAdvice,
  };
}
