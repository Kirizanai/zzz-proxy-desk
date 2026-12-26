// Writes a userData/store.json with builds produced by the real Enka parser on the fixture.
const fs = require('fs'), path = require('path');
(async () => {
  const eng = await require('./load.cjs')();
  const fx = JSON.parse(JSON.stringify(require('./fixtures-enka.cjs')));
  // make Ellen complete with a mediocre build so the list has variety
  const sub = (id, v, r) => ({ PropertyId: id, PropertyValue: v, PropertyLevel: r });
  const d = (id, slot, main, subs) => ({ Slot: slot, Equipment: { Id: id, Level: 15, MainPropertyList: [{ PropertyId: main, PropertyValue: 0 }], RandomPropertyList: subs } });
  fx.PlayerInfo.ShowcaseDetail.AvatarList[1].EquippedList.push(
    d(32543, 3, 13103, [sub(20103, 240, 1), sub(11102, 300, 3), sub(12103, 19, 2), sub(31203, 9, 2)]),
    d(32544, 4, 20103, [sub(21103, 480, 2), sub(13102, 480, 3), sub(12102, 300, 1), sub(11103, 112, 2)]),
    d(31045, 5, 12102, [sub(20103, 240, 1), sub(21103, 480, 1), sub(23203, 9, 4), sub(13103, 15, 2)]),
    d(31046, 6, 12102, [sub(20103, 240, 2), sub(21103, 480, 2), sub(11102, 300, 2), sub(31203, 9, 2)]));
  fx.PlayerInfo.ShowcaseDetail.AvatarList.push({ Id: 1221, Level: 60, TalentLevel: 1, Weapon: { Id: 14104, Level: 60, UpgradeLevel: 2 }, EquippedList: [
    d(32741, 1, 11103, [sub(20103, 240, 2), sub(21103, 480, 3), sub(31203, 9, 2), sub(23203, 9, 1)]) ] });
  const res = await eng.parseEnka('1000000000', fx);
  const builds = {};
  for (const b of res.builds) { const r = eng.evaluate(b); builds[b.agentId] = { source: 'enka', input: b, updatedAt: new Date(Date.now() - 4 * 60000).toISOString(), lastScore: r.composite.score, lastGrade: r.composite.rating.grade }; }
  const dir = process.argv[2]; fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'store.json'), JSON.stringify({ uid: '1000000000', autoRefresh: { enabled: true, minutes: 10 }, lastFetch: new Date(Date.now() - 4 * 60000).toISOString(), ttl: 60, player: { name: 'Proxy', level: 60 }, builds, capture: { clipboard: true, folder: true, folderPath: '/tmp/zzz-shots' } }, null, 1));
  console.log('seeded', Object.keys(builds).map(k => `${k}:${builds[k].lastScore} ${builds[k].lastGrade}`).join(', '));
})();
