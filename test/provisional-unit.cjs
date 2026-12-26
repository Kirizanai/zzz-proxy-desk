// New agents before the game data has them: provisional entries from the public stat files (app/src/provisional.js),
// the engine's provisional profile and stat targets, and the icon download (data-updater ensureProvisionalIcons).
// run: node test/provisional-unit.cjs
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { buildProvisional } = require('../app/src/provisional');
const updater = require('../app/src/data-updater');
const { createEngine } = require('../app/src/engine.cjs');

const DATA = path.join(__dirname, '../app/data');
const D = (f) => JSON.parse(fs.readFileSync(path.join(DATA, 'assets/data', f), 'utf8'));
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures-enka-stats.json'), 'utf8'));
let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) { passes++; console.log('PASS', name); } else { fails++; console.log('FAIL', name, extra); } };

(async () => {
  const locale = D('locale.json'), agents = D('agents.json'), wengines = D('wengines.json');
  const p = buildProvisional({ avatars: FX.avatars, weapons: FX.weapons, locale, agents, wengines });
  // Only what the game data lacks: Kafka and her W-Engine, not Yixuan / Miyabi / Qingming Birdcage.
  check('only missing agents become provisional', Object.keys(p.agents).join() === '1651', Object.keys(p.agents).join());
  check('only missing W-Engines become provisional', Object.keys(p.wengines).join() === '14165', Object.keys(p.wengines).join());
  const k = p.agents['1651'];
  check('Kafka: S, Electric, Anomaly', k.rarity === 'S' && k.element.name === 'Electric' && k.specialty.name === 'Anomaly', JSON.stringify([k.rarity, k.element, k.specialty]));
  check('Kafka: level 60 stats', k.lvl60_stats.HpMax === 7788 && k.lvl60_stats.Attack === 872 && k.lvl60_stats.Defence === 612 && k.lvl60_stats.ElementMystery === 168, JSON.stringify(k.lvl60_stats));
  const w = p.wengines['14165'];
  check('her W-Engine: level 60 base ATK and Energy Regen', w.BaseProperty.Value === 713 && w.RandProperty.Name === 'Energy Regen' && w.RandProperty.Value === 6000, JSON.stringify([w.BaseProperty, w.RandProperty]));
  check('icons point to the image server and to the app\'s image folders', p.icons.length === 3 && p.icons.every((i) => /^https:\/\/enka\.network\/ui\/zzz\//.test(i.url) && /^assets\/data\/images\/(agents|agents\/thumbs|wengines)\//.test(i.rel)), JSON.stringify(p.icons));
  // The same formula gives the game data's level 60 stats for a known agent (Yixuan).
  const { agentEntry } = require('../app/src/provisional');
  const yx = agentEntry('1371', FX.avatars['1371'], { en: 'Yixuan' }), real = agents.find((a) => String(a.id) === '1371').lvl60_stats;
  check('the formula matches the game data (Yixuan)', ['HpMax', 'Attack', 'Defence', 'Crit', 'ElementMystery'].every((x) => yx.lvl60_stats[x] === real[x]), JSON.stringify([yx.lvl60_stats, real]));

  // Engine with provisional.json next to the game data.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'prov-'));
  fs.mkdirSync(path.join(tmp, 'assets/data'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'assets/data/provisional.json'), JSON.stringify({ agents: p.agents, wengines: p.wengines, icons: p.icons }));
  const e = await createEngine(updater.makeLoader([tmp, DATA]), { extraEquipmentIds: updater.equipmentIds([DATA]) });
  check('the engine knows Kafka and her W-Engine', e.agents.some((a) => String(a.id) === '1651') && e.wEngines.some((x) => String(x.id) === '14165'));
  const disc = (slot, main, subs, set = 32300) => ({ slot, setId: set, level: 15, rarity: 'S', mainStat: { type: main, value: 0 }, subStats: subs.map(([type, rolls]) => ({ type, value: 0, rolls })) });
  const anomaly = [['Anomaly_Proficiency', 4], ['ATK%', 3], ['PEN', 1], ['CRIT_DMG', 1]];
  const input = {
    agentId: '1651', level: 60, mindscape: 0, wEngineId: '14165', wEngineLevel: 60, wEngineRefinement: 1,
    discs: {
      Drive1: disc('Drive1', 'HP', anomaly), Drive2: disc('Drive2', 'ATK', anomaly), Drive3: disc('Drive3', 'DEF', anomaly),
      Drive4: disc('Drive4', 'Anomaly_Proficiency', [['ATK%', 4], ['PEN', 2], ['CRIT_DMG', 1], ['HP', 1]]),
      Drive5: disc('Drive5', 'PEN_Ratio', anomaly), Drive6: disc('Drive6', 'Anomaly_Mastery', anomaly),
    },
  };
  let r;
  try { r = e.evaluate(input); } catch (err) { r = { error: err.message }; }
  check('a Kafka build gets a real score, not "Incompleta"', r.composite && r.composite.score > 0 && r.composite.rating.grade !== 'INCOMPLETE', JSON.stringify(r.composite || r).slice(0, 200));
  check('…on the provisional Anomaly profile, marked provisional', r.buildType === 'Anomaly' && r.provisional === 'data', `${r.buildType} ${r.provisional}`);
  check('…with advice that asks for anomaly substats', (r.upgrades || []).some((u) => u.wantedSubs.includes('Anomaly_Proficiency')) && (r.upgrades || []).every((u) => !u.wantedSubs.some((x) => /CRIT/.test(x))), JSON.stringify((r.upgrades || []).map((u) => u.wantedSubs)));
  // With a HoYoLAB plan, the new agent's provisional profile follows the plan instead of the average.
  const kafkaPlan = { name: 'Kafka Shock', mains: [{ slot: 'Drive4', wanted: ['ATK%'] }, { slot: 'Drive5', wanted: ['Element_DMG'] }, { slot: 'Drive6', wanted: ['Anomaly_Mastery'] }], subs: ['ATK%', 'Anomaly_Proficiency', 'PEN'], targets: [] };
  check('a new agent takes its HoYoLAB plan', e.setPlan('1651', kafkaPlan) === true);
  const rp = e.evaluate(input);
  check('…and its provisional profile follows it', rp.provisional === 'data' && rp.provisionalPlan === 'Kafka Shock' && rp.buildType === 'Anomaly' && rp.upgrades.find((u) => u.slot === 'Drive4').idealMains.join() === 'ATK%' && rp.upgrades.find((u) => u.slot === 'Drive1').wantedSubs[0] === 'ATK%', JSON.stringify([rp.provisionalPlan, rp.buildType, rp.upgrades.find((u) => u.slot === 'Drive4').idealMains]));
  e.setPlan('1651', null);
  const rb = e.evaluate(input);
  check('without the plan it goes back to the average of its specialty', rb.provisionalPlan === null && rb.upgrades.find((u) => u.slot === 'Drive4').idealMains.includes('Anomaly_Proficiency'), JSON.stringify(rb.upgrades.find((u) => u.slot === 'Drive4').idealMains));
  check('known agents are not provisional', e.evaluate({ ...input, agentId: '1261', wEngineId: '14126' }).provisional === null);

  // When the game data brings Kafka, the real entry wins and she is no longer provisional.
  const tmp2 = fs.mkdtempSync(path.join(os.tmpdir(), 'prov2-'));
  fs.mkdirSync(path.join(tmp2, 'assets/data'), { recursive: true });
  fs.writeFileSync(path.join(tmp2, 'assets/data/provisional.json'), JSON.stringify({ agents: p.agents, wengines: p.wengines }));
  const realKafka = { ...JSON.parse(JSON.stringify(agents.find((a) => String(a.id) === '1261'))), id: 1651, name: 'Kafka' };
  fs.writeFileSync(path.join(tmp2, 'assets/data/agents.json'), JSON.stringify([...agents, realKafka]));
  const sw = D('agent-stat-weights.json'); sw.agents['1651'] = JSON.parse(JSON.stringify(sw.agents['1261']));
  fs.writeFileSync(path.join(tmp2, 'assets/data/agent-stat-weights.json'), JSON.stringify(sw));
  const bp = D('agent-breakpoints.json'); bp.agents['1651'] = JSON.parse(JSON.stringify(bp.agents['1261']));
  fs.writeFileSync(path.join(tmp2, 'assets/data/agent-breakpoints.json'), JSON.stringify(bp));
  const e2 = await createEngine(updater.makeLoader([tmp2, DATA]), { extraEquipmentIds: updater.equipmentIds([DATA]) });
  check('real data replaces the provisional entry', e2.evaluate(input).provisional === null);

  // Icon download: only the image server, only image files, only the app's image folders, once.
  const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'provcache-'));
  fs.mkdirSync(path.join(cache, 'assets/data'), { recursive: true });
  const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
  const icons = [
    ...p.icons,
    { url: 'https://evil.example/ui/zzz/x.png', rel: 'assets/data/images/agents/Evil.webp' },
    { url: 'https://enka.network/ui/zzz/x.png', rel: '../../outside.webp' },
    { url: 'https://enka.network/ui/zzz/NotImage.png', rel: 'assets/data/images/wengines/NotImage.webp' },
  ];
  fs.writeFileSync(path.join(cache, 'assets/data/provisional.json'), JSON.stringify({ agents: p.agents, wengines: p.wengines, icons }));
  const asked = [];
  const fakeFetch = async (url) => { asked.push(url); const body = /NotImage/.test(url) ? Buffer.from('<html>no</html>') : PNG; return { ok: true, status: 200, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.length), headers: { get: () => null } }; };
  const got = await updater.ensureProvisionalIcons(fakeFetch, cache, DATA);
  check('the three real icons are saved', got === 3 && fs.existsSync(path.join(cache, 'assets/data/images/agents/Kafka.webp')) && fs.existsSync(path.join(cache, 'assets/data/images/wengines/Weapon_S_1651.webp')), `${got}`);
  check('other sites and paths are never asked for', !asked.some((u) => /evil/.test(u)) && !fs.existsSync(path.join(cache, '..', 'outside.webp')), asked.join(' '));
  check('a non-image answer is not saved', !fs.existsSync(path.join(cache, 'assets/data/images/wengines/NotImage.webp')));
  const again = await updater.ensureProvisionalIcons(fakeFetch, cache, DATA);
  check('icons already on disk are not downloaded again', again === 0);
  check('the PC serves them as its own images', updater.cachedImages(cache).some(([rel]) => rel === 'assets/data/images/agents/Kafka.webp'));

  console.log(fails ? `${fails} FAILED, ${passes} passed` : `${passes} passed`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
