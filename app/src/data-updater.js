'use strict';
const { tr } = require('./i18n');
let LANG = 'es';
/**
 * Game-data updater. Keeps agents, W-Engines, disc sets, weights, breakpoints, icons and the
 * EN/ES name table current without a new .exe:
 *  1. read the upstream file list (GitHub tree API, unauthenticated) and compare git blob SHAs
 *     with what we already have (bundled manifest + previous updates)
 *  2. download only what changed into a staging folder, parse every JSON
 *  3. test-load the engine from staging; only if it works, merge staging into the cache
 * The app always reads cache first, then the bundled copy, so a bad update never breaks it.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { buildProvisional } = require('./provisional');

const UPSTREAM = { owner: 'southxpaw', repo: 'zzz.optimizer', ref: 'trunk', prefix: 'src/assets/data/' };
const NAMES = { owner: 'EnkaNetwork', repo: 'API-docs', ref: 'master', files: ['store/zzz/locs.json', 'store/zzz/equipments.json', 'store/zzz/avatars.json', 'store/zzz/weapons.json'] };
const ROOT_JSON = ['agents.json', 'wengines.json', 'agent-stat-weights.json', 'agent-breakpoints.json', 'mindscape-stats.json'];
const IMAGE_DIRS = ['images/agents/', 'images/discs/', 'images/wengines/', 'images/elements/', 'images/roles/'];
const UA = 'ZZZ-Proxy-Desk/1.3 (personal use)';

function wanted(rel) {
  if (ROOT_JSON.includes(rel)) return true;
  if (/^equipment\/\d+\.json$/.test(rel)) return true;
  return IMAGE_DIRS.some((d) => rel.startsWith(d)) && /\.(webp|png)$/i.test(rel);
}

function readJSON(f, fallback) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fallback; } }
function gitBlobSha(buf) { return crypto.createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex'); }

async function fetchBuf(fetchFn, url, accept) {
  const r = await fetchFn(url, { headers: { 'User-Agent': UA, ...(accept ? { Accept: accept } : {}) } });
  if (!r.ok) { const e = new Error(`${r.status} en ${url.replace(/^https:\/\/[^/]+\//, '')}`); e.status = r.status; throw e; }
  return Buffer.from(await r.arrayBuffer());
}
async function tree(fetchFn, { owner, repo, ref }) {
  const override = process.env.ZZZ_UPDATE_TREE_DIR; // tests only
  if (override) return readJSON(path.join(override, `${owner}__${repo}.json`), { tree: [] });
  const buf = await fetchBuf(fetchFn, `https://api.github.com/repos/${owner}/${repo}/git/trees/${ref}?recursive=1`, 'application/vnd.github+json');
  return JSON.parse(buf.toString('utf8'));
}
const raw = ({ owner, repo, ref }, p) => `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${p}`;

/** Same EN/ES table the app ships (suits, agents, W-Engines), rebuilt from the four name files. */
function buildLocale(files) {
  const locs = files['store/zzz/locs.json'];
  const en = locs.en || {}, es = locs.es || {};
  const out = { suits: {}, agents: {}, wengines: {} };
  for (const [sid, s] of Object.entries(files['store/zzz/equipments.json']?.Suits || {})) out.suits[sid] = { en: en[s.Name], es: es[s.Name] };
  for (const [aid, v] of Object.entries(files['store/zzz/avatars.json'] || {})) out.agents[aid] = { en: en[v.Name] || v.Name, es: es[v.Name] || v.Name };
  for (const [wid, v] of Object.entries(files['store/zzz/weapons.json'] || {})) { const n = v.ItemName || v.Name; out.wengines[wid] = { en: en[n] || n, es: es[n] || n }; }
  if (Object.keys(out.suits).length < 20) throw new Error(tr(LANG, 'data.names'));
  return out;
}

// Provisional entries for agents/W-Engines the game data does not have yet (see provisional.js). PROV_V forces one
// rebuild after an app update that changes how they are made.
const PROV_V = 1;
const ICON_HOST = 'enka.network';
async function buildProvisionalFile(fetchFn, dirs, files = {}) {
  const get = async (f) => files[f] || JSON.parse((await fetchBuf(fetchFn, raw(NAMES, f))).toString('utf8'));
  const load = makeLoader(dirs);
  const [avatars, weapons, agents, wengines, locale] = await Promise.all([
    get('store/zzz/avatars.json'), get('store/zzz/weapons.json'),
    load('assets/data/agents.json'), load('assets/data/wengines.json'), load('assets/data/locale.json').catch(() => ({})),
  ]);
  const p = buildProvisional({ avatars, weapons, locale, agents, wengines });
  return { agents: p.agents, wengines: p.wengines, icons: p.icons };
}
/** Icons of provisional entries that are not on disk yet: downloaded once into the cache (the app then shows them offline). */
const ICON_MAX_IN = 16 * 1024 * 1024; // what is downloaded (a full-size portrait can be several MB)
const ICON_MAX_OUT = 4 * 1024 * 1024; // what is kept
/**
 * A picture no wider than maxW (0: as it is), as PNG. Uses Electron's image decoder in the app; where it is not
 * there (plain Node in tests), a picture that would need shrinking is kept only if it is already small.
 */
