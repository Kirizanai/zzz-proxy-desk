'use strict';

/**
 * For every complete build and every slot, swap in a "good" disc (S, +15, same set,
 * ideal main, the 4 substats that help most, rolls 3/2/2/2) and measure the build
 * score gain. Group by set + slot + main and rank by total gain across agents.
 */
function computeFarm(engine, buildEntries) {
  const groups = new Map();
  let agentsUsed = 0;
  for (const [agentId, b] of buildEntries) {
    let base;
    try { base = engine.evaluate(b.input); } catch { continue; }
    if (base.composite.rating.grade === 'INCOMPLETE') continue;
    agentsUsed++;
    for (const u of base.upgrades) {
      const cur = b.input.discs[u.slot];
      if (!cur) continue;
      const main = u.mainOk ? cur.mainStat.type : u.idealMains[0];
      if (!main) continue;
      const adv = engine.slotAdvice(agentId, base.buildType, u.slot, main);
      const subs = adv.substats.filter((x) => engine.constants.SUBSTAT_ROLL_VALUES[x.stat]).slice(0, 4);
      if (subs.length < 4) continue;
      const rolls = [3, 2, 2, 2];
      const fixed = engine.constants.FIXED_MAIN[u.slot];
      const disc = {
        uid: `farm-${agentId}-${u.slot}`, slot: u.slot, set: cur.set, rarity: 'S', level: 15, lock: false,
        mainStat: { type: main, value: fixed ? fixed.value : engine.constants.DISC_MAIN_STAT_MAX[u.slot][main] },
        subStats: subs.map((x, i) => ({ type: x.stat, rolls: rolls[i], value: Math.round(engine.constants.SUBSTAT_ROLL_VALUES[x.stat] * rolls[i] * 10) / 10 })),
      };
      let after;
      try { after = engine.evaluate({ ...b.input, discs: { ...b.input.discs, [u.slot]: disc } }); } catch { continue; }
      const gain = Math.round((after.composite.score - base.composite.score) * 10) / 10;
      if (!(gain > 0.2)) continue;
      const key = `${cur.set}|${u.slot}|${main}`;
      const g = groups.get(key) || { set: cur.set, slot: u.slot, main, total: 0, agents: [], subs: new Map() };
      g.total = Math.round((g.total + gain) * 10) / 10;
      g.agents.push({ agentId, name: base.agent.name, icon: base.agent.icon, gain, from: base.composite.score, to: after.composite.score, fromGrade: base.composite.rating.grade, toGrade: after.composite.rating.grade });
      for (const x of subs) g.subs.set(x.stat, (g.subs.get(x.stat) || 0) + 1);
      groups.set(key, g);
    }
  }
  const list = [...groups.values()].map((g) => ({ ...g, agents: g.agents.sort((a, b) => b.gain - a.gain), subs: [...g.subs.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s).slice(0, 4) }))
    .sort((a, b) => b.total - a.total).slice(0, 12);
  return { agentsUsed, list, setIcons: engine.discSetIcons };
}

/** Best main stat per slot and substat priority for an agent, from the scoring weights. */
function agentPlan(engine, agentId) {
  const base = engine.evaluate({ agentId, level: 60, mindscapeLevel: 0, wEngineId: null, wEngineRefinement: 1, discs: {} });
  const buildType = base.buildType;
  const SL = engine.constants.SLOTS;
  const slots = SL.map((slot) => {
    const fixed = engine.constants.FIXED_MAIN[slot];
    const a = engine.slotAdvice(agentId, buildType, slot);
    const main = fixed ? fixed.type : a.idealMains[0];
    const sub = engine.slotAdvice(agentId, buildType, slot, main);
    return { slot, mains: fixed ? [fixed.type] : a.idealMains, subs: sub.substats.slice(0, 5).map((x) => x.stat) };
  });
  // Disc sets barely move the score, so they are not ranked here: they come from the official HoYoLAB guide.
  return { agentId, buildType, slots, setIcons: engine.discSetIcons };
}

module.exports = { computeFarm, agentPlan };
