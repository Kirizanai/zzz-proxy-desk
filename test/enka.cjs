(async () => {
  const eng = await require('./load.cjs')();
  const res = await eng.parseEnka('1000000000', require('./fixtures-enka.cjs'));
  console.log('player', res.playerName, 'builds', res.builds.length, 'unknown', res.unknownAgentIds);
  for (const b of res.builds) {
    const r = eng.evaluate(b);
    console.log('\n==', r.agent.name, r.agent.specialty, r.agent.element, '| W:', r.wEngine?.name, 'R', r.wEngineRefinement, '| type', r.buildType, r.availableBuildTypes);
    console.log('score', r.composite.score, r.composite.rating.grade, JSON.stringify({bp:r.composite.breakdown.breakpointScore, dq:r.composite.breakdown.discQualityScore, se:r.composite.breakdown.statEfficiencyScore, dmg:r.composite.breakdown.damageScore, msg:r.composite.breakdown.message}));
    const s = r.stats; console.log('stats', JSON.stringify({hp:s.hp, atk:s.atk, def:s.def, cr:s.critRate, cd:s.critDmg, pen:s.penRatio, ap:s.anomalyProficiency, am:s.anomalyMastery, imp:s.impact, er:s.energyRegen, ice:s.iceDmgBonus ?? s.elementalDmg}));
    for (const [k, v] of Object.entries(r.discScores)) console.log(' ', k, v ? `${v.score} ${v.rating.grade}` : '-');
    console.log(' upgrades:', r.upgrades.slice(0, 3).map(u => `${u.slot} ${u.grade} mainOk=${u.mainOk} ideal=${u.idealMains} want=${u.wantedSubs} missing=${u.missingSubs} dead=${u.deadSubs}`).join('\n   '));
    console.log(' feedback:', r.feedback.slice(0, 4).map(f => `[${f.priority}] ${f.message}`).join('\n   '));
  }
})().catch(e => { console.error(e); process.exit(1); });