function shrinkIcon(buf, maxW) {
  if (!maxW) return buf;
  let nativeImage = null;
  try { ({ nativeImage } = require('electron')); } catch { /* not in Electron */ }
  if (!nativeImage?.createFromBuffer) return buf.length <= ICON_MAX_OUT ? buf : null;
  const img = nativeImage.createFromBuffer(buf);
  if (img.isEmpty()) return null;
  const { width } = img.getSize();
  if (width <= maxW && buf.length <= ICON_MAX_OUT) return buf;
  // Smaller steps until it fits (a busy picture makes a bigger PNG).
  for (let w = Math.min(width, maxW); w >= 200; w = Math.round(w * 0.75)) {
    const out = img.resize({ width: w, quality: 'best' }).toPNG();
    if (out.length <= ICON_MAX_OUT) return out;
  }
  return null;
}

async function ensureProvisionalIcons(fetchFn, cacheDir, bundledDir) {
  let prov;
  try { prov = await makeLoader([cacheDir, bundledDir])('assets/data/provisional.json'); } catch { return 0; }
  let got = 0;
  for (const it of (prov.icons || []).slice(0, 40)) {
    try {
      const u = new URL(it.url);
      if (u.protocol !== 'https:' || u.hostname !== ICON_HOST || !/^\/ui\/zzz\/[\w-]+\.(png|webp)$/.test(u.pathname)) continue;
      if (!/^assets\/data\/images\/(agents|agents\/thumbs|wengines)\/[\p{L}\p{N}_ -]+\.webp$/u.test(it.rel)) continue;
      if (fs.existsSync(path.join(cacheDir, it.rel)) || fs.existsSync(path.join(bundledDir, it.rel))) continue;
      let buf = await fetchBuf(fetchFn, it.url);
      const png = buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const webp = buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP';
      if ((!png && !webp) || buf.length > ICON_MAX_IN) continue;
      // Agent portraits come full size (several MB): kept at the size the app's own pictures have.
      buf = shrinkIcon(buf, /\/agents\/thumbs\//.test(it.rel) ? 400 : /\/agents\//.test(it.rel) ? 900 : 0);
      if (!buf || buf.length > ICON_MAX_OUT) continue;
      const out = path.join(cacheDir, it.rel);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, buf);
      got++;
    } catch { /* an icon is optional: tried again on the next update */ }
  }
  return got;
}

function walk(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p, base, out); else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

/**
 * @param {object} o
 * @param {string} o.bundledDir   app data dir (contains assets/data + manifest.json)
 * @param {string} o.cacheDir     userData/data-cache
 * @param {Function} o.fetch      fetch implementation (electron net.fetch)
 * @param {Function} o.validate   async (stagingLoader) => { agents } — throws if the engine can't load
 */
