const assert = require('assert');
const N = require('../app/src/notes.js');
const raw = require('./fixtures-notes.cjs');
const t0 = Date.UTC(2026, 11, 5, 19, 0, 0); // 13:00 Costa Rica
const n = N.parseNotes(raw, t0);
assert.deepStrictEqual(n.battery, { current: 172, max: 240, restore: 24480, fullAt: t0 + 24480e3 });
assert.deepStrictEqual(n.engagement, { current: 200, max: 400 });
assert.strictEqual(n.scratch, false); assert.strictEqual(n.video, 'done');
assert.strictEqual(n.weekly.ridu.max, 1300); assert.strictEqual(n.weekly.bounty.current, 2); assert.strictEqual(n.weekly.survey.total, 8000);
assert.strictEqual(n.temple.bench, 'ready'); assert.strictEqual(n.temple.shelf, 'busy'); assert.strictEqual(n.temple.expedition, 'busy');
assert.strictEqual(n.temple.autoWork.running, true); assert.strictEqual(n.temple.autoWork.endsAt, t0 + 7200e3);
// 68 points missing, 24480 s = 68 * 360 exactly
assert.strictEqual(N.batteryAt(n, t0), 172);
assert.strictEqual(N.batteryAt(n, t0 + 359e3), 172);
assert.strictEqual(N.batteryAt(n, t0 + 360e3), 173);
assert.strictEqual(N.batteryAt(n, t0 + 24480e3), 240);
assert.strictEqual(N.batteryAt(n, t0 + 99999e3), 240);
// reaches 220 after 48 points = 17280 s
assert.strictEqual(N.batteryReachesAt(n, 220), t0 + 17280e3);
assert.strictEqual(N.batteryAt(n, N.batteryReachesAt(n, 220)), 220);
assert.strictEqual(N.batteryAt(n, N.batteryReachesAt(n, 220) - 1000), 219);
assert.strictEqual(N.batteryReachesAt(n, 100), t0);
assert.strictEqual(N.batteryReachesAt(n, 999), t0 + 24480e3);
// partial point: restore not a multiple of 360 (e.g. 100 s already elapsed on the current point)
const p = N.parseNotes({ ...raw, energy: { progress: { max: 240, current: 172 }, restore: 24380 } }, t0);
assert.strictEqual(N.batteryAt(p, t0), 172);
assert.strictEqual(N.batteryAt(p, t0 + 260e3), 173);
// game day: America resets 09:00 UTC (04:00 UTC-5, 03:00 Costa Rica)
assert.strictEqual(N.gameDayKey('prod_gf_us', Date.UTC(2026, 11, 6, 8, 59)), '2026-12-05'); // 2:59 CR, still the 5th
assert.strictEqual(N.gameDayKey('prod_gf_us', Date.UTC(2026, 11, 6, 9, 0)), '2026-12-06');
assert.strictEqual(N.gameDayKey('prod_gf_us', Date.UTC(2026, 11, 6, 3, 0)), '2026-12-05'); // 21:00 CR on the 5th
// missing sections
const m = N.parseNotes({ energy: { progress: { max: 240, current: 240 }, restore: 0 } }, t0);
assert.strictEqual(N.batteryAt(m, t0), 240); assert.strictEqual(m.temple, null); assert.strictEqual(m.weekly.ridu, null);
console.log('notes-unit ok');
