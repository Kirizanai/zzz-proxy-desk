(async () => {
  const t0 = Date.now();
  const eng = await require('./load.cjs')();
  console.log('loaded in', Date.now() - t0, 'ms; agents', eng.agents.length, 'wengines', eng.wEngines.length, 'sets', eng.discSetNames.length);
  console.log(eng.agents.slice(0, 70).map(a => `${a.id}:${a.name}`).join(' | '));
  console.log(eng.discSetNames.join(' | '));
})().catch(e => { console.error(e); process.exit(1); });
