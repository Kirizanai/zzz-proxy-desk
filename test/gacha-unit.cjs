// Signal Search records: parsing the official tool's replies, local copy, pity/50-50/luck/planner math,
// export and the strict check used on the phone. Numbers are checked against what the official page shows.
const G = require('../app/src/gacha.js');
const F = require('./fixtures-gacha.cjs');
let fails = 0, passes = 0;
const check = (name, ok, detail = '') => { if (ok) passes++; else { fails++; console.log(`FAIL ${name}${detail ? `  ${detail}` : ''}`); } };

const histAll = {};
for (const ts of F.index.type_stats) {
  const n = G.BY_KEY[ts.gacha_type.replace('GACHA_TYPE_', '')].num;
  histAll[n] = [];
  const vers = ts.has_data_vers.filter((v) => v !== F.index.cur_ver);
  for (let i = 0; i < vers.length; i += 8) histAll[n].push(F.hist(n, vers.slice(i, i + 8)));
}
const raw = { index: F.index, cur: F.cur, hist: histAll };
const { snapshot, records } = G.normalize(raw, F.NOW);

// normalize
check('every S-Rank found', records.length === 143, records.length);
check('counts per channel match the official totals', ['CHARACTER_UP', 'WEAPON_UP', 'PERMANENT', 'BANGBOO'].every((k) => records.filter((r) => r.ch === k).length === snapshot.channels[k].s));
check('tickets', snapshot.tickets.polychrome === 2501 && snapshot.tickets.encrypted === 7 && snapshot.tickets.monochrome === 2721 && snapshot.tickets.master === 263 && snapshot.tickets.boopon === 150, JSON.stringify(snapshot.tickets));
check('totals', snapshot.totals.pulls === 6731 && snapshot.totals.s === 112);
check('channel stats', snapshot.channels.CHARACTER_UP.pity === 25 && snapshot.channels.CHARACTER_UP.maxLeft === 65 && snapshot.channels.WEAPON_UP.pity === 9);
check('live and upcoming channels', snapshot.pools.filter((p) => p.state === 'live').length === 3 && snapshot.pools.filter((p) => p.state === 'soon').length === 3, JSON.stringify(snapshot.pools.map((p) => p.ch + p.state)));
const live = snapshot.pools.find((p) => p.ch === 'CHARACTER_UP' && p.state === 'live');
check('live channel ends at end_ts', live.end === 1799783999000 && live.featured.map((f) => f.id).join() === '1601,1661');
check('stable and Bangboo records have no UP flag', records.filter((r) => r.ch === 'BANGBOO' || r.ch === 'PERMANENT').every((r) => r.up === null));
check('record fields', (() => { const r = records.find((x) => x.ch === 'CHARACTER_UP' && x.sort === 4901); return r && r.id === '1601' && r.pity === 56 && r.up === true && r.kind === 'agent' && r.time === 1796178845000 && r.name === 'Sunbringer'; })());
check('icons only from HoYoverse static host', records.every((r) => r.icon === null || r.icon.startsWith('https://act-webstatic.hoyoverse.com/')));
const bad = G.normalize({ index: F.index, cur: { 2: { list: [{ ...F.cur[2].list[0], cur_records: [{ item_id: '1', sort: 'x' }, { item_id: '2', sort: '5', icon: 'javascript:alert(1)', name: '<b>x</b>' }] }] } } });
check('bad records dropped, unsafe icon and markup cleaned', bad.records.length === 1 && bad.records[0].icon === null && !/[<>]/.test(bad.records[0].name), JSON.stringify(bad.records));

// merge
const half = records.filter((r) => r.sort < 4000 || r.ch !== 'CHARACTER_UP');
const m1 = G.mergeRecords([], half);
const m2 = G.mergeRecords(m1.records, records);
check('merge adds only new records', m2.added.length === records.length - half.length && m2.records.length === records.length, `${m2.added.length}`);
check('merge keeps old records HoYoLAB no longer lists', G.mergeRecords(m2.records, records.slice(0, 10)).records.length === 143);
check('new records come oldest first', m2.added.every((r, i, a) => !i || (a[i - 1].time || 0) <= (r.time || 0)));

// history requests
const miss = G.missingHistory(snapshot, {});
check('history asked for past versions only', miss[2].length === 19 && !miss[2].includes('3.4') && !miss[102] === false && miss[103] === undefined, JSON.stringify(miss[2]));
const done = Object.fromEntries(miss[2].map((v) => [`CHARACTER_UP:${v}`, true]));
check('done versions skipped', !G.missingHistory(snapshot, done)[2]);

