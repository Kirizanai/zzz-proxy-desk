'use strict';
/**
 * Shiyu Defense (hadal_info_v2, versions v1 and v2) and Deadly Assault (hadal_mem_detail_v2) from the
 * HoYoLAB Battle Chronicle, normalized into teams of agent ids with their result.
 */
const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));

/** HoYoLAB sends times as {year, month, day, hour, minute, second} (server time) or epoch seconds. */
function toTime(t) {
  if (!t) return null;
  if (typeof t === 'number' || /^\d+$/.test(String(t))) { const n = Number(t); return n > 1e12 ? n : n * 1000; }
  if (typeof t === 'object' && t.year) return Date.UTC(t.year, (t.month || 1) - 1, t.day || 1, t.hour || 0, t.minute || 0, t.second || 0);
  const d = Date.parse(t); return isNaN(d) ? null : d;
}
const agentsOf = (list) => (list || []).map((a) => ({ id: String(a.id), level: num(a.level), mindscape: num(a.rank) })).filter((a) => a.id && a.id !== 'undefined');
const bangbooOf = (b) => (b && b.id ? { id: String(b.id), level: num(b.level), rarity: b.rarity || null } : null);

function parseShiyu(raw) {
  if (!raw) return null;
  const ver = raw.hadal_ver || (raw.hadal_info_v2 ? 'v2' : raw.hadal_info_v1 ? 'v1' : raw.all_floor_detail ? 'v1' : 'v2');
  const d = raw[`hadal_info_${ver}`] || raw;
  const out = { kind: 'shiyu', version: ver, start: toTime(d.hadal_begin_time), end: toTime(d.hadal_end_time), hasData: false, summary: {}, teams: [] };
  if (ver === 'v1') {
    const floors = d.all_floor_detail || [];
    out.hasData = !!d.has_data && floors.length > 0;
    out.summary = { maxFloor: num(d.max_layer), ratings: Object.fromEntries((d.rating_list || []).map((r) => [r.rating, num(r.times)])) };
    for (const f of floors) {
      for (const [k, node] of [['1', f.node_1], ['2', f.node_2]]) {
        if (!node) continue;
        out.teams.push({ group: 'floor', floor: num(f.layer_index), node: Number(k), rating: f.rating || null, score: null, maxScore: null, time: num(node.battle_time), agents: agentsOf(node.avatars), bangboo: bangbooOf(node.buddy) });
      }
    }
  } else {
    const b = d.brief || null;
    out.summary = b ? { rating: b.rating || null, score: num(b.score), maxScore: num(b.max_score), rankPercent: b.rank_percent ?? null, time: num(b.battle_time) } : {};
    const fifth = d.fitfh_layer_detail || d.fifth_layer_detail || null; // HoYoLAB really spells it "fitfh"
    for (const [i, l] of (fifth?.layer_challenge_info_list || []).entries()) {
      out.teams.push({ group: 'fifth', room: i + 1, rating: l.rating || null, score: num(l.score), maxScore: num(l.max_score), time: num(l.battle_time), agents: agentsOf(l.avatar_list), bangboo: bangbooOf(l.buddy), buff: l.buffer?.title || null });
    }
    const fourth = d.fourth_layer_detail || null;
    for (const [i, l] of (fourth?.layer_challenge_info_list || []).entries()) {
      out.teams.push({ group: 'fourth', room: i + 1, rating: fourth.rating || null, score: null, maxScore: null, time: num(l.battle_time), agents: agentsOf(l.avatar_list), bangboo: bangbooOf(l.buddy) });
    }
    out.hasData = out.teams.length > 0 || !!b;
  }
  return out;
}

function parseAssault(d) {
  if (!d) return null;
  const list = (d.list || []).map((c) => ({
    group: 'assault', boss: c.boss?.[0]?.name || c.boss?.name || null, score: num(c.score), star: num(c.star), totalStar: num(c.total_star) || 3,
    buffs: (c.buffer || []).map((x) => x.name).filter(Boolean), agents: agentsOf(c.avatar_list), bangboo: bangbooOf(c.buddy), at: toTime(c.challenge_time),
  }));
  return {
    kind: 'assault', start: toTime(d.start_time), end: toTime(d.end_time), hasData: !!d.has_data && list.length > 0,
    summary: { score: num(d.total_score), star: num(d.total_star), rankPercent: d.rank_percent ?? null, maxScore: num(d.total_max_score) },
    teams: list,
  };
}

/** Lowest-scoring agent of a team among those with a complete build in the app. */
function weakest(team, scoreOf) {
  let w = null;
  for (const a of team.agents) {
    const s = scoreOf(a.id);
    if (s == null) continue;
    if (!w || s < w.score) w = { id: a.id, score: s };
  }
  return w;
}

module.exports = { parseShiyu, parseAssault, weakest, toTime };
