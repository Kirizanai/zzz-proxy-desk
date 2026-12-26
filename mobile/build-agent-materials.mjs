import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

// Refresh when the bundled agent roster changes. The APK build uses the checked-in snapshot.
const source = 'https://static.nanoka.cc/zzz/3.5.1+21085242/';
const bundled = JSON.parse(await fs.readFile(new URL('../app/data/assets/data/agents.json', import.meta.url), 'utf8'));
const agentIds = [...new Set(bundled.map((agent) => agent.id))].sort((a, b) => a - b);
const getData = async (path) => {
  const response = await fetch(new URL(path, source), { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
};
const itemDetails = await getData('en/item.json');
const names = new Map();

function materialsFor(agent) {
  const promotions = Object.values(agent.level || {}).map((level) => level.materials);
  const skills = Object.values(agent.skill || {}).map((skill) => skill.material);
  const core = Object.values(agent.passive?.materials || {});
  assert(promotions.length >= 6 && skills.length === 5 && core.length === 6, `Incomplete upgrade data for ${agent.name}`);
  assert(skills.every((skill) => Object.keys(skill || {}).length >= 11), `Incomplete skills for ${agent.name}`);
  assert(agent.level_exp?.length >= 59, `Missing level progression for ${agent.name}`);
  const seniorLogs = Math.ceil(agent.level_exp.slice(0, 59).reduce((sum, xp) => sum + xp, 0) / 3000);
  const totals = { 300003: seniorLogs };
  for (const costs of [...promotions, ...skills.flatMap((skill) => Object.values(skill)), ...core]) {
    for (const [id, count] of Object.entries(costs || {})) totals[id] = (totals[id] || 0) + count;
  }
  for (const id of Object.keys(totals)) {
    const name = itemDetails[id]?.name;
    assert(typeof name === 'string' && name, `Unknown material ${id} for ${agent.name}`);
    names.set(id, name);
  }
  return totals;
}

const agents = {};
for (let offset = 0; offset < agentIds.length; offset += 8) {
  const batch = agentIds.slice(offset, offset + 8);
  const records = await Promise.all(batch.map((id) => getData(`en/character/${id}.json`)));
  for (const agent of records) agents[agent.id] = materialsFor(agent);
}

const items = JSON.stringify(Object.fromEntries(names), null, 2).replaceAll('\n', '\n  ');
const rows = Object.entries(agents).map(([id, totals]) => `    "${id}": ${JSON.stringify(totals)}`);
const snapshot = `{\n  "source": ${JSON.stringify(source)},\n  "items": ${items},\n  "agents": {\n${rows.join(',\n')}\n  }\n}\n`;
await fs.writeFile(new URL('./src/agent-materials.json', import.meta.url), snapshot);
console.log(`Bundled material totals for ${agentIds.length} agents (${names.size} items).`);
