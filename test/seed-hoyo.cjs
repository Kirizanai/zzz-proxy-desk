const fs = require('fs'), path = require('path');
(async () => {
  const eng = await require('./load.cjs')();
  const H = require('../app/src/hoyolab-parse.js');
  const locale = require('../app/data/assets/data/locale.json');
  const dir = process.argv[2];
  const st = JSON.parse(fs.readFileSync(path.join(dir, 'store.json'), 'utf8'));
  const { input, guide, meta } = H.parseDetail(require('./fixtures-hoyolab.cjs').data.list[0], { locale });
  const r = eng.evaluate(input);
  st.builds[input.agentId] = { source: 'hoyolab', input, updatedAt: new Date().toISOString(), lastScore: r.composite.score, lastGrade: r.composite.rating.grade };
  st.guides = { [input.agentId]: guide }; st.hoyoMeta = { [input.agentId]: meta };
  st.hoyolab = { connected: true, uid: '1000000001', region: 'prod_gf_us', nickname: 'Proxy', level: 60, lastSync: new Date().toISOString() };
  st.autoRefresh.enabled = false;
  fs.writeFileSync(path.join(dir, 'store.json'), JSON.stringify(st));
  console.log('seeded hoyolab build', input.agentId, r.composite.score);
})();
