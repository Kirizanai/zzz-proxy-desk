// Redemption codes: input splitting, community list parsing, picking new codes, answer classes.
const assert = require('assert');
const C = require('../app/src/codes');
let n = 0;
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };

eq(C.splitInput('zzz25abcd, ZZZ25ABCD\nvoidhunter;  bad! x JRNY2SKY'), ['ZZZ25ABCD', 'VOIDHUNTER', 'JRNY2SKY'], 'split, upper case, no repeats, junk dropped');
eq(C.splitInput(''), [], 'empty');
eq(C.splitInput(Array.from({ length: 30 }, (_, i) => `CODE${String(i).padStart(3, '0')}`).join(' ')).length, C.MAX_PER_RUN, 'capped');

const list = C.parseList({ codes: [{ code: 'jrny2sky', status: 'OK', rewards: 'Polychrome x300' }, { code: 'OLD12345', status: 'NOT_OK' }, { code: 'JRNY2SKY', status: 'OK' }, { code: '<script>', status: 'OK' }, { code: 'ZZZANGELS' }], game: 'nap' });
eq(list, [{ code: 'JRNY2SKY', rewards: 'Polychrome x300' }, { code: 'ZZZANGELS', rewards: '' }], 'list: OK codes only, valid, no repeats');
eq(C.parseList(null), [], 'bad list');
eq(C.parseList({ codes: 'x' }), [], 'bad list shape');

const tried = { JRNY2SKY: { result: 'claimed' }, ZZZANGELS: { result: 'login' } };
eq(C.pickNew(list, tried).map((x) => x.code), ['ZZZANGELS'], 'final results are skipped, retryable ones come back');
eq(C.pickNew(list, {}).length, 2, 'all new');

const cases = [
  [{ retcode: 0 }, 'ok'], [{ retcode: -2017 }, 'claimed'], [{ retcode: -2018 }, 'claimed'], [{ retcode: -2001 }, 'invalid'],
  [{ retcode: -2003 }, 'invalid'], [{ retcode: -2006 }, 'invalid'], [{ retcode: -2008 }, 'region'], [{ retcode: -2011 }, 'level'],
  [{ retcode: -2016 }, 'cooldown'], [{ retcode: -1071 }, 'login'], [{ retcode: -1073 }, 'noaccount'], [{ retcode: 10035 }, 'verify'],
  [{ retcode: 0, data: { gt_result: { risk_code: 5001, gt: 'g', challenge: 'c', success: 1 } } }, 'verify'],
  [{ retcode: 0, data: { gt_result: { risk_code: 0, gt: '', challenge: '', success: 0 } } }, 'ok'],
  [{ retcode: -1 }, 'network'], [{}, 'network'], [{ retcode: -9999 }, 'other'],
];
for (const [ans, want] of cases) eq(C.classify(ans), want, `classify ${JSON.stringify(ans)}`);

(async () => {
  const good = async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ codes: [{ code: 'JRNY2SKY', status: 'OK' }] }) });
  eq(await C.fetchList(good, 'test'), [{ code: 'JRNY2SKY', rewards: '' }], 'fetch list');
  await assert.rejects(C.fetchList(async () => ({ ok: false, status: 503, text: async () => '' }), 'test'), /503/); n++;
  await assert.rejects(C.fetchList(async () => ({ ok: true, status: 200, text: async () => 'not json' }), 'test')); n++;
  console.log(`${n} passed`);
})();
