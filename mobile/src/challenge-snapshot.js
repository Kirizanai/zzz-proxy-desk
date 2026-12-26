'use strict';

const text = (value, max = 80) => typeof value === 'string' ? value.slice(0, max) : null;
const integer = (value, min, max) => typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : null;
const timestamp = (value) => integer(value, 0, 8_640_000_000_000_000);
const points = (value) => integer(value, 0, 100_000_000);
const rank = (value) => text(value, 16) ?? (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null);

function cleanTeam(team) {
  if (!team || !['assault', 'fifth', 'fourth', 'floor'].includes(team.group)) return null;
  const agents = Array.isArray(team.agents) ? team.agents.slice(0, 4)
    .filter((agent) => /^\d{3,6}$/.test(String(agent?.id))).map((agent) => ({ id: String(agent.id) })) : [];
  return {
    group: team.group, agents, boss: text(team.boss), rating: text(team.rating, 12),
    score: points(team.score), maxScore: points(team.maxScore),
    star: integer(team.star, 0, 9), totalStar: integer(team.totalStar, 1, 9),
    room: integer(team.room, 1, 100), floor: integer(team.floor, 1, 100),
    node: integer(team.node, 1, 8), time: integer(team.time, 0, 86_400),
  };
}

function cleanChallenge(data, kind) {
  if (!data || data.kind !== kind || !Array.isArray(data.teams)) return null;
  const summary = data.summary || {};
  const ratings = Object.fromEntries(Object.entries(summary.ratings || {}).slice(0, 12)
    .filter(([key, value]) => /^[a-zA-Z0-9+-]{1,8}$/.test(key) && integer(value, 0, 100) !== null));
  return {
    kind, version: data.version === 'v1' ? 'v1' : 'v2', hasData: data.hasData === true,
    start: timestamp(data.start), end: timestamp(data.end),
    summary: {
      rating: text(summary.rating, 12), ratings, score: points(summary.score), maxScore: points(summary.maxScore),
      maxFloor: integer(summary.maxFloor, 1, 100), star: integer(summary.star, 0, 100), rankPercent: rank(summary.rankPercent),
    },
    teams: data.teams.slice(0, 24).map(cleanTeam).filter(Boolean),
  };
}

function cleanChallengeSnapshot(data) {
  const at = timestamp(data?.at);
  if (!at) return null;
  const shiyu = cleanChallenge(data.shiyu, 'shiyu');
  const assault = cleanChallenge(data.assault, 'assault');
  if (!shiyu && !assault) return null;
  return { at, shiyu, assault };
}

function mergeChallengeSnapshots(existing, incoming) {
  const next = { ...existing };
  for (const period of ['cur', 'prev']) {
    const snapshot = cleanChallengeSnapshot(incoming?.[period]);
    if (!snapshot || snapshot.at < (next[period]?.at || 0)) continue;
    next[period] = {
      ...snapshot,
      shiyu: snapshot.shiyu ?? next[period]?.shiyu ?? null,
      assault: snapshot.assault ?? next[period]?.assault ?? null,
    };
  }
  return next;
}

module.exports = { cleanChallengeSnapshot, mergeChallengeSnapshots };
