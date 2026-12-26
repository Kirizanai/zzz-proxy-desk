// Challenges sent from the PC to the phone: cleaned field by field, older copies never replace newer ones.
const assert = require('assert');
const { cleanChallengeSnapshot, mergeChallengeSnapshots } = require('../mobile/src/challenge-snapshot.js');
let n = 0;
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };

const team = { group: 'floor', agents: [{ id: 1091 }, { id: '<img>' }, { id: 1201 }, { id: 1301 }, { id: 1401 }], boss: 'B'.repeat(200), rating: 'S', score: 5000, maxScore: 1e12, star: 3, totalStar: 3, room: 7, floor: 7, node: 2, time: 100, extra: 'x' };
const snap = (at, extra = {}) => ({ at, shiyu: { kind: 'shiyu', version: 'v2', hasData: true, start: 1, end: 2, summary: { rating: 'S', ratings: { S: 3, '<x>': 1 }, score: 9, maxFloor: 7, star: 21, rankPercent: 12.5 }, teams: [team, { group: 'evil' }] }, assault: null, ...extra });

const c = cleanChallengeSnapshot(snap(1000));
eq(c.shiyu.teams.length, 1, 'unknown team groups dropped');
eq(c.shiyu.teams[0].agents, [{ id: '1091' }, { id: '1201' }, { id: '1301' }], 'at most 4 agents, ids checked');
eq(c.shiyu.teams[0].boss.length, 80, 'long text cut');
eq(c.shiyu.teams[0].maxScore, null, 'out-of-range number dropped');
eq(c.shiyu.summary.ratings, { S: 3 }, 'odd rating keys dropped');
eq('extra' in c.shiyu.teams[0], false, 'unknown fields dropped');
eq(cleanChallengeSnapshot({ at: 5, shiyu: null, assault: null }), null, 'nothing usable');
eq(cleanChallengeSnapshot({ at: 'x', shiyu: snap(1).shiyu }), null, 'bad time');
eq(cleanChallengeSnapshot({ at: 5, shiyu: { ...snap(1).shiyu, kind: 'assault' } }), null, 'kind must match its slot');

const merged = mergeChallengeSnapshots({ cur: cleanChallengeSnapshot(snap(2000)) }, { cur: snap(1000), prev: snap(500) });
eq(merged.cur.at, 2000, 'an older copy does not replace a newer one');
eq(merged.prev.at, 500, 'a missing period is added');
const keep = mergeChallengeSnapshots({ cur: cleanChallengeSnapshot({ at: 1, assault: { kind: 'assault', teams: [] } }) }, { cur: snap(3000) });
eq(keep.cur.assault?.kind, 'assault', 'a newer copy without one mode keeps the stored one');
eq(mergeChallengeSnapshots({ cur: { at: 1 } }, null).cur.at, 1, 'nothing incoming');
console.log(`${n} passed`);