// analyze
const view = G.analyze({ snapshot, records }, { now: F.NOW });
const ex = view.channels.find((c) => c.key === 'CHARACTER_UP');
const wc = view.channels.find((c) => c.key === 'WEAPON_UP');
const bc = view.channels.find((c) => c.key === 'BANGBOO');
const sc = view.channels.find((c) => c.key === 'PERMANENT');
check('channel order', view.channels.map((c) => c.key).join() === 'CHARACTER_UP,WEAPON_UP,CHARACTER_RETURN,PERMANENT,BANGBOO', view.channels.map((c) => c.key).join());
check('average per UP = official 111.4', ex.luck.perUp === 111.4);
check('average per S from records', ex.luck.perS === Math.round((4901 / 73) * 10) / 10, ex.luck.perS);
// 50/50 on the agent channel: sequence of wins/losses from the records
const ff = G.fiftyFifty(records.filter((r) => r.ch === 'CHARACTER_UP'));
check('50/50 counts add up', ff.won + ff.lost + ff.sure === 73 && ff.won + ff.sure === 44, JSON.stringify({ won: ff.won, lost: ff.lost, sure: ff.sure }));
check('last S was the UP: next S is a 50/50', ex.guaranteed === false);
check('W-Engine: last S was the UP', wc.guaranteed === false && wc.luck.winExpected === 75);
check('luck verdict: worse than average on agents (111.4 vs 93.8)', ex.luck.upVerdict === 'worse' && ex.luck.perUpExpected === 93.8, `${ex.luck.upVerdict} ${ex.luck.perUpExpected}`);
check('best and worst pity', ex.luck.best === 2 && ex.luck.worst === 86, `${ex.luck.best} ${ex.luck.worst}`);
const rc = view.channels.find((c) => c.key === 'CHARACTER_RETURN');
check('channel with no S yet has no luck verdict', rc.luck.perUp === null && rc.luck.upVerdict === null && rc.luck.perS === null, JSON.stringify(rc.luck));
check('Bangboo and Stable have no 50/50', bc.guaranteed === null && sc.luck.winRate === null && bc.plan === undefined);
// planner: 7 tapes + floor(2501/160)=15 -> 22 pulls; agent: S within 65, UP within 65+90=155 (not guaranteed)
check('planner pulls available', ex.plan.have === 22 && ex.plan.toS === 65 && ex.plan.toUp === 155, JSON.stringify(ex.plan));
check('planner shortfall and polychromes', ex.plan.short === 133 && ex.plan.polyNeeded === 133 * 160 - (2501 % 160) && !ex.plan.enoughS, JSON.stringify(ex.plan));
const withMono = G.analyze({ snapshot, records }, { now: F.NOW, includeMono: true }).channels[0].plan;
check('planner with Monochromes', withMono.have === 7 + Math.floor((2501 + 2721) / 160), withMono.have);
// guaranteed after a loss
const lostLast = records.map((r) => (r.ch === 'CHARACTER_UP' && r.sort === 4901 ? { ...r, up: false } : r));
const exLost = G.analyze({ snapshot, records: lostLast }, { now: F.NOW }).channels[0];
check('after losing the 50/50 the next UP is guaranteed', exLost.guaranteed === true && exLost.plan.toUp === 65);
// live channel: got the featured agent during the banner
const liveEx = ex.pools.find((p) => p.state === 'live');
check('live channel: featured already obtained', liveEx.got === true && liveEx.endsIn === 1799783999000 - F.NOW);
check('upcoming channel has a countdown', ex.pools.some((p) => p.state === 'soon' && p.startsIn > 0));
check('latest S-Ranks across channels', view.latest.length === 12 && view.latest[0].time >= view.latest[1].time);

// export
const rows = G.exportRows({ records });
check('export rows oldest first per channel', rows.length === 143 && rows[0].channel === 'CHARACTER_UP' && rows[0].pullNumber === 71);
const csv = G.toCSV([{ a: '=SUM(1)', b: 'x,"y"' }], { a: 'A', b: 'B' });
check('CSV escapes formulas and quotes', csv === 'A,B\r\n"\'=SUM(1)","x,""y"""\r\n', JSON.stringify(csv));

