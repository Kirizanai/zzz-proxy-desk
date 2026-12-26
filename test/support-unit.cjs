// "Apoyo" (Support) profile: Support agents are scored as supports (general profile, or the official guide's
// main stats, substats and targets); damage agents keep their profiles; a profile picked by hand still wins.
let fails = 0, passes = 0;
const check = (name, ok, detail = '') => { if (ok) passes++; else { fails++; console.log(`FAIL ${name}${detail ? `  ${detail}` : ''}`); } };
(async () => {
  const eng = await require('./load.cjs')();
  const V = { 'ATK%': 3, ATK: 19, CRIT_Rate: 2.4, CRIT_DMG: 4.8, HP: 112, 'HP%': 3, DEF: 15, 'DEF%': 4.8, PEN: 9, Anomaly_Proficiency: 9 };
  const d = (slot, set, main, mv, subs) => ({ slot, set, rarity: 'S', level: 15, mainStat: { type: main, value: mv }, subStats: subs.map(([t, r]) => ({ type: t, value: V[t] * r, rolls: r })) });
  const atkSubs = [['ATK%', 4], ['ATK', 2], ['CRIT_Rate', 2], ['CRIT_DMG', 1]];
  const apSubs = [['Anomaly_Proficiency', 4], ['ATK%', 2], ['PEN', 2], ['HP%', 1]];
  // Four substats, never the disc's own main stat (that would be an invalid disc).
  const four = (subs, main) => subs.filter((x) => x[0] !== main).concat([['DEF%', 1], ['HP%', 1]].filter((x) => x[0] !== main && !subs.some((y) => y[0] === x[0]))).slice(0, 4);
  const build = (subs, d6 = 'Energy_Regen') => ({ agentId: '1311', level: 60, discs: {
    Drive1: d('Drive1', 'Astral Voice', 'HP', 2200, four(subs, 'HP')), Drive2: d('Drive2', 'Astral Voice', 'ATK', 316, four(subs, 'ATK')), Drive3: d('Drive3', 'Astral Voice', 'DEF', 184, four(subs, 'DEF')),
    Drive4: d('Drive4', 'Astral Voice', 'ATK%', 30, four(subs, 'ATK%')), Drive5: d('Drive5', 'Swing Jazz', 'ATK%', 30, four(subs, 'ATK%')),
    Drive6: d('Drive6', 'Swing Jazz', d6, d6 === 'Energy_Regen' ? 60 : 30, four(subs, d6)) } });
  const a = eng.evaluate(build(atkSubs));
  check('a Support agent is scored as Apoyo by default', a.buildType === 'Support' && a.availableBuildTypes.includes('Support'), a.buildType);
  check('no damage part for supports; its weight goes to targets', a.composite.breakdown.componentWeights.DAMAGE_OUTPUT === 0 && Math.abs(a.composite.breakdown.componentWeights.BREAKPOINT - 0.1) < 1e-9);
  check('disc 6 with Energy Regen is a good main stat', a.upgrades.find((u) => u.slot === 'Drive6').mainOk && a.discScores.Drive6.score > 100, String(a.discScores.Drive6.score));
  const ap = eng.evaluate(build(apSubs));
  check('Anomaly Proficiency does not help a support', ap.composite.score < a.composite.score - 10, `${ap.composite.score} vs ${a.composite.score}`);
  check('a profile picked by hand still wins', eng.evaluate({ ...build(apSubs), preferredBuildType: 'Anomaly' }).buildType === 'Anomaly');
  check('the general profile is said', a.supportGuided === false);
  // Official guide for this agent: Rina-like priorities on Astra, to see the profile follow the guide.
  eng.setSupportGuide('1311', { mains: [{ slot: 'Drive4', wanted: ['ATK%'] }, { slot: 'Drive5', wanted: ['PEN_Ratio'] }, { slot: 'Drive6', wanted: ['Energy_Regen'] }], subs: ['PEN', 'ATK%'], targets: [{ key: 'energyRegen', goal: 3.5 }, { key: 'nope', goal: 9 }] });
  const g = eng.evaluate(build(atkSubs));
  check('the guide is used', g.supportGuided === true && g.buildType === 'Support');
  check('disc 5 follows the guide main stat', !g.upgrades.find((u) => u.slot === 'Drive5').mainOk && g.upgrades.find((u) => u.slot === 'Drive5').idealMains.join() === 'PEN_Ratio');
  check('substats follow the guide order', g.upgrades.find((u) => u.slot === 'Drive1').wantedSubs[0] === 'PEN', g.upgrades.find((u) => u.slot === 'Drive1').wantedSubs.join());
  check('guide targets become the targets', g.composite.breakdown.breakpointDetails.statDetails.some((x) => x.stat === 'energyRegen' && x.optimal === 3.5), JSON.stringify(g.composite.breakdown.breakpointDetails.statDetails.map((x) => [x.stat, x.optimal])));
  eng.setSupportGuide('1311', null);
  check('null puts the general profile back', eng.evaluate(build(atkSubs)).supportGuided === false);
  check('damage agents are not touched', !eng.evaluate({ agentId: '1091', level: 60, discs: {} }).availableBuildTypes.includes('Support'));
  check('only Support agents take a guide', eng.setSupportGuide('1091', { mains: [], subs: [] }) === false);
  // Defense agents get the Defensa profile the same way; the reason for each profile is reported.
  const caesar = eng.evaluate({ ...build(atkSubs), agentId: '1071' });
  check('a Defense agent is scored as Defensa by default', caesar.buildType === 'Defense' && caesar.profileWhy === 'role', `${caesar.buildType} ${caesar.profileWhy}`);
  check('no damage part for Defensa either', caesar.composite.breakdown.componentWeights.DAMAGE_OUTPUT === 0);
  check('Defensa general profile values DEF%', caesar.upgrades.find((u) => u.slot === 'Drive1').wantedSubs[0] === 'DEF%');
  check('picked by hand is reported', eng.evaluate({ ...build(atkSubs), preferredBuildType: 'Anomaly' }).profileWhy === 'picked');
  check('damage agents with two profiles: chosen from the discs', eng.evaluate({ ...build(atkSubs), agentId: '1091' }).profileWhy === 'discs');
  check('Defensa follows a guide too', eng.setRoleGuide('1071', { mains: [{ slot: 'Drive6', wanted: ['Impact'] }], subs: ['ATK%'], targets: [] }) === true && eng.evaluate({ ...build(atkSubs), agentId: '1071' }).roleGuided === true);
  // A HoYoLAB plan is used only when it is a support/defense plan; a damage plan falls back to the general profile.
  const nicolePlan = { name: 'Prydwen, Lv.60, M6, Anomaly', mains: [{ slot: 'Drive4', wanted: ['Anomaly_Proficiency'] }, { slot: 'Drive5', wanted: ['Element_DMG'] }, { slot: 'Drive6', wanted: ['Anomaly_Mastery'] }], subs: ['Anomaly_Proficiency', 'ATK%'], targets: [] };
  check('a damage plan is not used', eng.setRoleGuide('1031', nicolePlan) === false);
  const nic = eng.evaluate({ ...build(atkSubs), agentId: '1031' });
  check('…the general profile is used and the plan is named', nic.buildType === 'Support' && nic.roleGuided === false && nic.rolePlan?.used === false && nic.rolePlan?.name === nicolePlan.name, JSON.stringify(nic.rolePlan));
  check('disc 6 only Anomaly Mastery = damage plan, even unnamed', eng.setRoleGuide('1031', { ...nicolePlan, name: '' }) === false);
  check('a plan named support is used', eng.setRoleGuide('1031', { ...nicolePlan, name: 'Full SUPPORT' }) === true && eng.evaluate({ ...build(atkSubs), agentId: '1031' }).rolePlan?.used === true);
  check('Japanese support name is used', eng.setRoleGuide('1071', { name: 'シーザーぶっ壊れサポート', mains: [{ slot: 'Drive6', wanted: ['Impact'] }], subs: ['CRIT_DMG'], targets: [] }) === true);
  check('a usual support plan without a name is used', eng.setRoleGuide('1311', { name: 'Astra', mains: [{ slot: 'Drive6', wanted: ['Energy_Regen'] }], subs: ['ATK%'], targets: [] }) === true);
  // Advice only names substats that really count: Astra on Anomaly is never told to look for crit.
  const astraAn = eng.evaluate({ ...build(atkSubs), agentId: '1311', preferredBuildType: 'Anomaly' });
  check('no crit substats advised on an anomaly build', astraAn.buildType === 'Anomaly' && astraAn.upgrades.every((u) => !u.wantedSubs.some((x) => /CRIT/.test(x))), JSON.stringify(astraAn.upgrades.map((u) => u.wantedSubs)));
  check('useful substats are still advised', astraAn.upgrades.some((u) => u.wantedSubs.includes('Anomaly_Proficiency')));
  // "Plan HoYoLAB": the plan as an extra profile for damage agents, used only when picked by hand.
  const miyPlan = { name: 'Miyabi Frost', mains: [{ slot: 'Drive4', wanted: ['CRIT_DMG'] }, { slot: 'Drive5', wanted: ['Element_DMG'] }, { slot: 'Drive6', wanted: ['ATK%'] }], subs: ['CRIT_Rate', 'CRIT_DMG', 'ATK%', 'Anomaly_Proficiency'], targets: [{ key: 'critRate', goal: 0.8 }] };
  const miyIn = { ...build(atkSubs), agentId: '1091' };
  const before = eng.evaluate(miyIn);
  check('a damage agent takes its plan', eng.setPlan('1091', miyPlan) === true);
  const after = eng.evaluate(miyIn);
  check('the plan is one more profile', after.availableBuildTypes.includes('Plan') && after.plan?.name === 'Miyabi Frost', after.availableBuildTypes.join());
  check('…but never chosen by itself: same profile and score as before', after.buildType === before.buildType && after.composite.score === before.composite.score && after.profileWhy === before.profileWhy, `${before.buildType} ${before.composite.score} → ${after.buildType} ${after.composite.score}`);
  const picked = eng.evaluate({ ...miyIn, preferredBuildType: 'Plan' });
  check('picked by hand it follows the plan', picked.buildType === 'Plan' && picked.profileWhy === 'picked' && picked.upgrades.find((u) => u.slot === 'Drive4').idealMains.join() === 'CRIT_DMG' && picked.upgrades.find((u) => u.slot === 'Drive1').wantedSubs[0] === 'CRIT_Rate', JSON.stringify(picked.upgrades.find((u) => u.slot === 'Drive4').idealMains));
  check('…scored like the role profiles (no estimated damage)', picked.composite.breakdown.componentWeights.DAMAGE_OUTPUT === 0);
  const ellen = { ...build(atkSubs), agentId: '1191' };
  const e0 = eng.evaluate(ellen); eng.setPlan('1191', { name: 'x', mains: [], subs: ['CRIT_DMG', 'CRIT_Rate'], targets: [] }); const e1 = eng.evaluate(ellen);
  check('an agent with one profile keeps it (and still says "only")', e1.buildType === e0.buildType && e1.profileWhy === e0.profileWhy && e1.availableBuildTypes.includes('Plan'), `${e0.buildType}/${e0.profileWhy} → ${e1.buildType}/${e1.profileWhy}`);
  check('support agents do not get the extra profile (they already follow their plan)', eng.setPlan('1311', miyPlan) === false && !eng.evaluate(build(atkSubs)).availableBuildTypes.includes('Plan'));
  check('a plan without substats is not used', eng.setPlan('1091', { name: 'empty', mains: [], subs: [], targets: [] }) === false && !eng.evaluate(miyIn).availableBuildTypes.includes('Plan'));
  eng.setPlan('1091', miyPlan); eng.setPlan('1091', null);
  check('null takes the plan away', !eng.evaluate(miyIn).availableBuildTypes.includes('Plan') && eng.evaluate(miyIn).plan === null);
  console.log(fails ? `${fails} FAILED, ${passes} passed` : `${passes} passed`);
  process.exit(fails ? 1 : 0);
})();
