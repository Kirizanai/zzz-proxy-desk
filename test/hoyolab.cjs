(async () => {
  const eng = await require('./load.cjs')();
  const H = require('../app/src/hoyolab-parse.js');
  const locale = require('../app/data/assets/data/locale.json');
  const L = require('./fixtures-hoyolab.cjs').data.list[0];
  const { input, guide, meta } = H.parseDetail(L, { locale });
  console.log('W-Engine known:', !!eng.wEngines.find(w => w.id === input.wEngineId), 'agent known:', !!eng.agents.find(a => a.id === input.agentId));
  for (const [s, d] of Object.entries(input.discs)) console.log(s, d.set, d.mainStat.type, d.subStats.map(x => `${x.type}=${x.value}(${x.rolls})`).join(' '));
  const r = eng.evaluate(input);
  console.log('score', r.composite.score, r.composite.rating.grade, 'type', r.buildType, '| engine DEF', Math.round(r.stats.def), 'CR', r.stats.critRate);
  console.log('targets', JSON.stringify(guide.targets));
  console.log('sets', JSON.stringify(guide.sets.map(s => [s.set, s.have, s.need, s.met])));
  console.log('mains', JSON.stringify(guide.mains.map(m => [m.slot, m.wanted, m.current, m.met])));
  console.log('subs', JSON.stringify(guide.subs), '\nweapons', JSON.stringify(guide.weapons), '\nskills', JSON.stringify(guide.skills.map(s => [s.name, s.current, s.wanted])));
  console.log('team', JSON.stringify(guide.team), guide.bangboo);
  console.log('calcBody', JSON.stringify(H.calcBody(meta, input.agentId)));
  console.log('calc', JSON.stringify(H.parseCalc({ avatar_consume: [], weapon_consume: [], skill_consume: [{ id: 10, cnt: 1630000, name: 'Denique' }, { id: 100115, cnt: 25, name: 'Chip etéreo básico' }, { id: 100941, cnt: 1, name: 'Descriptor' }], coin_id: 10, user_owns_materials: { 10: 35435583, 100115: 9, 100941: 30 } }).rows));
})();