// strict check for data from the PC
const clean = G.sanitizeState(JSON.parse(JSON.stringify({ snapshot, records })));
check('sanitize keeps good data', clean.snapshot.at === snapshot.at && clean.records.length === 143 && clean.snapshot.channels.CHARACTER_UP.pity === 25 && clean.snapshot.pools.length === snapshot.pools.length);
const evil = G.sanitizeState({ snapshot: { at: 'x', channels: { CHARACTER_UP: { pity: 999 }, HACK: {} }, pools: [{ ch: 'X' }], tickets: { polychrome: -5, evil: 1 } }, records: [{ ch: 'CHARACTER_UP', sort: 3, id: '1', icon: 'http://evil/x.png', name: 'a'.repeat(500), kind: 'script' }, { ch: 'NOPE', sort: 1, id: '2' }] });
check('sanitize clamps and drops', evil.snapshot.channels.CHARACTER_UP.pity === 90 && !evil.snapshot.channels.HACK && !evil.snapshot.pools.length && evil.snapshot.tickets.polychrome === 0 && !('evil' in evil.snapshot.tickets) && evil.records.length === 1 && evil.records[0].icon === null && evil.records[0].name.length === 60 && evil.records[0].kind === 'other');
check('sanitize refuses junk', G.sanitizeState(null) === null && G.sanitizeState({}) === null && G.sanitizeState({ snapshot: 'x' }) === null);
check('analyze handles nothing yet', G.analyze(null) === null && G.analyze({ snapshot: { channels: {}, pools: [] }, records: [] }).channels.length === 0);

// savings: net Polychromes per week, one point per day, and when a goal is reached at that rate
{
  const D = 86400e3, t0 = Date.UTC(2026, 10, 1);
  const snap = (d, poly, enc, pulls) => ({ at: t0 + d * D, tickets: { polychrome: poly, encrypted: enc }, channels: { CHARACTER_UP: { total: pulls }, WEAPON_UP: { total: 5 }, PERMANENT: { total: 999 } } });
  let L = G.addSavingsPoint([], snap(0, 1000, 2, 100));
  L = G.addSavingsPoint(L, snap(0.5, 1100, 2, 100));
  check('one point per day, the latest', L.length === 1 && L[0].cur === 1100 + 320);
  check('no rate before a week', G.savingsRate(L).perWeek === null && G.savingsRate(G.addSavingsPoint(L, snap(5, 2000, 2, 100))).days === 4);
  L = G.addSavingsPoint(L, snap(14.5, 900, 1, 120));
  // (900 + 160) - (1100 + 320) = -360, plus 20 pulls on exclusive channels = 3200: 2840 in 14 days
  check('pulls made count as saved', G.savingsRate(L).perWeek === 1420, JSON.stringify(G.savingsRate(L)));
  check('standard channel pulls do not count', G.savingsPoint(snap(0, 0, 0, 0)).pulls === 5);
  check('an older read is ignored', G.addSavingsPoint(L, snap(1, 99999, 0, 0)).length === L.length);
  check('only the last five weeks', G.savingsRate(G.addSavingsPoint([{ t: t0 - 60 * D, cur: 0, pulls: 0 }, ...L], snap(15, 900, 1, 120))).from === L[0].t);
  const spent = G.addSavingsPoint([L[0]], snap(21.5, 0, 0, 105)); // 1420 gone, only 5 pulls (800) made
  check('spending more than saved: no positive rate', G.savingsRate(spent).perWeek < 0);
  const state = { snapshot: { ...snapshot, at: t0 + 14.5 * D }, records, savings: L };
  const v = G.analyze(state, { now: t0 + 14.5 * D });
  const ch = v.channels.find((c) => c.key === 'CHARACTER_UP');
  check('the view carries the rate', v.savings.perWeek === 1420);
  const days = ch.plan.enoughUp ? 0 : Math.ceil(ch.plan.polyNeeded / (1420 / 7));
  check('date for the guaranteed featured S', ch.plan.enoughUp ? ch.plan.etaUp === null : ch.plan.etaUp === t0 + 14.5 * D + days * D, `${ch.plan.polyNeeded} needed, eta ${ch.plan.etaUp}`);
  check('no date while not saving', G.analyze({ ...state, savings: spent }, { now: t0 + 22 * D }).channels.find((c) => c.key === 'CHARACTER_UP').plan.etaUp === null || ch.plan.enoughUp);
  check('savings checked when they come from the PC', G.sanitizeState({ snapshot, records: [], savings: [{ t: 1, cur: 5, pulls: 1 }, { t: 'x' }, null, { t: 2, cur: -9, pulls: 1e12 }] }).savings.length === 2 && G.sanitizeState({ snapshot, records: [], savings: [{ t: 2, cur: -9, pulls: 1e12 }] }).savings[0].cur === 0);
}

console.log(fails ? `${fails} FAILED, ${passes} passed` : `${passes} passed`);
process.exit(fails ? 1 : 0);