async function update({ bundledDir, cacheDir, fetch: fetchFn, validate, onProgress, lang }) {
  LANG = lang || 'es';
  const bundled = readJSON(path.join(bundledDir, 'manifest.json'), { files: {} }).files;
  const cacheManifestFile = path.join(cacheDir, 'manifest.json');
  const cached = readJSON(cacheManifestFile, { files: {} });
  const known = (k) => cached.files[k] || bundled[k];
  const staging = path.join(path.dirname(cacheDir), 'data-staging');
  fs.rmSync(staging, { recursive: true, force: true });

  // 1) what changed upstream
  const t = await tree(fetchFn, UPSTREAM);
  const todo = [];
  for (const e of t.tree || []) {
    if (e.type !== 'blob' || !e.path.startsWith(UPSTREAM.prefix)) continue;
    const rel = e.path.slice(UPSTREAM.prefix.length);
    if (!wanted(rel)) continue;
    if (known(`assets/data/${rel}`) !== e.sha) todo.push({ rel: `assets/data/${rel}`, src: e.path, sha: e.sha });
  }
  let namesTodo = [];
  try {
    const tn = await tree(fetchFn, NAMES);
    const shas = Object.fromEntries((tn.tree || []).filter((e) => NAMES.files.includes(e.path)).map((e) => [e.path, e.sha]));
    if (NAMES.files.every((f) => shas[f]) && NAMES.files.some((f) => known(`names:${f}`) !== shas[f])) namesTodo = NAMES.files.map((f) => ({ f, sha: shas[f] }));
  } catch { /* names are optional */ }
  const needProv = namesTodo.length > 0 || todo.some((it) => /assets\/data\/(agents|wengines)\.json$/.test(it.rel)) || cached.provisionalV !== PROV_V;
  if (!todo.length && !namesTodo.length && !needProv) {
    cached.checkedAt = new Date().toISOString();
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(cacheManifestFile, JSON.stringify(cached));
    const icons = await ensureProvisionalIcons(fetchFn, cacheDir, bundledDir);
    return icons ? { changed: icons, icons, newAgents: [], newWEngines: [], newSets: [] } : { changed: 0, upToDate: true };
  }

  // 2) download into staging (6 at a time), parse JSON
  try { await download(); } catch (e) { fs.rmSync(staging, { recursive: true, force: true }); throw e; }
  async function download() {
  let done = 0;
  const queue = [...todo];
  const worker = async () => {
    while (queue.length) {
      const it = queue.shift();
      const buf = await fetchBuf(fetchFn, raw(UPSTREAM, it.src));
      if (it.rel.endsWith('.json')) JSON.parse(buf.toString('utf8'));
      if (gitBlobSha(buf) !== it.sha) throw new Error(tr(LANG, 'data.partial', it.rel));
      const out = path.join(staging, it.rel);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, buf);
      onProgress?.({ done: ++done, total: todo.length });
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, todo.length) }, worker));
  const files = {};
  if (namesTodo.length) {
    for (const { f } of namesTodo) files[f] = JSON.parse((await fetchBuf(fetchFn, raw(NAMES, f))).toString('utf8'));
    const out = path.join(staging, 'assets/data/locale.json');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(buildLocale(files)));
  }
  if (needProv) {
    try {
      const prov = await buildProvisionalFile(fetchFn, [staging, cacheDir, bundledDir], files);
      const out = path.join(staging, 'assets/data/provisional.json');
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, JSON.stringify(prov));
    } catch (e) { console.error('provisional', e.message); /* optional: the rest of the update still goes in */ }
  }
  }

  try {
    return await commitIfValid();
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }

  async function commitIfValid() {
  // 3) test-load the engine reading staging → cache → bundled
  const before = await validate(makeLoader([cacheDir, bundledDir]));
  const after = await validate(makeLoader([staging, cacheDir, bundledDir]));
  if (after.agents.length < before.agents.length) throw new Error(tr(LANG, 'data.fewerAgents'));

  // 4) commit
  for (const rel of walk(staging)) {
    const dst = path.join(cacheDir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(path.join(staging, rel), dst);
  }
  for (const it of todo) cached.files[it.rel] = it.sha;
  for (const { f, sha } of namesTodo) cached.files[`names:${f}`] = sha;
  const provMade = fs.existsSync(path.join(staging, 'assets/data/provisional.json'));
  if (provMade) cached.provisionalV = PROV_V;
  cached.checkedAt = cached.updatedAt = new Date().toISOString();
  fs.writeFileSync(cacheManifestFile, JSON.stringify(cached));
  const icons = await ensureProvisionalIcons(fetchFn, cacheDir, bundledDir);

  const ids = (l) => new Set(l.map((x) => x.id));
  const oldA = ids(before.agents), oldW = ids(before.wEngines), oldS = new Set(before.discSetNames);
  return {
    changed: todo.length + (namesTodo.length ? 1 : 0) + (provMade ? 1 : 0) + icons,
    icons,
    newAgents: after.agents.filter((a) => !oldA.has(a.id)).map((a) => a.name),
    newWEngines: after.wEngines.filter((w) => !oldW.has(w.id)).map((w) => w.name),
    newSets: after.discSetNames.filter((n) => !oldS.has(n)),
  };
  }
}

/** Loader for createEngine: first directory that has the file wins. */
function makeLoader(dirs) {
  return async (p) => {
    for (const d of dirs) {
      const f = path.join(d, p);
      if (fs.existsSync(f)) return JSON.parse(await fs.promises.readFile(f, 'utf8'));
    }
    const e = new Error(`404 ${p}`); e.status = 404; throw e;
  };
}
/** Equipment ids present on disk (for disc sets newer than the bundled code list). */
function equipmentIds(dirs) {
  const ids = new Set();
  for (const d of dirs) { const e = path.join(d, 'assets/data/equipment'); if (fs.existsSync(e)) for (const f of fs.readdirSync(e)) { const m = f.match(/^(\d+)\.json$/); if (m) ids.add(m[1]); } }
  return [...ids];
}
/** Images that exist only in the cache (new agents, sets, W-Engines) → file paths. */
function cachedImages(cacheDir) {
  return walk(cacheDir).filter((r) => r.startsWith('assets/data/images/')).map((r) => [r, path.join(cacheDir, r)]);
}

module.exports = { update, makeLoader, equipmentIds, cachedImages, gitBlobSha, wanted, ensureProvisionalIcons, buildProvisionalFile, PROV_V };
