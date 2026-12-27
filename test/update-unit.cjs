// "New version" check: version order, picking the newest release of each app, the Novedades list, status.
const assert = require('assert');
const U = require('../app/src/update-check');
let n = 0;
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };

eq(U.cmpVersion('1.9.0', '1.15.2'), -1, '1.9 < 1.15 (numbers, not text)');
eq(U.cmpVersion('1.15.10', '1.15.2'), 1, 'patch 10 > 2');
eq(U.cmpVersion('1.5', '1.5.0'), 0, 'missing part counts as 0');
eq(U.isVersion('1.16.0'), true, 'plain version');
eq(['1.16.0-beta', 'v1.16', '', '1', '1..2', '12345.1'].map(U.isVersion), [false, false, false, false, false, false], 'odd versions refused');

const body = [
  '### Novedades',
  '- Aviso cuando hay una **versión nueva** en [GitHub](https://github.com)',
  '* Las builds <b>se ven</b> mejor',
  'texto suelto que no es lista',
  '- ',
  '### SHA-256',
  '- not a note',
].join('\n');
eq(U.parseNotes(body), ['Aviso cuando hay una versión nueva en GitHub', 'Las builds se ven mejor'], 'notes: list under Novedades only, plain text');
eq(U.parseNotes('PC 1.16.0\n\n### SHA-256\n```\nabc  f.zip\n```'), [], 'no Novedades section -> no notes');
eq(U.parseNotes(`### What's new\n${Array.from({ length: 9 }, (_, i) => `- line ${i}`).join('\n')}`).length, 6, 'English heading works, at most 6 lines');
eq(U.parseNotes(`### Novedades\n- ${'x'.repeat(400)}`)[0].length, 160, 'long line cut');
eq(U.parseNotes(null), [], 'no body');
const both = '### Novedades\n- Hola\n- Otra\n\n### What\'s new\n- Hello\n- Another\n\nPC 1.22.0';
eq(U.parseNotes(both), ['Hola', 'Otra'], 'Spanish list when both are there');
eq(U.parseNotes(both, 'en'), ['Hello', 'Another'], 'English list when asked for');
eq(U.parseNotes('### Novedades\n- Hola', 'en'), [], 'no English list -> none (the app falls back to Spanish)');
eq(U.pickLatest([{ tag_name: 'pc-v9.0.0', body: both }], 'pc').notesEn, ['Hello', 'Another'], 'pickLatest keeps both lists');

const rel = (tag, extra = {}) => ({ tag_name: tag, draft: false, prerelease: false, body: `### Novedades\n- ${tag}`, published_at: '2026-12-08T22:36:49Z', html_url: 'https://evil.example/', ...extra });
const list = [rel('android-v1.5.1'), rel('pc-v1.15.2'), rel('pc-v1.16.0'), rel('pc-v1.17.0', { draft: true }), rel('pc-v1.18.0', { prerelease: true }), rel('pc-v9.9.9-rc1'), rel('pc-v1.9.0'), { tag_name: 5 }, null];
const pc = U.pickLatest(list, 'pc');
eq(pc, { version: '1.16.0', tag: 'pc-v1.16.0', url: `https://github.com/${U.REPO}/releases/tag/pc-v1.16.0`, notes: ['pc-v1.16.0'], notesEn: [], publishedAt: '2026-12-08T22:36:49Z' }, 'pc: newest published, link built from the tag');
eq(U.pickLatest(list, 'android').version, '1.5.1', 'android picks its own kind');
eq(U.pickLatest([rel('pc-v1.0.0')], 'android'), null, 'none of that kind');
eq(U.pickLatest({ message: 'API rate limit exceeded' }, 'pc'), null, 'error answer from GitHub');
eq(U.pickLatest(list, 'ios'), null, 'unknown kind');

eq(U.status({ current: '1.15.2', latest: pc, skip: '' }).newer, true, 'newer');
eq(U.status({ current: '1.15.2', latest: pc, skip: '1.16.0' }).skipped, true, 'skipped that version');
eq(U.status({ current: '1.15.2', latest: pc, skip: '1.15.9' }).skipped, false, 'skip of another version does not hide a newer one');
eq(U.status({ current: '1.16.0', latest: pc, skip: '' }).newer, false, 'same version');
eq(U.status({ current: '1.17.0', latest: pc }).newer, false, 'running a newer build');
eq(U.status({ current: null, latest: pc }).newer, false, 'unknown current version');
eq(U.status({ current: '1.15.2', latest: null, error: 'network' }), { current: '1.15.2', enabled: true, checkedAt: null, error: 'network', latest: null, newer: false, skipped: false }, 'no data');

const now = Date.parse('2026-12-09T00:00:00Z');
eq([U.due(null, now), U.due(now - U.EVERY + 1000, now), U.due(now - U.EVERY, now), U.due(now + 3600e3, now)], [true, false, true, true], 'due every 6 h (and after a clock change)');
eq(U.RELEASES_URL, 'https://api.github.com/repos/Kirizanai/zzz-proxy-desk/releases?per_page=10', 'fixed public URL');
console.log(`${n} passed`);
