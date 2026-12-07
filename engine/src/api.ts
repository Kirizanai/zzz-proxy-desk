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
    const composite = scoring.calculateCompositeBuildScore(
      agent.id, stats, discArr as any, wEngine || undefined, ref, ms,
      agent.name, agent.specialty, agent.element, level, undefined, undefined, undefined, input.preferredBuildType,
    );
    const buildType = discArr.length ? scoring.resolveBuildType(discArr as any, agent.id, input.preferredBuildType) : undefined;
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
        undefined, input.preferredBuildType, agent.specialty,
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
      return {
        slot, missing: !d, score: sc?.score ?? 0, grade: sc?.rating?.grade ?? '—',
        mainOk, currentMain: d?.mainStat?.type, idealMains: advice.idealMains,
        wantedSubs: advice.substats.slice(0, 4).map((a) => a.stat),
        missingSubs: advice.substats.slice(0, 4).map((a) => a.stat).filter((s) => !have.has(s)),
        deadSubs: dead,
      };
    }).sort((a, b) => (a.missing === b.missing ? 0 : a.missing ? -1 : 1) || (a.mainOk === b.mainOk ? 0 : a.mainOk ? 1 : -1) || a.score - b.score);

    if (composite?.rating) composite.rating = relabel(composite.rating);
    return {
      agent: pickAgent(agent), wEngine: wEngine ? pickW(wEngine) : null, level, mindscapeLevel: ms, wEngineRefinement: ref,
      buildType, availableBuildTypes: scoring.getAvailableBuildTypes(agent.id),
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
    slotAdvice,
  };
}
