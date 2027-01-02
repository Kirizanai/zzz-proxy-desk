'use strict';
/*
 * window.zzz for the Android app: everything runs on the phone. The engine and the disc parser are the
 * PC's; the Android side (window.ZZZNative) only does what a web page cannot: pick/share images and read
 * their text with ML Kit, and fetch the UID showcase without browser CORS limits.
 */
import { createEngine } from '../../engine/src/api.ts';
const P = require('../../app/src/ocr-parse.js');
const { tr } = require('../../app/src/i18n.js');
const G = require('../../app/src/gacha.js');
const Planner = require('../../app/src/planner.js');
const agentMaterials = require('./agent-materials.json');
const UPD = require('../../app/src/update-check.js');
const WHY = require('../../app/src/why.js');
const PRY = require('../../app/src/prydwen.js');
const N = require('../../app/src/notes.js');
const HP = require('../../app/src/hoyolab-parse.js');
const CH = require('../../app/src/challenges.js');
const PROV = require('../../app/src/provisional.js');
const { mergeChallengeSnapshots } = require('./challenge-snapshot.js');
const { readDisc } = require('./disc-ocr.js');
const { readHoyolab, buildNameMatcher } = require('./hoyolab-ocr.js');

window.__web = true;
window.__apk = true;
document.documentElement.classList.add('apk');

const NATIVE = window.ZZZNative || null;
const DATA = '../data/';
const KEY = 'zzzScore.v1';
const lang = () => window.__lang || state.settings.lang || 'es';
const t = (k, ...a) => tr(lang(), k, ...a);

// ------------------------------------------------------------------ saved state (on the phone)
const DEFAULT_SETTINGS = {
  lang: (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en',
  statsView: { battle: false, wengine: true, mindscape: true, passives: true, fourPiece: true },
  signals: { includeMono: false, showUid: false, histView: 'grid', histSort: 'new', animateNew: true }, builds: { size: 'm', sort: 'score' }, look: { theme: 'neon', motion: true },
  updates: { check: true, skip: '' }, // new version notice (GitHub releases)
  guides: { official: true, prydwen: false }, // "Comparar guías" columns
  // Bring what is new from the paired PC when the app opens (and when it comes back after 10 minutes away).
  autoSync: true,
  // Reminders as real notifications (Android asks for permission when one is turned on).
  remind: { battery: false, batteryAt: 220, challenges: false, days: 2, time: '21:00' },
};
function loadState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; }
  s = s && typeof s === 'object' ? s : {};
  const builds = { ...s.builds };
  const pcBuilds = { ...s.pcBuilds };
  const legacyShowcase = { ...s.legacyShowcase };
  for (const [id, build] of Object.entries(builds)) {
    if (build?.source === 'hoyolab' && !build.phone) {
      pcBuilds[id] ??= build;
      delete builds[id];
    } else if (build?.source === 'enka') {
      legacyShowcase[id] ??= build;
      delete builds[id];
    }
  }
  return {
    uid: s.uid || '', showcaseUid: s.showcaseUid || '', showcases: s.showcases || {}, legacyShowcase,
    myUid: typeof s.myUid === 'string' ? s.myUid : '', // "Es mi cuenta": this UID's showcase builds go into your builds
    builds, pcBuilds, pcPlayer: s.pcPlayer || null, sync: s.sync || null, challenges: s.challenges || {},
    history: s.history || {}, capturesDraft: s.capturesDraft || null,
    shareArt: { ...s.shareArt },
    signals: s.signals && s.signals.snapshot ? s.signals : null, // Signal Search records brought from the PC
    guides: s.guides && typeof s.guides === 'object' ? s.guides : {}, // official HoYoLAB guides brought from the PC
    notes: s.notes || null, checkin: s.checkin || null, region: s.region || null, reminded: s.reminded || {}, // last battery read and server region, from the PC (reminders)
    updates: s.updates && typeof s.updates === 'object' ? s.updates : {}, // { checkedAt, latest, error }
    pcPrefs: s.pcPrefs && typeof s.pcPrefs === 'object' ? s.pcPrefs : {}, // profile picked on the phone for PC builds
    gameCheck: s.gameCheck && typeof s.gameCheck === 'object' ? s.gameCheck : null, // last look for new agents (phone)
    pcHoyo: s.pcHoyo && typeof s.pcHoyo === 'object' ? s.pcHoyo : null, // whether the paired PC has HoYoLAB connected (last sync)
    // HoYoLAB signed in on the phone itself (account info only: the session never leaves its own WebView).
    hoyo: s.hoyo && typeof s.hoyo === 'object' ? s.hoyo : { connected: false },
    phoneGuides: s.phoneGuides && typeof s.phoneGuides === 'object' ? s.phoneGuides : {}, // HoYoLAB plans read on the phone
    pcGuides: s.pcGuides && typeof s.pcGuides === 'object' ? s.pcGuides : (s.guides && typeof s.guides === 'object' ? s.guides : {}), // plans the PC sent
    signalsMeta: s.signalsMeta && typeof s.signalsMeta === 'object' ? s.signalsMeta : {}, // { uid, histDone } for the phone's own reads
    settings: { ...DEFAULT_SETTINGS, ...(s.settings || {}), statsView: { ...DEFAULT_SETTINGS.statsView, ...(s.settings?.statsView || {}) }, signals: { ...DEFAULT_SETTINGS.signals, ...(s.settings?.signals || {}) }, builds: { ...DEFAULT_SETTINGS.builds, ...(s.settings?.builds || {}) }, updates: { ...DEFAULT_SETTINGS.updates, ...(s.settings?.updates || {}) }, guides: { ...DEFAULT_SETTINGS.guides, ...(s.settings?.guides || {}) }, remind: { ...DEFAULT_SETTINGS.remind, ...(s.settings?.remind || {}) } },
  };
}
const state = loadState();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.error('save', e); }
}
window.__lang = state.settings.lang;

// ------------------------------------------------------------------ events (same names as the PC)
const listeners = new Map();
const on = (ch) => (cb) => {
  if (!listeners.has(ch)) listeners.set(ch, new Set());
  listeners.get(ch).add(cb);
  return () => listeners.get(ch).delete(cb);
};
function emit(ch, payload) {
  for (const cb of listeners.get(ch) || []) { try { cb(payload); } catch (e) { console.error(ch, e); } }
}

/** A PC build's input with the profile picked on the phone, if any. */
const pcInput = (input) => (state.pcPrefs?.[input.agentId] ? { ...input, preferredBuildType: state.pcPrefs[input.agentId] } : input);

// ------------------------------------------------------------------ Inicio: battery and "Hoy" from the PC
// What the PC read last time. The battery keeps counting from that read; what a new day (or week) resets is shown
// reset, so an old read never says "done" for today.
const checkinDay = (t = Date.now()) => new Date(t + 8 * 3600_000).toISOString().slice(0, 10); // HoYoLAB check-in day (00:00 UTC+8)
function notesView() {
  const n = state.notes;
  if (!n?.battery) return { connected: false, fromPc: true, phone: !!state.hoyo?.connected };
  const now = Date.now();
  const sameDay = state.region ? N.gameDayKey(state.region, n.fetchedAt) === N.gameDayKey(state.region, now) : now - n.fetchedAt < 3 * 3600e3;
  const out = { fetchedAt: n.fetchedAt, battery: n.battery };
  if (n.engagement) out.engagement = sameDay ? n.engagement : { current: 0, max: n.engagement.max };
  if (n.scratch != null) out.scratch = sameDay ? n.scratch : false;
  if (n.video && sameDay) out.video = n.video;
  if (n.ridu) out.weekly = { ridu: n.ridu.resetAt && now >= n.ridu.resetAt ? { current: 0, max: n.ridu.max } : { current: n.ridu.current, max: n.ridu.max } };
  return { connected: true, fromPc: n.src !== 'phone', phone: !!state.hoyo?.connected, notes: out };
}
function checkinView() {
  const c = state.checkin;
  return c ? { today: checkinDay(), day: c.day, signed: c.signed, fromPc: c.src !== 'phone' } : {};
}

// ------------------------------------------------------------------ engine
async function loadJSON(p) {
  if (p === 'assets/data/provisional.json') return provisionalData();
  const r = await fetch(DATA + p);
  if (!r.ok) { const e = new Error(`404 ${p}`); e.status = 404; throw e; }
  return r.json();
}
// Agents/W-Engines the game data does not have yet: the ones that came in the app, plus newer ones the PC sent
// (with their icons). The engine only uses an entry while the real one is missing.
const PROV_KEY = 'zzzScore.provisional';
let provFromPc = (() => { try { return JSON.parse(localStorage.getItem(PROV_KEY) || 'null'); } catch { return null; } })();
async function provisionalData() {
  let bundled = null;
  try { const r = await fetch(DATA + 'assets/data/provisional.json'); if (r.ok) bundled = await r.json(); } catch { bundled = null; }
  return { agents: { ...(bundled?.agents || {}), ...(provFromPc?.agents || {}) }, wengines: { ...(bundled?.wengines || {}), ...(provFromPc?.wengines || {}) } };
}
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
/** Keeps only well-formed entries from the PC (it is our own PC, but the phone never trusts what comes in blindly). */
function cleanProvisional(p) {
  if (!p || typeof p !== 'object') return null;
  const agents = {}, wengines = {}, icons = {};
  for (const [id, a] of Object.entries(p.agents || {}).slice(0, 20)) {
    if (!/^\d{4,5}$/.test(id) || !a || typeof a.name !== 'string' || a.name.length > 40 || !a.lvl60_stats || !isNum(a.lvl60_stats.HpMax) || !isNum(a.lvl60_stats.Attack)) continue;
    agents[id] = { ...a, id: Number(id), provisional: true };
  }
  for (const [id, w] of Object.entries(p.wengines || {}).slice(0, 20)) {
    if (!/^\d{5}$/.test(id) || !w || typeof w.Name !== 'string' || w.Name.length > 60 || !isNum(w.BaseProperty?.Value)) continue;
    wengines[id] = { ...w, Id: Number(id), provisional: true };
  }
  let total = 0;
  for (const [rel, url] of Object.entries(p.icons || {}).slice(0, 40)) {
    if (!/^assets\/data\/images\/(agents|agents\/thumbs|wengines)\/[\p{L}\p{N}_ -]+\.webp$/u.test(rel)) continue;
    if (typeof url !== 'string' || !/^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(url) || url.length > 420000 || total + url.length > 1300000) continue;
    icons[rel] = url; total += url.length;
  }
  return Object.keys(agents).length || Object.keys(wengines).length ? { agents, wengines, icons } : null;
}
let ready = null;
let engine, locale, matchSet, matchAgent, matchWEngine, bangboo = null, info = {};
function boot() {
  if (!ready) {
    ready = (async () => {
      info = await loadJSON('build-info.json').catch(() => ({}));
      engine = await createEngine(loadJSON, { extraEquipmentIds: info.equipmentIds || [] });
      locale = await loadJSON('assets/data/locale.json');
      try { bangboo = await loadJSON('assets/data/bangboo.json'); } catch { bangboo = null; }
      matchSet = P.buildSetMatcher(locale);
      matchAgent = P.buildAgentMatcher(engine.agents, locale);
      matchWEngine = buildNameMatcher(engine.wEngines.map((w) => ({ id: String(w.id), name: w.name })), locale?.wengines);
      applySupportGuides();
    })();
  }
  return ready;
}

// ------------------------------------------------------------------ builds
const CALC_VERSION = 2;
function recordHistory(agentId, score, grade, src, at = new Date().toISOString()) {
  if (score == null || grade === 'INCOMPLETE') return;
  const list = (state.history[agentId] = state.history[agentId] || []);
  const last = list[list.length - 1];
  if (last && Math.abs(last.score - score) < 0.05) return;
  list.push({ t: at, score, grade, src, calc: CALC_VERSION });
  if (list.length > 200) list.splice(0, list.length - 200);
}
function discKey(input) {
  const d = Object.values(input.discs || {}).filter(Boolean)
    .map((x) => [x.slot, x.set, x.mainStat?.type, x.level, (x.subStats || []).map((s) => `${s.type}:${s.rolls}`).sort().join(',')].join('|')).sort();
  return JSON.stringify([d, input.wEngineId, input.wEngineRefinement, input.mindscapeLevel, input.level]);
}
function summarize(agentId, b = state.builds[agentId], personal = true) {
  if (!b) return null;
  try {
    const r = engine.evaluate(b.input);
    let battle = null;
    try { battle = { parts: engine.battleParts(b.input), all: engine.statsWith(b.input, { wengine: true, mindscape: true, passives: true, fourPiece: true }) }; } catch { battle = null; }
    return { agentId, source: b.source, updatedAt: b.updatedAt, inShowcase: b.source === 'uid' ? b.inShowcase !== false : undefined, result: r, battle, official: null, guide: null, pcGuide: personal ? guideFor(agentId, b.input) : null, history: personal ? (state.history[agentId] || []).filter((row) => row.src !== 'enka' && row.src !== 'hoyolab') : [] };
  } catch (e) {
    return { agentId, source: b.source, updatedAt: b.updatedAt, error: String(e.message || e) };
  }
}
const allBuilds = () => Object.keys(state.builds).map((id) => summarize(id)).filter(Boolean);
/** The HoYoLAB plan the PC sent for this agent, with what this build has ticked (W-Engine, 4/2-piece sets). */
function guideFor(agentId, input) {
  const g = state.guides?.[String(agentId)];
  if (!g) return null;
  const pieces = {};
  for (const d of Object.values(input?.discs || {})) if (d?.set) pieces[d.set] = (pieces[d.set] || 0) + 1;
  return {
    weapons: g.weapons.map((w) => ({ ...w, equipped: !!input && String(w.id) === String(input.wEngineId || '') })),
    sets: g.sets.map((x) => ({ ...x, met: !!input && (pieces[x.set] || 0) >= x.need })),
    mains: g.mains, subs: g.subs, targets: g.targets,
  };
}
function personalBuildEntries() { return Object.entries({ ...state.pcBuilds, ...state.builds }); }

function buildCards(builds) {
  return Object.entries(builds).map(([agentId, build]) => ({
    agentId, name: engine.agents.find((agent) => String(agent.id) === agentId)?.name || agentId,
    score: build.lastScore, grade: build.lastGrade, updatedAt: build.updatedAt, source: build.source,
  }));
}

function showcaseView() {
  const snapshot = state.showcases[state.showcaseUid];
  return snapshot ? {
    uid: state.showcaseUid, player: snapshot.player, fetchedAt: snapshot.fetchedAt, mine: !!state.showcaseUid && state.showcaseUid === state.myUid,
    ttl: snapshot.ttl, builds: buildCards(snapshot.builds),
  } : null;
}

// ------------------------------------------------------------------ "Comparar guías": Prydwen column
// Same rules as the PC (app/src/prydwen.js, agreed with Prydwen): an agent's page only when its column is on and
// the agent is opened, each page at most once a week, 10 s between reads, and what is read stays on this phone.
// The Android side fetches (no browser CORS) and also keeps the 10 s gap; the page parses with DOMParser.
const PRY_KEY = 'zzzScore.prydwen';
const pry = (() => {
  let c = null;
  try { c = JSON.parse(localStorage.getItem(PRY_KEY) || 'null'); } catch { c = null; }
  c = c && typeof c === 'object' ? c : {};
  return { index: c.index || null, agents: c.agents && typeof c.agents === 'object' ? c.agents : {}, fetched: c.fetched && typeof c.fetched === 'object' ? c.fetched : {} };
})();
const savePry = () => { try { localStorage.setItem(PRY_KEY, JSON.stringify(pry)); } catch (e) { console.error('save prydwen', e); } };
let pryFetcher = null;
const prydwenFetcher = () => pryFetcher || (pryFetcher = PRY.createFetcher({
  userAgent: '', // set by the Android side
  fetchImpl: async (url) => {
    if (!NATIVE?.prydwenGet) throw new Error(t('gc.offline'));
    const r = await tracked('www.prydwen.gg', 'prydwen', () => nativeCall('prydwenGet', url));
    if (!r || !r.status) throw new Error(t('gc.offline')); // no answer: may be tried again right away
    return { ok: r.status >= 200 && r.status < 300, status: r.status, url: r.url || url, text: async () => String(r.body || '') };
  },
}));
const prydwenApi = {
  prydwenGet: async (agentId) => {
    const id = String(agentId || '');
    const entry = /^\d{1,8}$/.test(id) ? pry.agents[id] || null : null;
    return { index: pry.index, entry, indexDue: PRY.mayFetch(pry, 'index'), entryDue: !entry || PRY.mayFetch(pry, entry.slug), manualIn: PRY.manualIn(pry, entry ? entry.slug : 'index'), url: entry ? PRY.pageUrl(entry.slug) : PRY.indexUrl() };
  },
  prydwenWait: async () => ({ ms: prydwenFetcher().waitMs(), gap: PRY.GAP_MS }),
  prydwenFetch: async (req) => {
    if (!state.settings.guides?.prydwen) throw new Error(t('gc.off'));
    const key = req?.index ? 'index' : String(req?.slug || '');
    if (key !== 'index' && !PRY.SLUG_RE.test(key)) throw new Error('bad page name');
    const mode = ['missing', 'manual'].includes(req?.mode) ? req.mode : 'auto';
    if (!PRY.mayFetch(pry, key, Date.now(), mode)) return { skipped: true, manualIn: PRY.manualIn(pry, key) };
    const before = pry.fetched[key];
    pry.fetched[key] = Date.now(); savePry();
    try {
      return { html: key === 'index' ? await prydwenFetcher().index() : await prydwenFetcher().agent(key) };
    } catch (e) {
      if (!e.status) { if (before) pry.fetched[key] = before; else delete pry.fetched[key]; savePry(); }
      throw e;
    }
  },
  prydwenSave: async (req) => {
    if (req?.index) {
      const list = PRY.cleanIndex(req.index);
      if (list.length) pry.index = { at: Date.now(), list };
    } else {
      const id = String(req?.agentId || ''), slug = String(req?.slug || '');
      if (!/^\d{1,8}$/.test(id) || !PRY.SLUG_RE.test(slug)) throw new Error('bad agent');
      const data = PRY.cleanAgent(req.data);
      if (data) pry.agents[id] = { at: Date.now(), slug, data };
      else if (req.none) pry.agents[id] = { at: Date.now(), slug, data: null };
    }
    savePry();
    return { index: pry.index, entry: pry.agents[String(req?.agentId || '')] || null };
  },
};

// ------------------------------------------------------------------ transparency: activity log (phone)
// Every connection the phone app makes (showcase, Prydwen, new version check, your PC, pictures the page loads) is
// noted here by site and purpose, for Ajustes → Privacidad y transparencia. Same shape as the PC's activity.js.
const ACT_KEY = 'zzzScore.activity';
let actList = (() => { try { const v = JSON.parse(localStorage.getItem(ACT_KEY) || '[]'); return Array.isArray(v) ? v.slice(-400) : []; } catch { return []; } })();
let actSaveTimer = null;
const live = { active: 0, host: '', purpose: '', at: 0 };
function actRecord(host, purpose, ok, status = 0, error = '') {
  const t = Date.now(); const last = actList[actList.length - 1];
  if (last && last.host === host && last.purpose === purpose && last.ok === ok && t - last.t < 15e3) { last.count = (last.count || 1) + 1; last.t = t; }
  else { actList.push({ t, host, purpose, ok, status, error, count: 1 }); if (actList.length > 400) actList = actList.slice(-400); }
  if (!actSaveTimer) actSaveTimer = setTimeout(() => { actSaveTimer = null; try { localStorage.setItem(ACT_KEY, JSON.stringify(actList)); } catch { /* full */ } }, 1500);
}
const PURPOSE_BY_HOST = [[/^enka\.network$/, 'showcase'], [/^www\.prydwen\.gg$/, 'prydwen'], [/^api\.github\.com$/, 'updates'], [/^act-webstatic\.hoyoverse\.com$/, 'images'], [/(hoyolab|hoyoverse)\.com$/, 'hoyolab']];
const purposeOf = (host) => (PURPOSE_BY_HOST.find(([re]) => re.test(host)) || [null, 'other'])[1];
async function tracked(host, purpose, fn) {
  live.active++; Object.assign(live, { host, purpose, at: Date.now() }); emit('net:live', { ...live });
  let ok = false, status = 0, error = '';
  try {
    const r = await fn();
    status = Number(r?.status) || 0; ok = status ? status < 400 : true;
    return r;
  } catch (e) { error = String(e?.message || e).slice(0, 60); throw e; }
  finally { live.active = Math.max(0, live.active - 1); live.at = Date.now(); emit('net:live', { ...live }); actRecord(host, purpose, ok, status, error); }
}
const hostOf = (url) => { try { return new URL(url).hostname; } catch { return 'desconocido'; } };
const activityApi = {
  activityGet: async () => {
    const by = new Map();
    for (const e of actList) { const x = by.get(e.host) || { host: e.host, count: 0, last: 0, purposes: new Set(), failed: 0 }; x.count += e.count || 1; x.last = Math.max(x.last, e.t); x.purposes.add(e.purpose); if (!e.ok) x.failed += e.count || 1; by.set(e.host, x); }
    return { entries: actList.slice().reverse(), summary: [...by.values()].map((x) => ({ ...x, purposes: [...x.purposes] })).sort((a, b) => b.last - a.last), live: { ...live } };
  },
  activityClear: async () => { actList = []; try { localStorage.removeItem(ACT_KEY); } catch { /* noop */ } return true; },
  onNetLive: on('net:live'),
  onSignalsNew: on('signals:new'),
  myDataInfo: async () => {
    const size = (k) => { try { return (localStorage.getItem(k) || '').length * 2; } catch { return 0; } };
    return { dir: null, items: [['settings', KEY], ['prydwen', PRY_KEY], ['activity', ACT_KEY]].map(([what, k]) => ({ what, bytes: size(k) })).filter((x) => x.bytes > 0) };
  },
  myDataExport: async () => {
    const text = JSON.stringify({ app: 'ZZZ - Proxy Desk (Android)', exportedAt: new Date().toISOString(), state, prydwen: pry, activity: actList }, null, 1);
    if (NATIVE?.shareText) { await nativeCall('shareText', 'ZZZ-Proxy-Desk-datos.json', 'application/json', text); return null; }
    return null;
  },
  myDataWipe: async () => {
    try { if (NATIVE?.forgetPc) await nativeCall('forgetPc'); } catch { /* not paired */ }
    try { if (NATIVE?.hoyoLogout) await nativeCall('hoyoLogout'); } catch { /* not signed in */ } // "Borrar mis datos" also closes HoYoLAB
    try { if (NATIVE?.audioClear) await nativeCall('audioClear'); } catch { /* none kept */ } // the audio for the "Tu año" video
    try { localStorage.removeItem(KEY); localStorage.removeItem(PRY_KEY); localStorage.removeItem(ACT_KEY); } catch { /* noop */ }
    location.reload();
    return true;
  },
};

// ------------------------------------------------------------------ native calls
let seq = 0;
const pending = new Map();
function nativeCall(fn, ...args) {
  return new Promise((resolve, reject) => {
    const id = String(++seq);
    pending.set(id, { resolve, reject });
    try { NATIVE[fn](id, ...args); } catch (e) { pending.delete(id); reject(e); }
  });
}
function settle(id, value, error) {
  const p = pending.get(String(id)); if (!p) return;
  pending.delete(String(id));
  if (error) p.reject(new Error(error)); else p.resolve(value);
}

async function httpGetJSON(url) {
  if (NATIVE) {
    const r = await tracked(hostOf(url), purposeOf(hostOf(url)), () => nativeCall('httpGet', url));
    return { status: r.status, json: r.status === 200 ? JSON.parse(r.body) : null };
  }
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  return { status: res.status, json: res.ok ? await res.json() : null };
}

// ------------------------------------------------------------------ UID showcase
// "Es mi cuenta": same rules as the PC (app/src/main.js mergeMine). One build per agent; a newer change
// replaces it, a HoYoLAB build read on this phone stays while it is connected, agents that left stay marked.
function mergeMine(uid) {
  const snap = state.showcases[uid];
  if (!snap || !uid || uid !== state.myUid) return 0;
  let moved = 0;
  for (const [id, sc] of Object.entries(snap.builds)) {
    const prev = state.builds[id];
    if (prev && discKey(prev.input) === discKey(sc.input)) { if (prev.source === 'uid') prev.inShowcase = true; continue; }
    if (prev?.source === 'hoyolab' && state.hoyo?.connected) continue;
    const fromHere = prev?.source === 'uid' && prev.uid === uid;
    if (prev && !fromHere && (Date.parse(prev.updatedAt) || 0) > (Date.parse(sc.updatedAt) || 0)) continue;
    const input = { ...sc.input };
    if (prev?.input?.preferredBuildType) input.preferredBuildType = prev.input.preferredBuildType;
    state.builds[id] = { source: 'uid', uid, input, updatedAt: sc.updatedAt, lastScore: sc.lastScore, lastGrade: sc.lastGrade, inShowcase: true };
    recordHistory(id, sc.lastScore, sc.lastGrade, 'uid', sc.updatedAt);
    moved++;
  }
  for (const [id, b] of Object.entries(state.builds)) if (b.source === 'uid' && b.uid === uid) b.inShowcase = !!snap.builds[id];
  return moved;
}
let enkaRequest = 0;
const enkaError = (status) => ([400, 404, 424, 429, 500, 503].includes(status) ? t(`enka.${status}`) : t('enka.status', status));
async function fetchEnka(uid) {
  await boot();
  uid = String(uid || '').trim();
  if (!/^\d{6,12}$/.test(uid)) throw new Error(enkaError(400));
  const request = ++enkaRequest;
  let r;
  try { r = await httpGetJSON(`https://enka.network/api/zzz/uid/${uid}`); } catch { throw new Error(t('enka.offline')); }
  if (r.status !== 200) throw new Error(r.status ? enkaError(r.status) : t('enka.offline'));
  const json = r.json;
  if (!json || !json.PlayerInfo) throw new Error(t('enka.bad'));
  const parsed = await engine.parseEnka(uid, json);
  for (const b of parsed.builds) for (const d of Object.values(b.discs || {})) {
    const m = String(d?.set || '').match(/^Unknown Set (\d+)$/);
    if (m && locale?.suits?.[m[1]]?.en) d.set = locale.suits[m[1]].en;
  }
  if (request !== enkaRequest) return { stale: true };
  const changes = [];
  const builds = {};
  const previous = state.showcases[uid]?.builds || {};
  const now = new Date().toISOString();
  for (const b of parsed.builds) {
    const prev = previous[b.agentId];
    if (prev && discKey(prev.input) === discKey(b)) {
      builds[b.agentId] = prev;
      continue;
    }
    let score = null, grade = null;
    try { const e = engine.evaluate(b); score = e.composite.score; grade = e.composite.rating.grade; } catch { /* keep going */ }
    changes.push({ agentId: b.agentId, name: engine.agents.find((a) => a.id === b.agentId)?.name, before: prev?.lastScore ?? null, beforeGrade: prev?.lastGrade ?? null, after: score, grade, isNew: !prev });
    builds[b.agentId] = { source: 'enka', input: b, updatedAt: now, lastScore: score, lastGrade: grade };
  }
  state.uid = uid;
  state.showcaseUid = uid;
  state.showcases[uid] = { player: { name: parsed.playerName, level: parsed.playerLevel }, fetchedAt: now, ttl: Number(json.ttl) || 0, builds };
  mergeMine(uid);
  save();
  return { showcase: showcaseView(), showcaseCount: parsed.showcaseCount, unknownAgentIds: parsed.unknownAgentIds, changes };
}

// ------------------------------------------------------------------ builds from the PC
// The Android side scans the PC's one-time code, downloads the encrypted builds over the Wi-Fi and
// decrypts them (PcTransfer.java); this side checks every field before keeping anything.
const SLOT_NAMES = ['Drive1', 'Drive2', 'Drive3', 'Drive4', 'Drive5', 'Drive6'];
const XFER_ERRORS = new Set(['badqr', 'unreachable', 'expired', 'corrupt', 'noscanner', 'unpaired', 'nopair']);
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const str = (v, max) => (typeof v === 'string' && v.length > 0 && v.length <= max ? v : null);
function cleanDisc(d, slot) {
  if (!d || typeof d !== 'object') return null;
  const main = d.mainStat && str(d.mainStat.type, 40) && num(d.mainStat.value, 0, 100000) != null ? { type: d.mainStat.type, value: d.mainStat.value } : null;
  if (!main) return null;
  const subs = (Array.isArray(d.subStats) ? d.subStats : []).slice(0, 4)
    .filter((x) => x && str(x.type, 40) && num(x.value, 0, 100000) != null)
    .map((x) => ({ type: x.type, value: x.value, ...(num(x.rolls, 1, 6) != null ? { rolls: x.rolls } : {}) }));
  return {
    ...(str(d.uid, 120) ? { uid: d.uid } : {}), slot, set: str(d.set, 80) || '',
    rarity: ['S', 'A', 'B'].includes(d.rarity) ? d.rarity : 'S', level: num(d.level, 0, 15) ?? 15, mainStat: main, subStats: subs,
    ...(typeof d.lock === 'boolean' ? { lock: d.lock } : {}),
  };
}
function cleanInput(x) {
  if (!x || typeof x !== 'object' || !/^\d{3,6}$/.test(String(x.agentId || ''))) return null;
  const discs = {};
  for (const slot of SLOT_NAMES) { const d = cleanDisc(x.discs?.[slot], slot); if (d) discs[slot] = d; }
  return {
    agentId: String(x.agentId), level: num(x.level, 1, 60) ?? 60, mindscapeLevel: num(x.mindscapeLevel, 0, 6) ?? 0,
    wEngineId: /^\d{3,7}$/.test(String(x.wEngineId || '')) ? String(x.wEngineId) : null, wEngineRefinement: num(x.wEngineRefinement, 1, 5) ?? 1,
    ...(str(x.preferredBuildType, 30) ? { preferredBuildType: x.preferredBuildType } : {}),
    discs,
  };
}
// Apoyo/Defensa profiles: these agents follow the HoYoLAB plan that came from the PC, when it is a support plan (see main.js supportGuideOf).
function applySupportGuides() {
  if (!engine?.setRoleGuide) return;
  for (const [id, g] of Object.entries(state.guides || {})) {
    try {
      const plan = { name: g.planName || null, mains: g.mains, subs: (g.subs || []).map((x) => x.type), targets: (g.targets || []).filter((x) => x.key).map((x) => ({ key: x.key, goal: x.goal })) };
      engine.setRoleGuide(id, plan); engine.setPlan?.(id, plan); // role agents follow it; the rest get the extra "Plan" profile
    } catch { /* keep the profiles from the game data */ }
  }
}
// Only what "Comparar guías" shows, every field checked.
function cleanGuides(raw, known) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
  for (const [id, g] of Object.entries(raw).slice(0, 300)) {
    if (!known.has(id) || !g || typeof g !== 'object') continue;
    const weapons = arr(g.weapons, 6).filter((w) => /^\d{3,7}$/.test(String(w?.id || '')) && str(w.name, 80)).map((w, i) => ({ id: String(w.id), name: w.name, rank: num(w.rank, 1, 9) ?? i + 1 }));
    const sets = arr(g.sets, 6).filter((x) => str(x?.set, 80) && str(x.name, 80)).map((x) => ({ set: x.set, name: x.name, need: num(x.need, 1, 6) ?? 4 }));
    const mains = arr(g.mains, 3).filter((m) => ['Drive4', 'Drive5', 'Drive6'].includes(m?.slot)).map((m) => ({ slot: m.slot, wanted: arr(m.wanted, 6).filter((x) => str(x, 40)) }));
    const subs = arr(g.subs, 10).filter((x) => str(x?.type, 40)).map((x) => ({ type: x.type, name: str(x.name, 60) || x.type }));
    const KEYS = ['hp', 'atk', 'def', 'impact', 'critRate', 'critDmg', 'anomalyMastery', 'anomalyProficiency', 'penRatio', 'pen', 'energyRegen'];
    const targets = arr(g.targets, 10).filter((x) => str(x?.name, 60) && num(x.goal, 0, 100000) != null).map((x) => ({ name: x.name, goal: x.goal, percent: x.percent === true, key: KEYS.includes(x.key) ? x.key : null }));
    const planName = str(g.planName, 80) || null;
    if (weapons.length || sets.length) out[id] = { planName, weapons, sets, mains, subs, targets };
  }
  return out;
}
let syncRequest = null;
function transferFromPc(scan) {
  if (syncRequest) return syncRequest;
  syncRequest = (async () => {
    await boot();
    const method = scan ? 'scanTransfer' : 'syncTransfer';
    if (!NATIVE?.[method]) throw new Error(t(scan ? 'xfer.e.noscanner' : 'xfer.e.nopair'));
    let payload;
    try { payload = await tracked(t('act.pcHost'), 'pc', () => nativeCall(method)); } catch (error) {
      const code = String(error.message || '').split(':')[0];
      if (code === 'cancelled') return null;
      throw new Error(t(`xfer.e.${!scan && code === 'unreachable' ? 'pcOff' : XFER_ERRORS.has(code) ? code : 'corrupt'}`));
    }
    let data = payload;
    if (typeof data === 'string') { try { data = JSON.parse(data); } catch { throw new Error(t('xfer.e.corrupt')); } }
    // New agents the PC knows: keep them and restart the engine before scoring, so their builds are not dropped.
    const fromPc = cleanProvisional(data?.provisional);
    const prov = fromPc && cleanProvisional({ agents: { ...(provFromPc?.agents || {}), ...fromPc.agents }, wengines: { ...(provFromPc?.wengines || {}), ...fromPc.wengines }, icons: { ...(provFromPc?.icons || {}), ...fromPc.icons } });
    if (prov && JSON.stringify(prov) !== JSON.stringify(provFromPc)) {
      provFromPc = prov;
      try { localStorage.setItem(PROV_KEY, JSON.stringify(prov)); } catch (e) { console.error('save provisional', e); }
      if (Object.keys(prov.agents).some((id) => !engine.agents.some((a) => String(a.id) === id)) || Object.keys(prov.wengines).some((id) => !engine.wEngines.some((w) => String(w.id) === id))) { ready = null; await boot(); }
      if (typeof window !== 'undefined') window.__assetOverrides = { ...(window.__assetOverrides || {}), ...thumbsOverride() }; // the new icons, right away
    }
    const res = acceptPcSnapshot(data);
    emit('notes:update', notesView()); emit('checkin:update', checkinView()); // Inicio shows the new battery and "Hoy"
    return res;
  })().finally(() => { syncRequest = null; });
  return syncRequest;
}

function acceptPcSnapshot(payload) {
  let data = payload;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { throw new Error(t('xfer.e.corrupt')); }
  }
  if (!data || data.app !== 'zzz-score' || data.v !== 1 || !Array.isArray(data.builds)) throw new Error(t('xfer.e.corrupt'));
  const known = new Set(engine.agents.map((agent) => String(agent.id)));
  // Guides first: Support agents are scored with them (Apoyo profile).
  if (Object.prototype.hasOwnProperty.call(data, 'guides')) { state.pcGuides = cleanGuides(data.guides, known); mergeGuides(); applySupportGuides(); }
  const now = new Date().toISOString();
  const previous = state.pcBuilds;
  const next = {};
  for (const item of data.builds.slice(0, 500)) {
    const input = cleanInput(item?.input);
    if (!input || !known.has(input.agentId) || next[input.agentId] || item.source === 'enka') continue;
    let result;
    try { result = engine.evaluate(pcInput(input)); } catch { continue; }
    const source = item.source === 'hoyolab' || item.source === 'uid' ? item.source : 'ocr';
    const at = typeof item.updatedAt === 'string' && !Number.isNaN(Date.parse(item.updatedAt)) ? item.updatedAt : now;
    next[input.agentId] = { source, input, updatedAt: at, lastScore: result.composite.score, lastGrade: result.composite.rating.grade };
  }
  if (data.builds.length && !Object.keys(next).length) throw new Error(t('xfer.e.none'));
  const added = Object.keys(next).filter((id) => !previous[id]);
  const updated = Object.keys(next).filter((id) => previous[id] && (
    previous[id].source !== next[id].source || JSON.stringify(previous[id].input) !== JSON.stringify(next[id].input)
  ));
  const removed = Object.keys(previous).filter((id) => !next[id]);
  const names = (ids) => ids.map((id) => engine.agents.find((agent) => String(agent.id) === id)?.name || id);
  const sg = data.signals && !state.hoyo?.connected ? G.sanitizeState(data.signals) : null; // the phone's own reads, when signed in
  let signals = 0;
  if (sg) {
    const pl = data.signals.player || {};
    const player = { nickname: str(pl.nickname, 40) || '', uid: /^\d{6,12}$/.test(String(pl.uid || '')) ? String(pl.uid) : '' };
    const oldRecords = player.uid && player.uid === state.signals?.player?.uid ? state.signals.records : [];
    const merged = G.mergeRecords(oldRecords, sg.records);
    signals = merged.added.length;
    state.signals = { snapshot: sg.snapshot, records: merged.records, savings: sg.savings, player };
  }
  if (Object.prototype.hasOwnProperty.call(data, 'challenges')) {
    const owner = /^\d{6,12}$/.test(String(data.challengeUid || '')) ? String(data.challengeUid) : '';
    const prior = owner && state.sync?.challengeUid === owner ? state.challenges : {};
    state.challenges = mergeChallengeSnapshots(prior, data.challenges);
    state.sync = { ...state.sync, challengeUid: owner };
  }
  if (Object.prototype.hasOwnProperty.call(data, 'hoyoConnected')) {
    const was = state.pcHoyo?.connected === true;
    state.pcHoyo = { connected: data.hoyoConnected === true, at: Date.now() };
    if (was !== state.pcHoyo.connected) setTimeout(() => emit('hoyo:auto', { status: hoyoStatusView(), changes: [] }), 0);
  }
  // Battery and "Hoy": the most recent read wins, the phone's own or the PC's.
  if (Object.prototype.hasOwnProperty.call(data, 'notes') && !(state.notes?.src === 'phone' && !(num(data.notes?.fetchedAt, 1, 1e14) > state.notes.fetchedAt))) {
    const n = data.notes, b = n?.battery;
    state.notes = b && num(b.current, 0, 1000) != null && num(b.max, 1, 1000) != null && num(b.restore, 0, 1e7) != null && num(n.fetchedAt, 1, 1e14) != null
      ? {
        battery: { current: b.current, max: b.max, restore: b.restore }, fetchedAt: n.fetchedAt,
        engagement: n.engagement && num(n.engagement.current, 0, 10000) != null && num(n.engagement.max, 1, 10000) != null ? { current: n.engagement.current, max: n.engagement.max } : null,
        scratch: typeof n.scratch === 'boolean' ? n.scratch : null,
        video: ['done', 'closed', 'open', 'unknown'].includes(n.video) ? n.video : null,
        ridu: n.ridu && num(n.ridu.current, 0, 100000) != null && num(n.ridu.max, 1, 100000) != null ? { current: n.ridu.current, max: n.ridu.max, resetAt: num(n.ridu.resetAt, 1, 1e14) } : null,
      } : null;
  }
  if (Object.prototype.hasOwnProperty.call(data, 'checkin') && !(state.checkin?.src === 'phone' && state.checkin.day >= String(data.checkin?.day || ''))) {
    const c = data.checkin;
    state.checkin = c && /^\d{4}-\d{2}-\d{2}$/.test(String(c.day)) ? { day: String(c.day), signed: c.signed === true } : null;
  }
  if (Object.prototype.hasOwnProperty.call(data, 'region') && !state.hoyo?.connected) state.region = ['prod_gf_us', 'prod_gf_eu', 'prod_gf_jp', 'prod_gf_sg'].includes(data.region) ? data.region : null;
  const host = Object.prototype.hasOwnProperty.call(data, 'pcPlayer') ? data.pcPlayer : data.signals?.player;
  const uid = /^\d{6,12}$/.test(String(host?.uid || '')) ? String(host.uid) : '';
  const name = str(host?.name || host?.nickname, 40) || '';
  state.pcPlayer = uid || name ? { uid, name } : null;
  state.pcBuilds = next;
  state.sync = { ...state.sync, at: now, added: names(added), updated: names(updated), removed: names(removed), signals };
  save();
  scheduleReminders();
  if (sg) emit('signals:update', signalsPayload());
  return { ...state.sync, count: added.length + updated.length + removed.length, pcBuilds: buildCards(state.pcBuilds), pcPlayer: state.pcPlayer };
}


// ------------------------------------------------------------------ HoYoLAB on the phone (for people without a PC)
// The Android side (Hoyo.java) keeps the session in a WebView of its own and runs a fixed list of reads inside the
// official page; this side only gets HoYoLAB's answers ({ retcode, message, data }), never the session. Read only:
// nothing here claims the check-in, redeems codes or changes a setting of the account.
const phoneBusy = { sync: null, notes: null, checkin: null, signals: null, challenges: {} };
const hoyoLang = () => (lang() === 'en' ? 'en-us' : 'es-es');
const HOYO_PURPOSE = { status: 'account', basicList: 'builds', details: 'builds', notes: 'notes', checkinInfo: 'checkin', checkinHome: 'checkin', gachaIndex: 'signals', gachaCurrent: 'signals', gachaHistory: 'signals', shiyu: 'challenges', assault: 'challenges' };
function hoyoError(e) {
  const m = String(e?.message || e);
  if (/hoyo:signedOut/.test(m)) { const err = new Error(t('hoyo.sessionClosed')); err.signedOut = true; return err; }
  if (/hoyo:(offline|timeout)/.test(m)) return new Error(t('hoyo.offline'));
  if (/hoyo:busy/.test(m)) return new Error(t('hoyo.loginOpen'));
  if (/hoyo:/.test(m)) return new Error(t('hoyo.badReply'));
  return e instanceof Error ? e : new Error(m);
}
async function hcall(op, args = {}) {
  if (!NATIVE?.hoyoCall) throw new Error(t('hoyo.badReply'));
  let r;
  try { r = await tracked('act.hoyolab.com', HOYO_PURPOSE[op] || 'hoyolab', () => nativeCall('hoyoCall', op, JSON.stringify({ ...args, lang: hoyoLang() }))); }
  catch (e) { throw hoyoError(e); }
  if (!r || typeof r !== 'object' || r.retcode !== 0) {
    const err = new Error(r?.retcode === -1 ? t('hoyo.offline') : str(r?.message, 200) || t('hoyo.badReply'));
    err.retcode = r?.retcode;
    throw err;
  }
  return r.data;
}
const who = () => ({ uid: state.hoyo.uid, region: state.hoyo.region });
const expired = (e) => e?.signedOut || e?.retcode === 10001 || e?.retcode === -100;
/** HoYoLAB says the session is over (expired, closed elsewhere): the phone forgets it, as on "Cerrar sesión". */
async function hoyoLost() {
  if (!state.hoyo?.connected) return;
  try { if (NATIVE?.hoyoLogout) await nativeCall('hoyoLogout'); } catch { /* already gone */ }
  state.hoyo = { connected: false, lastError: { t: new Date().toISOString(), msg: t('hoyo.sessionClosed') } };
  save();
  emit('hoyo:auto', { status: hoyoStatusView(), changes: [] });
}
const hoyoStatusView = () => {
  const h = state.hoyo || {};
  const pcHoyo = state.pcHoyo?.connected === true;
  return h.connected ? { connected: true, uid: h.uid, region: h.region, nickname: h.nickname || '', level: h.level || null, lastSync: h.lastSync || null, lastError: h.lastError || null, phone: true, pcHoyo }
    : { connected: false, lastError: h.lastError || null, phone: true, pcHoyo };
};
function statusFrom(d) {
  if (!d || !/^\d{6,12}$/.test(String(d.game_uid || ''))) return null;
  return { uid: String(d.game_uid), region: /^[a-z0-9_]{3,24}$/.test(String(d.region || '')) ? d.region : null, nickname: str(d.nickname, 40) || '', level: num(Number(d.level), 1, 100) };
}
function mergeGuides() { state.guides = { ...(state.pcGuides || {}), ...(state.hoyo?.connected ? state.phoneGuides || {} : {}) }; }
/** The official plan in the same short form the PC sends (only what the phone shows and scores with). */
function shortGuide(g) {
  return {
    planName: typeof g?.planName === 'string' ? g.planName.slice(0, 80) : null,
    weapons: (g?.weapons || []).map((w) => ({ id: w.id, name: w.name, rank: w.rank })),
    sets: (g?.sets || []).map((x) => ({ set: x.set, name: x.name, need: x.need })),
    mains: (g?.mains || []).map((m) => ({ slot: m.slot, wanted: m.wanted })),
    subs: (g?.subs || []).map((x) => ({ type: x.type, name: x.name })),
    targets: (g?.targets || []).map((x) => ({ name: x.name, goal: x.goal, percent: x.percent === true, key: HP.PANEL_ID[x.id] || null })),
  };
}

async function hoyoLogin() {
  await boot();
  if (!NATIVE?.hoyoLogin) return notHere();
  let r;
  try { r = await tracked('act.hoyolab.com', 'login', () => nativeCall('hoyoLogin', lang())); }
  catch (e) { if (/hoyo:closed/.test(String(e?.message))) return { connected: false }; throw hoyoError(e); }
  const st = r?.retcode === 0 ? statusFrom(r.data) : null;
  if (!st || !st.region) {
    if (r?.retcode === 0 && !st) { try { await nativeCall('hoyoLogout'); } catch { /* noop */ } return { connected: false, reason: t('hoyo.noZzz') }; }
    return { connected: false };
  }
  // Another account than the last one on this phone: its records stay apart.
  if (state.signals?.player?.uid && state.signals.player.uid !== st.uid) { state.signals = null; state.signalsMeta = {}; }
  state.hoyo = { connected: true, ...st, lastSync: null, lastError: null };
  state.region = st.region;
  save();
  setTimeout(() => { phoneNotes(); phoneCheckin(); }, 400);
  setTimeout(() => phoneSignals(), 4000);
  return hoyoStatusView();
}

async function hoyoLogout() {
  try { if (NATIVE?.hoyoLogout) await nativeCall('hoyoLogout'); } catch (e) { throw hoyoError(e); }
  state.hoyo = { connected: false };
  // What the phone read itself is put away; builds stay (they are yours, as on the PC).
  if (state.notes?.src === 'phone') state.notes = null;
  if (state.checkin?.src === 'phone') state.checkin = null;
  state.phoneGuides = {};
  mergeGuides(); applySupportGuides();
  save();
  scheduleReminders();
  emit('notes:update', notesView()); emit('checkin:update', checkinView()); emit('signals:update', signalsPayload());
  return true;
}

/** Builds and plans of every agent you have (same reads as the PC's "Sincronizar"). */
function hoyoSync() {
  if (phoneBusy.sync) return phoneBusy.sync;
  phoneBusy.sync = (async () => {
    await boot();
    if (!state.hoyo?.connected) throw new Error(t('hoyo.sessionClosed'));
    const now = new Date().toISOString();
    let owned = [], details = [];
    try {
      const d0 = await hcall('status');
      const st = statusFrom(d0);
      if (!st) throw new Error(t('hoyo.noZzz'));
      Object.assign(state.hoyo, st);
      const basic = await hcall('basicList', who());
      owned = (basic?.list || []).filter((x) => x?.unlocked && Number.isInteger(x.avatar?.id)).map((x) => x.avatar.id).slice(0, 200);
      for (let i = 0; i < owned.length; i += 10) {
        emit('hoyo:progress', { done: i, total: owned.length });
        const d = await hcall('details', { ...who(), ids: owned.slice(i, i + 10) });
        details.push(...(d?.list || []));
        await new Promise((r) => setTimeout(r, 350));
      }
      emit('hoyo:progress', { done: owned.length, total: owned.length });
    } catch (e) {
      if (expired(e)) await hoyoLost();
      else { state.hoyo.lastError = { t: now, msg: t('hoyo.replied', e.message) }; save(); }
      throw new Error(expired(e) ? t('hoyo.sessionClosed') : t('hoyo.replied', e.message));
    }
    const known = new Set(engine.agents.map((a) => String(a.id)));
    const changes = [], unknown = [], guides = {};
    let synced = 0;
    for (const det of details) {
      let parsed;
      try { parsed = HP.parseDetail(det, { locale, lang: lang() }); } catch { continue; }
      const input = cleanInput(parsed.input);
      if (!input || !known.has(input.agentId)) { unknown.push(parsed.meta?.name || parsed.input?.agentId); continue; }
      synced++;
      if (parsed.guide) guides[input.agentId] = shortGuide(parsed.guide);
      const prev = state.builds[input.agentId];
      if (prev?.input?.preferredBuildType) input.preferredBuildType = prev.input.preferredBuildType;
      if (input.wEngineId && !engine.wEngines.some((w) => String(w.id) === input.wEngineId)) input.wEngineId = null;
      if (prev && !Object.keys(input.discs).length && Object.keys(prev.input?.discs || {}).length) continue; // never wipe a build with an empty one
      if (prev && prev.source === 'hoyolab' && discKey(prev.input) === discKey(input)) continue;
      let score = null, grade = null;
      try { const r = engine.evaluate(input); score = r.composite.score; grade = r.composite.rating.grade; } catch { /* kept without a score */ }
      changes.push({ agentId: input.agentId, name: engine.agents.find((a) => String(a.id) === input.agentId)?.name, before: prev?.lastScore ?? null, after: score, grade, isNew: !prev });
      state.builds[input.agentId] = { source: 'hoyolab', phone: true, input, updatedAt: now, lastScore: score, lastGrade: grade };
      recordHistory(input.agentId, score, grade, 'hoyolab', now);
    }
    state.phoneGuides = cleanGuides(guides, known);
    mergeGuides(); applySupportGuides();
    Object.assign(state.hoyo, { connected: true, lastSync: now, lastError: null });
    save();
    return { status: hoyoStatusView(), owned: owned.length, synced, unknown, changes, icons: null };
  })().finally(() => { phoneBusy.sync = null; });
  return phoneBusy.sync;
}

/** Battery and "Hoy". Never throws: the error is kept and shown. */
function phoneNotes() {
  if (!state.hoyo?.connected) return Promise.resolve(notesView());
  if (phoneBusy.notes) return phoneBusy.notes;
  phoneBusy.notes = (async () => {
    try {
      const n = N.parseNotes(await hcall('notes', who()));
      if (n.battery) {
        state.notes = {
          src: 'phone', fetchedAt: n.fetchedAt,
          battery: { current: n.battery.current, max: n.battery.max, restore: n.battery.restore },
          engagement: n.engagement || null, scratch: n.scratch ?? null, video: n.video || null,
          ridu: n.weekly?.ridu ? { current: n.weekly.ridu.current, max: n.weekly.ridu.max, resetAt: n.weekly.ridu.resetAt || null } : null,
        };
        state.region = state.hoyo.region;
      }
      state.hoyo.notesError = null;
    } catch (e) {
      if (expired(e)) await hoyoLost();
      else state.hoyo.notesError = e.retcode === 10102 ? t('notes.disabledApk') : t('hoyo.replied', e.message);
    } finally {
      save();
      scheduleReminders();
      phoneBusy.notes = null;
      emit('notes:update', notesView());
    }
    return notesView();
  })();
  return phoneBusy.notes;
}

/** Whether today's check-in reward was claimed (claiming is left to HoYoLAB). */
function phoneCheckin() {
  if (!state.hoyo?.connected) return Promise.resolve(checkinView());
  if (phoneBusy.checkin) return phoneBusy.checkin;
  phoneBusy.checkin = (async () => {
    try {
      const info = await hcall('checkinInfo');
      state.checkin = { src: 'phone', day: checkinDay(), signed: !!info?.is_sign };
    } catch (e) { if (expired(e)) await hoyoLost(); }
    finally { save(); phoneBusy.checkin = null; emit('checkin:update', checkinView()); }
    return checkinView();
  })();
  return phoneBusy.checkin;
}

/** Signal Search records (the PC's fetchSignals, without its notifications). */
function phoneSignals() {
  if (!state.hoyo?.connected) return Promise.resolve(signalsPayload());
  if (phoneBusy.signals) return phoneBusy.signals;
  phoneBusy.signals = (async () => {
    emit('signals:update', signalsPayload());
    const meta = state.signalsMeta = { histDone: {}, ...(state.signalsMeta || {}) };
    try {
      const st = who();
      if (meta.uid && meta.uid !== st.uid) { state.signals = null; meta.histDone = {}; }
      const gap = () => new Promise((r) => setTimeout(r, 250));
      const index = await hcall('gachaIndex', st);
      const cur = {};
      for (const c of G.CHANNELS) { cur[c.num] = await hcall('gachaCurrent', { ...st, type: c.num }); await gap(); }
      const pre = G.normalize({ index, cur: {}, hist: {} });
      const done = { ...meta.histDone };
      for (const [key, ch] of Object.entries(pre.snapshot.channels)) { const past = (ch.vers || []).find((v) => v !== pre.snapshot.curVer); if (past) delete done[`${key}:${past}`]; }
      const missing = G.missingHistory(pre.snapshot, done);
      const hist = {};
      for (const [n, vers] of Object.entries(missing)) {
        hist[n] = [];
        for (let i = 0; i < vers.length; i += 8) { hist[n].push(await hcall('gachaHistory', { ...st, type: Number(n), vers: vers.slice(i, i + 8).join(',') })); await gap(); }
      }
      const { snapshot, records } = G.normalize({ index, cur, hist });
      const first = !state.signals?.snapshot;
      const merged = G.mergeRecords(state.signals?.records || [], records);
      state.signals = { snapshot, records: merged.records, savings: G.addSavingsPoint(state.signals?.savings || [], snapshot), player: { nickname: state.hoyo.nickname || '', uid: st.uid } };
      for (const [n, vers] of Object.entries(missing)) for (const v of vers) meta.histDone[`${G.BY_NUM[n].key}:${v}`] = true;
      Object.assign(meta, { uid: st.uid, fetchedAt: Date.now(), lastError: null });
      // 1.12: the new S-Rank animation on the phone too (not on the very first read, like the PC).
      if (!first && merged.added.length && state.settings.signals?.animateNew !== false) {
        const view = G.analyze(state.signals);
        const marks = Object.fromEntries((view?.channels || []).map((c) => [c.key, c.marks]));
        const list = merged.added.slice(-5).map((r) => ({ ch: r.ch, id: r.id, kind: r.kind, name: r.name, rarity: r.rarity, pity: r.pity, sort: r.sort, time: r.time, mark: marks[r.ch]?.[r.sort] || null }));
        setTimeout(() => emit('signals:new', list), 0);
      }
    } catch (e) {
      if (expired(e)) await hoyoLost();
      else meta.lastError = { t: Date.now(), msg: t('hoyo.replied', e.message) };
    } finally {
      save();
      phoneBusy.signals = null;
      emit('signals:update', signalsPayload());
    }
    return signalsPayload();
  })();
  return phoneBusy.signals;
}

/** Shiyu Defense / Deadly Assault of this (or the previous) period, kept 30 minutes. */
async function phoneChallenges({ previous = false, force = false } = {}) {
  const k = previous ? 'prev' : 'cur';
  const cached = state.challenges[k];
  if (!state.hoyo?.connected) return cached || null;
  const uid = state.hoyo.uid;
  if (!force && cached?.uid === uid && Date.now() - cached.at < 30 * 60_000) return cached;
  if (phoneBusy.challenges[k]) return phoneBusy.challenges[k];
  phoneBusy.challenges[k] = (async () => {
    const why = (e) => (e.retcode === 10102 ? t('ch.private') : expired(e) ? t('hoyo.expired') : t('hoyo.replied', e.message));
    const errors = {};
    const [sh, as] = await Promise.all([
      hcall('shiyu', { ...who(), previous }).then(CH.parseShiyu).catch((e) => { errors.shiyu = why(e); return null; }),
      hcall('assault', { ...who(), previous }).then(CH.parseAssault).catch((e) => { errors.assault = why(e); return null; }),
    ]);
    const out = { uid, at: Date.now(), shiyu: sh, assault: as, errors };
    if (state.hoyo?.connected && state.hoyo.uid === uid) { state.challenges[k] = out; state.sync = { ...state.sync, challengeUid: uid }; save(); scheduleReminders(); }
    return out;
  })().finally(() => { phoneBusy.challenges[k] = null; });
  return phoneBusy.challenges[k];
}

/** When the app opens (or comes back): battery every 10 minutes, builds and Señales every 6 hours. */
let lastPhoneAuto = 0;
async function phoneAuto() {
  if (!state.hoyo?.connected || !NATIVE?.hoyoState || Date.now() - lastPhoneAuto < 10 * 60e3) return;
  lastPhoneAuto = Date.now();
  let st;
  try { st = await nativeCall('hoyoState'); } catch { return; }
  if (!st?.connected) { await hoyoLost(); return; } // closed by itself (30 days without opening the app)
  await phoneNotes();
  phoneCheckin();
  const last = Date.parse(state.hoyo?.lastSync || '') || 0;
  if (Date.now() - last > 6 * 3600e3) {
    try { const r = await hoyoSync(); emit('hoyo:auto', r); } catch { /* shown in Ajustes */ }
    phoneSignals();
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) phoneAuto(); });


// ------------------------------------------------------------------ new agents without a PC
// Once a week (or from Ajustes), the phone reads the same public name and stat files the PC reads and makes the
// provisional entries for agents and W-Engines its game data does not have yet, with their icons. The PC's are
// kept too; the next app update brings the full data.
const GAME_RAW = (f) => `https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/zzz/${f}.json`;
let gameBusy = null;
const gameView = () => ({ ...(state.gameCheck || {}), busy: !!gameBusy, provisional: Object.values(provFromPc?.agents || {}).map((a) => a.name) });
function phoneGameData({ manual = false } = {}) {
  if (gameBusy) return gameBusy;
  if (!manual && (state.settings.updates?.check === false || Date.now() - (state.gameCheck?.at || 0) < 7 * 86400e3)) return Promise.resolve(gameView());
  gameBusy = (async () => {
    await boot();
    const prior = state.gameCheck || {};
    try {
      if (!NATIVE?.gameGet) throw new Error(t('gd.offline'));
      const get = async (f) => {
        const r = await tracked('raw.githubusercontent.com', 'gameData', () => nativeCall('gameGet', GAME_RAW(f)));
        if (!r || r.status !== 200 || typeof r.body !== 'string') throw new Error(t('gd.offline'));
        const j = JSON.parse(r.body);
        if (!j || typeof j !== 'object') throw new Error(t('gd.offline'));
        return j;
      };
      const [avatars, weapons] = await Promise.all([get('avatars'), get('weapons')]);
      const [realA, realW] = await Promise.all([loadJSON('assets/data/agents.json'), loadJSON('assets/data/wengines.json')]);
      const ids = (x, k) => new Set((Array.isArray(x) ? x : Object.values(x || {})).map((v) => String(v[k] ?? v.id)));
      // What the app already knows (its data, what came with it as provisional, what the PC or an earlier look found).
      const haveA = new Set([...ids(realA, 'id'), ...engine.agents.map((a) => String(a.id))]);
      const haveW = new Set([...ids(realW, 'Id'), ...engine.wEngines.map((w) => String(w.id))]);
      const newA = Object.keys(avatars).filter((id) => /^\d{4,5}$/.test(id) && !haveA.has(id)).slice(0, 20);
      const newW = Object.keys(weapons).filter((id) => /^\d{5}$/.test(id) && !haveW.has(id)).slice(0, 20);
      let added = [];
      if (newA.length || newW.length) {
        const locs = await get('locs');
        const en = locs.en || {}, es = locs.es || {};
        const nm = (k) => ({ en: typeof en[k] === 'string' ? en[k] : null, es: typeof es[k] === 'string' ? es[k] : null });
        const locale = {
          agents: Object.fromEntries(newA.map((id) => [id, nm(avatars[id]?.Name)])),
          wengines: Object.fromEntries(newW.map((id) => [id, nm(weapons[id]?.ItemName || weapons[id]?.Name)])),
        };
        const pick = (o, list) => Object.fromEntries(list.map((id) => [id, o[id]]));
        const p = PROV.buildProvisional({ avatars: pick(avatars, newA), weapons: pick(weapons, newW), locale, agents: realA, wengines: realW });
        const icons = { ...(provFromPc?.icons || {}) };
        const got = {};
        // The phone ships small portraits only: agents get their thumbnail, W-Engines their icon.
        for (const it of p.icons.filter((x) => !/\/images\/agents\/[^/]+$/.test(x.rel)).slice(0, 40)) {
          if (icons[it.rel]) continue;
          if (!(it.url in got)) {
            const r = await tracked('enka.network', 'gameImages', () => nativeCall('gameIcon', it.url)).catch(() => null);
            got[it.url] = r?.status === 200 && typeof r.b64 === 'string' && /^image\/(png|webp)$/.test(r.mime) ? `data:${r.mime};base64,${r.b64}` : null;
          }
          if (got[it.url]) icons[it.rel] = got[it.url];
        }
        const merged = cleanProvisional({ agents: { ...(provFromPc?.agents || {}), ...p.agents }, wengines: { ...(provFromPc?.wengines || {}), ...p.wengines }, icons });
        added = Object.keys(p.agents).filter((id) => !provFromPc?.agents?.[id]).map((id) => p.agents[id].name);
        if (merged && JSON.stringify(merged) !== JSON.stringify(provFromPc)) {
          const fresh = Object.keys(merged.agents).some((id) => !engine.agents.some((a) => String(a.id) === id)) || Object.keys(merged.wengines).some((id) => !engine.wEngines.some((w) => String(w.id) === id));
          provFromPc = merged;
          try { localStorage.setItem(PROV_KEY, JSON.stringify(merged)); } catch (e) { console.error('save provisional', e); }
          if (fresh) { ready = null; await boot(); }
          window.__assetOverrides = { ...(window.__assetOverrides || {}), ...thumbsOverride() };
        }
      }
      state.gameCheck = { at: Date.now(), added, error: null };
    } catch (e) {
      state.gameCheck = { ...prior, at: manual ? prior.at || 0 : Date.now(), error: String(e?.message || e).slice(0, 160) };
    } finally {
      save();
      gameBusy = null;
    }
    const v = gameView();
    if (v.added?.length) emit('data:updated', { newAgents: v.added });
    return v;
  })();
  return gameBusy;
}

// ------------------------------------------------------------------ reminders (real notifications)
// Worked out here from what the PC sent, handed to Android (Reminders.java), which shows them at their time even with
// the app closed. Each sync or settings change replaces the whole list.
const SERVER_UTC = { prod_gf_us: -5, prod_gf_eu: 1, prod_gf_jp: 8, prod_gf_sg: 8 };
const chResult = (c) => (c?.kind === 'shiyu' ? (c.summary?.score ?? c.summary?.maxFloor ?? null) : c?.summary?.score ?? null);
function reminderList(now = Date.now(), { preview = false } = {}) {
  const r = state.settings.remind || {};
  const out = [];
  if (r.battery && state.notes?.battery) {
    const at = N.batteryReachesAt(state.notes, Number(r.batteryAt) || 220);
    if (at > now) out.push({ at, title: t('rem.battTitle', Number(r.batteryAt) || 220, state.notes.battery.max), body: t('rem.battBody') });
  }
  if (r.challenges && state.challenges?.cur) {
    const off = SERVER_UTC[state.region] ?? -5;
    const [hh, mm] = String(r.time || '21:00').split(':').map(Number);
    for (const k of ['shiyu', 'assault']) {
      const c = state.challenges.cur[k]; if (!c?.end) continue;
      const end = c.end - off * 3600e3;
      const p = state.challenges.prev?.[k];
      const notDone = !c.hasData;
      const below = c.hasData && p?.hasData && chResult(c) != null && chResult(p) != null && chResult(c) < chResult(p);
      if (!notDone && !below) continue;
      const day = new Date(end - (Number(r.days) || 2) * 86400e3); day.setHours(hh || 0, mm || 0, 0, 0);
      let at = Math.min(day.getTime(), end - 3 * 3600e3);
      if (end <= now + 30 * 60e3) continue;
      // Already inside the reminder window (the data arrived late): remind in a minute, once per period.
      const key = `${k}:${end}`;
      if (at <= now) {
        // Kept while still pending (a new list a moment later must not drop it); never shown twice.
        const was = state.reminded?.[key];
        if (!was) { at = now + 60e3; if (!preview) { state.reminded = { ...(state.reminded || {}), [key]: now }; save(); } }
        else if (was + 60e3 > now) at = was + 60e3;
        else continue;
      }
      const when = new Date(end).toLocaleString(lang() === 'en' ? 'en-US' : 'es-CR', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
      out.push({ at, title: t('chal.title'), body: notDone ? t('chal.notDone', t(`chal.${k}`), when) : t('chal.below', t(`chal.${k}`), chResult(c), chResult(p), when) });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
function scheduleReminders() {
  if (!NATIVE?.scheduleReminders) return Promise.resolve(false);
  return nativeCall('scheduleReminders', JSON.stringify(reminderList())).catch(() => false);
}
// Bring what is new from the paired PC, quietly: when the app opens, and when it comes back after 10 minutes.
let lastAuto = 0;
async function autoSync() {
  if (state.settings.autoSync === false || !NATIVE?.syncTransfer || syncRequest || Date.now() - lastAuto < 10 * 60e3) return;
  lastAuto = Date.now();
  try {
    const paired = NATIVE.pcPairing ? (await nativeCall('pcPairing'))?.paired : false;
    if (!paired) return;
    const r = await transferFromPc(false);
    state.sync = { ...state.sync, autoError: null }; save();
    if (r) emit('xfer:auto', r);
  } catch (e) {
    state.sync = { ...state.sync, autoError: String(e.message || e).slice(0, 120), autoErrorAt: Date.now() }; save();
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoSync(); });

function signalsPayload() {
  const sg = state.signals;
  return {
    connected: !!state.hoyo?.connected, busy: !!phoneBusy.signals, lastError: state.signalsMeta?.lastError || null, fetchedAt: state.signalsMeta?.fetchedAt || sg?.snapshot?.at || null, player: sg?.player || null,
    settings: state.settings.signals, view: sg ? G.analyze(sg, { includeMono: !!state.settings.signals?.includeMono }) : null,
  };
}
const safeName = (n) => String(n || 'Proxy-Desk').replace(/[^\w.-]+/g, '_').slice(0, 60);
async function signalsExport(format) {
  if (!state.signals?.records?.length) throw new Error(t('sg.x.empty'));
  if (!NATIVE?.shareText) return notHere();
  await boot();
  const rows = G.exportRows(state.signals);
  const nameOf = (r) => (r.kind === 'agent' ? engine.agents.find((a) => String(a.id) === String(r.id))?.name : r.kind === 'wengine' ? engine.wEngines.find((w) => String(w.id) === String(r.id))?.name : null) || r.name || r.id;
  const day = new Date().toISOString().slice(0, 10);
  const isCsv = format !== 'json';
  const text = isCsv
    ? '\ufeff' + G.toCSV(rows.map((r) => ({ ...r, channel: t(`sg.ch.${r.channel}`), name: nameOf(r), featured: r.featured == null ? '' : r.featured ? t('sg.x.yes') : t('sg.x.no') })),
      { channel: t('sg.x.channel'), version: t('sg.x.version'), date: t('sg.x.date'), name: t('sg.x.name'), kind: t('sg.x.kind'), pity: t('sg.x.pity'), featured: t('sg.x.featured'), pullNumber: t('sg.x.pull'), id: 'ID' })
    : JSON.stringify({ app: 'zzz-score', kind: 'signal-search', exportedAt: new Date().toISOString(), totals: state.signals.snapshot?.totals || null, records: rows }, null, 1);
  await nativeCall('shareText', `ZZZ-senales-${day}.${isCsv ? 'csv' : 'json'}`, isCsv ? 'text/csv' : 'application/json', text);
  return null;
}
// "Tu año" video (1.23). Each picture is shown on screen for a moment and Android takes its photo at the phone's
// own resolution; the page makes the MP4 and Android writes it and opens the share menu.
let yvStage = null;
async function yrSnap(p) {
  if (!NATIVE?.captureFrame) return notHere();
  if (!yvStage) {
    yvStage = document.createElement('div'); yvStage.id = 'yvStage';
    yvStage.setAttribute('aria-hidden', 'true');
    document.body.appendChild(yvStage);
  }
  const w = Math.min(window.innerWidth, Math.floor(window.innerHeight * 0.8 * 0.8));
  yvStage.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${w * 1.25}px;z-index:99999;overflow:hidden;background:#000;pointer-events:none`;
  yvStage.innerHTML = `<div style="zoom:${w / 540};width:540px;height:675px">${String(p?.html || '')}</div>`;
  await Promise.all([...yvStage.querySelectorAll('img')].map((im) => (im.complete ? null : new Promise((res) => { im.onload = res; im.onerror = () => { if (im.dataset.fallback && im.src !== im.dataset.fallback) { im.onerror = res; im.src = im.dataset.fallback; } else res(); }; }))));
  await document.fonts.ready;
  await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  const r = yvStage.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  return nativeCall('captureFrame', Math.round(r.left * d), Math.round(r.top * d), Math.round(r.width * d), Math.round(r.height * d));
}
async function yrSnapDone() { yvStage?.remove(); yvStage = null; return true; }
async function yrSaveVideo(bytes, name) {
  if (!NATIVE?.videoBegin) return notHere();
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(0);
  if (b.length < 64) throw new Error(t('share.badVideo'));
  await nativeCall('videoBegin', safeName(name));
  const STEP = 768 * 1024;
  for (let i = 0; i < b.length; i += STEP) {
    let s = ''; const part = b.subarray(i, i + STEP);
    for (let k = 0; k < part.length; k += 0x8000) s += String.fromCharCode.apply(null, part.subarray(k, k + 0x8000));
    await nativeCall('videoChunk', btoa(s));
  }
  // Straight into the gallery (Movies/Proxy Desk); share it from there. Old Android without that: the share menu.
  if (NATIVE.videoSave) return nativeCall('videoSave');
  await nativeCall('videoShare');
  return null;
}
const audioErr = (e) => { const m = String(e?.message || e); if (m.includes('audio:bad')) return new Error(t('share.audioBad')); if (m.includes('audio:big')) return new Error(t('share.audioTooBig')); return e; };
async function yrAudioInfo() { if (!NATIVE?.audioInfo) return null; return nativeCall('audioInfo'); }
async function yrAudioPick() { if (!NATIVE?.audioPick) return notHere(); try { return await nativeCall('audioPick'); } catch (e) { throw audioErr(e); } }
async function yrAudioClear() { if (!NATIVE?.audioClear) return true; return nativeCall('audioClear'); }
async function yrAudioGet() {
  if (!NATIVE?.audioRead) return null;
  const chunks = []; let off = 0, total = 1;
  while (off < total) {
    const r = await nativeCall('audioRead', off);
    const bin = atob(r.b64 || ''); const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    chunks.push(u); off += u.length; total = Number(r.total) || 0;
    if (!u.length) break;
  }
  const out = new Uint8Array(off); let p = 0; for (const c of chunks) { out.set(c, p); p += c.length; }
  return out.buffer;
}
// Share images: Android draws the visible part of the page (no picture data goes through the page).
async function shareCapture(rect) {
  if (!NATIVE?.captureRect) return notHere();
  const d = window.devicePixelRatio || 1;
  await nativeCall('captureRect', Math.round(rect.x * d), Math.round(rect.y * d), Math.round(rect.width * d), Math.round(rect.height * d));
  return 'native:capture';
}
async function shareCaptured(_data, name) {
  if (!NATIVE?.shareCaptured) return notHere();
  await nativeCall('shareCaptured', safeName(name));
  return null;
}
async function exportBuildImage(action, name, rect) {
  if (!NATIVE?.exportBuildImage) return notHere();
  const d = window.devicePixelRatio || 1;
  const x = Math.round(rect.x * d), y = Math.round(rect.y * d);
  const width = Math.round((rect.x + rect.width) * d) - x;
  const height = Math.round((rect.y + rect.height) * d) - y;
  return nativeCall('exportBuildImage', safeName(name), action, x, y, width, height);
}
function shareArtCall(method, agentId) {
  return NATIVE?.[method] ? nativeCall(method, String(agentId)) : notHere();
}

// ------------------------------------------------------------------ screenshots and photos
// The Android side sends one message per picture: its size, the words ML Kit found (in the
// picture's pixels) and a reduced JPEG for the thumbnail.
let busy = Promise.resolve();
function loadImage(src) {
  return new Promise((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = () => reject(new Error('image')); im.src = src; });
}
async function thumbOf(page, region) {
  if (!page.thumb) return null;
  try {
    // One picture can give several discs (HoYoLAB): decode it once.
    const im = page._im || (page._im = await loadImage(page.thumb));
    const k = im.naturalWidth / page.width;
    let sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight;
    if (region) {
      const pad = page.width * 0.012;
      sx = Math.max(0, (region.x0 - pad) * k); sy = Math.max(0, (region.y0 - pad) * k);
      sw = Math.min(im.naturalWidth - sx, (region.x1 - region.x0 + pad * 2) * k); sh = Math.min(im.naturalHeight - sy, (region.y1 - region.y0 + pad * 2) * k);
    }
    const outW = Math.min(420, Math.round(sw));
    const c = document.createElement('canvas');
    c.width = outW; c.height = Math.max(1, Math.round(sh * (outW / sw)));
    c.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } catch { return null; }
}
function handlePage(page, origin) {
  busy = busy.then(async () => {
    emit('capture:busy', { origin });
    await boot();
    let r;
    try {
      if (page.error) throw new Error(page.error);
      const words = (page.words || []).map((w) => ({ text: String(w[0]), bbox: { x0: w[1], y0: w[2], x1: w[3], y1: w[4] }, conf: w[5] == null ? 90 : w[5] }));
      const pg = { width: page.width, height: page.height, words };
      const ctx = { matchSet, matchAgent, matchWEngine, lang: lang() };
      // HoYoLAB "Agent Details": the agent and up to six discs in one picture.
      const hy = readHoyolab(pg, ctx);
      if (hy) {
        const ms = (hy.ms || 0) + (page.ms || 0);
        if (hy.agentId) emit('capture:result', { ok: true, kind: 'agent', agentId: hy.agentId, wEngineId: hy.wEngineId, origin, ms });
        const n = hy.discs.length;
        for (let i = 0; i < n; i++) {
          const d = hy.discs[i];
          if (d.ok) d.thumb = await thumbOf(page, d.region);
          d.ms = ms; d.origin = origin; d.group = { i, n, hoyolab: true };
          emit('capture:result', d);
        }
        if (!n && !hy.agentId) emit('capture:result', { ok: false, error: t('ocr.noStats'), origin });
        return;
      }
      r = readDisc(pg, ctx);
      r.thumb = await thumbOf(page, r.ok ? r.region : null);
      if (page.ms) r.ms = (r.ms || 0) + page.ms;
    } catch (e) {
      r = { ok: false, error: t('ocr.failed', e.message || e) };
    }
    r.origin = origin;
    emit('capture:result', r);
  });
  return busy;
}
// Called by the Android side.
window.__native = {
  done(id, json) { let v = null; try { v = json ? JSON.parse(json) : null; } catch { v = json; } settle(id, v); },
  fail(id, msg) { settle(id, null, msg || 'error'); },
  // A picture or file the page loaded from the internet (MainActivity.shouldInterceptRequest): site only.
  net(host) { if (typeof host === 'string' && host.length < 120) actRecord(host, purposeOf(host), true); },
  page(json, origin) {
    let p; try { p = JSON.parse(json); } catch { return; }
    handlePage(p, origin || '');
  },
  // Pictures shared to the app from the gallery or a screenshot notification.
  shared(count) { if (count > 0) emit('nav', 'capture'); },
};
function pickImages() {
  if (!NATIVE) return Promise.reject(new Error(t('ocr.failed', 'Android')));
  return nativeCall('pickImages').then((n) => n);
}

// ------------------------------------------------------------------ window.zzz
const notHere = () => Promise.reject(new Error(lang() === 'en' ? 'Not available in the Android app.' : 'No está disponible en la app de Android.'));
const thumbsOverride = () => {
  // The phone app ships the small portraits only.
  const o = {};
  for (const a of engine.agents) if (a.icon) o[a.icon] = DATA + encodeURI(a.icon.replace('/images/agents/', '/images/agents/thumbs/'));
  // Icons of new agents/W-Engines that came from the PC (the app does not have them yet).
  const icons = provFromPc?.icons || {};
  for (const a of engine.agents) {
    const thumb = a.icon?.replace('/images/agents/', '/images/agents/thumbs/');
    if (a.icon && (icons[thumb] || icons[a.icon])) o[a.icon] = icons[thumb] || icons[a.icon];
  }
  for (const [rel, url] of Object.entries(icons)) if (!o[rel]) o[rel] = url;
  return o;
};

// ------------------------------------------------------------------ new version notice
// Asks GitHub's public Releases (through Android, a fixed address) for the newest android-v release: on start
// and every 6 hours while the app is open or comes back. Only shows a notice in the app; nothing is downloaded.
let updateBusy = null;
const updateState = () => UPD.status({ current: info?.version || null, latest: state.updates.latest, skip: state.settings.updates?.skip, enabled: state.settings.updates?.check !== false, checkedAt: state.updates.checkedAt || null, error: state.updates.error || null });
function updateCheck({ manual = false } = {}) {
  if (!manual && state.settings.updates?.check === false) return Promise.resolve(updateState());
  if (updateBusy) return updateBusy;
  updateBusy = (async () => {
    try {
      await boot();
      if (!NATIVE?.latestRelease) throw new Error('unavailable');
      const r = await tracked('api.github.com', 'updates', () => nativeCall('latestRelease'));
      if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
      state.updates = { ...state.updates, checkedAt: Date.now(), latest: UPD.pickLatest(JSON.parse(r.body), 'android'), error: null };
    } catch (e) {
      state.updates = { ...state.updates, checkedAt: Date.now(), error: 'network' };
    }
    save();
    const st = updateState();
    emit('update:status', st);
    return st;
  })().finally(() => { updateBusy = null; });
  return updateBusy;
}
function scheduleUpdates() {
  setTimeout(() => updateCheck(), 6000);
  const maybe = () => { if (UPD.due(state.updates.checkedAt)) updateCheck(); };
  setInterval(maybe, 30 * 60_000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') maybe(); });
}

window.zzz = {
  init: async () => {
    await boot();
    return {
      agents: engine.agents, wEngines: engine.wEngines, discSetNames: engine.discSetNames, discSetIcons: engine.discSetIcons, constants: engine.constants,
      locale,
      store: {
        uid: state.uid, autoRefresh: { enabled: false, minutes: 10 },
        capture: { clipboard: false, folder: false, folderPath: '' }, capturesDraft: state.capturesDraft, hoyolab: hoyoStatusView(),
        icons: {}, hotkeyActive: null, settings: state.settings, shareArt: state.shareArt,
      },
      notes: notesView(), checkin: checkinView(), signals: signalsPayload(), platform: 'android',
      builds: allBuilds(), pcBuilds: buildCards(state.pcBuilds), pcPlayer: state.pcPlayer, sync: state.sync, showcase: showcaseView(), bangboo, assetOverrides: thumbsOverride(),
      dataStatus: { dataDate: info.dataDate || null }, version: info.version || null, web: true,
      update: updateState(),
    };
  },
  fetchEnka,
  clearShowcase: async () => {
    await boot();
    enkaRequest++;
    if (state.showcaseUid) delete state.showcases[state.showcaseUid];
    state.uid = '';
    state.showcaseUid = '';
    save();
  },
  showcaseMine: async (uid, on) => {
    await boot();
    uid = String(uid || '').trim();
    if (!/^\d{6,12}$/.test(uid)) throw new Error(enkaError(400));
    let moved = 0, removed = 0;
    if (on) { state.myUid = uid; moved = mergeMine(uid); }
    else if (state.myUid === uid) {
      state.myUid = '';
      for (const [id, b] of Object.entries(state.builds)) if (b.source === 'uid' && b.uid === uid) { delete state.builds[id]; removed++; }
    }
    save();
    return { showcase: showcaseView(), moved, removed };
  },
  transferScan: () => transferFromPc(true),
  transferSync: () => transferFromPc(false),
  transferPairing: () => NATIVE?.pcPairing ? nativeCall('pcPairing') : Promise.resolve({ paired: false }),
  transferForget: () => NATIVE?.forgetPc ? nativeCall('forgetPc') : Promise.resolve({ paired: false }),
  showcaseBuild: async (uid, agentId) => {
    await boot();
    const record = state.showcases[uid]?.builds?.[agentId];
    return record ? summarize(agentId, record, false) : null;
  },
  pcBuild: async (agentId) => {
    await boot();
    const record = state.pcBuilds[agentId];
    return record ? { ...summarize(agentId, { ...record, input: pcInput(record.input) }, false), pcGuide: guideFor(agentId, record.input) } : null;
  },
  // A profile picked on the phone for a build that came from the PC: kept on the phone (the PC's own choice is left
  // as it is) and used again after each sync. null goes back to the PC's choice.
  setPcPref: async (agentId, type) => {
    await boot();
    const record = state.pcBuilds[agentId];
    if (!record) return null;
    const types = engine.evaluate(record.input).availableBuildTypes || [];
    state.pcPrefs = { ...(state.pcPrefs || {}) };
    if (type && types.includes(type)) state.pcPrefs[agentId] = type; else delete state.pcPrefs[agentId];
    const r = engine.evaluate(pcInput(record.input));
    state.pcBuilds[agentId] = { ...record, lastScore: r.composite.score, lastGrade: r.composite.rating.grade };
    save();
    return { ...summarize(agentId, { ...state.pcBuilds[agentId], input: pcInput(record.input) }, false), pcGuide: guideFor(agentId, record.input) };
  },
  listBuilds: async () => { await boot(); return allBuilds(); },
  pcBuildsList: async () => { await boot(); return buildCards(state.pcBuilds); },
  evaluate: async (input) => { await boot(); return engine.evaluate(input); },
  statsWith: async (input, flags) => { await boot(); return engine.statsWith(input, flags); },
  saveBuild: async (input, source) => {
    await boot();
    const r = engine.evaluate(input);
    state.builds[input.agentId] = { source, input, updatedAt: new Date().toISOString(), lastScore: r.composite.score, lastGrade: r.composite.rating.grade };
    recordHistory(input.agentId, r.composite.score, r.composite.rating.grade, source);
    save();
    return summarize(input.agentId);
  },
  setPref: async (agentId, preferredBuildType) => {
    const b = state.builds[agentId]; if (!b) return null;
    b.input.preferredBuildType = preferredBuildType || undefined;
    save();
    return summarize(agentId);
  },
  deleteBuild: async (agentId) => { delete state.builds[agentId]; save(); return true; },
  whyInfo: async (kind, id) => { await boot(); return ['w', 's'].includes(kind) ? WHY.info(loadJSON, kind, id) : null; },
  whyScore: async (agentId, wEngineId) => {
    await boot();
    const own = state.builds[String(agentId)], pc = state.pcBuilds[String(agentId)];
    const input = own ? own.input : pc ? pcInput(pc.input) : null;
    if (!input || !/^\d{4,7}$/.test(String(wEngineId)) || !engine.wEngines.some((w) => String(w.id) === String(wEngineId))) return null;
    try { const r = engine.evaluate({ ...input, wEngineId: String(wEngineId), wEngineRefinement: String(input.wEngineId) === String(wEngineId) ? input.wEngineRefinement : 1 }); return { score: r.composite.score, grade: r.composite.rating.grade }; } catch { return null; }
  },
  // The builds this phone read from HoYoLAB itself (the PC's come back with the next sync from the PC).
  deleteHoyolabBuilds: async () => {
    await boot();
    let n = 0;
    for (const [id, b] of Object.entries(state.builds)) if (b.source === 'hoyolab') { delete state.builds[id]; n++; }
    save();
    return n;
  },
  remindState: async () => (NATIVE?.notifyState ? nativeCall('notifyState') : { enabled: false, canAsk: false }),
  remindAsk: async () => (NATIVE?.notifyAsk ? nativeCall('notifyAsk') : { enabled: false }),
  remindPreview: async () => reminderList(Date.now(), { preview: true }).map((x) => ({ at: x.at, title: x.title })),
  onXferAuto: on('xfer:auto'),
  setSettings: async (patch = {}) => {
    if (patch.uid !== undefined) state.uid = String(patch.uid).trim();
    if (patch.capturesDraft !== undefined) state.capturesDraft = patch.capturesDraft;
    if (patch.shareArt && typeof patch.shareArt === 'object') {
      for (const [id, art] of Object.entries(patch.shareArt)) {
        if (!/^\d{1,18}$/.test(id)) continue;
        if (!art) delete state.shareArt[id];
        else state.shareArt[id] = { use: !!art.use, x: num(art.x, 0, 1) ?? 0.5, y: num(art.y, 0, 1) ?? 0.3, z: num(art.z, 1, 4) ?? 1 };
      }
    }
    if (patch.settings) {
      const p = patch.settings;
      if (p.share) state.settings.share = { ...state.settings.share, ...p.share };
      state.settings = { ...state.settings, ...(p.lang ? { lang: p.lang } : {}), statsView: { ...state.settings.statsView, ...(p.statsView || {}) }, signals: { ...state.settings.signals, ...(p.signals || {}) }, builds: { ...state.settings.builds, ...(p.builds || {}) }, updates: { ...state.settings.updates, ...(p.updates || {}) }, guides: { ...state.settings.guides, ...(p.guides || {}) }, look: { ...state.settings.look, ...(p.look || {}) } };
      if (p.guides) { const g = state.settings.guides; g.official = g.official !== false; g.prydwen = g.prydwen === true; }
      if (p.look) { const l = state.settings.look; state.settings.look = { theme: ['neon', 'fire', 'ice', 'electric', 'ether', 'physical', 'auto'].includes(l.theme) ? l.theme : 'neon', motion: l.motion !== false }; }
      if (p.autoSync !== undefined) state.settings.autoSync = p.autoSync !== false;
      if (p.newsSeen !== undefined) state.settings.newsSeen = UPD.isVersion(p.newsSeen) ? p.newsSeen : '';
      if (p.remind) {
        const r = state.settings.remind = { ...DEFAULT_SETTINGS.remind, ...state.settings.remind, ...p.remind };
        r.battery = r.battery === true; r.challenges = r.challenges === true;
        r.batteryAt = Math.max(20, Math.min(240, Math.round(Number(r.batteryAt) || 220)));
        r.days = Math.max(1, Math.min(3, Math.round(Number(r.days) || 2)));
        if (!/^\d{2}:\d{2}$/.test(String(r.time))) r.time = '21:00';
        setTimeout(scheduleReminders, 0);
      }
      if (p.lang) window.__lang = p.lang;
      if (p.updates) {
        const u = state.settings.updates;
        u.check = u.check !== false;
        if (!UPD.isVersion(u.skip)) u.skip = '';
        if (p.updates.check) setTimeout(() => updateCheck(), 300);
      }
    }
    save();
    return true;
  },
  captureStart: () => Promise.resolve(false),
  captureStop: () => Promise.resolve(false),
  pickFolder: notHere,
  openFiles: () => pickImages().catch((e) => { emit('capture:result', { ok: false, error: e.message, origin: '' }); }),
  ocrFiles: () => Promise.resolve(false),
  ocrBuffer: notHere,
  captureScreenNow: notHere,
  shareCapture, shareSave: shareCaptured, shareCopy: shareCaptured, exportBuildImage,
  yrSnap, yrSnapDone, yrSaveVideo, yrAudioInfo, yrAudioPick, yrAudioGet, yrAudioClear,
  shareArtGet: (id) => shareArtCall('shareArtGet', id),
  shareArtPick: (id) => shareArtCall('shareArtPick', id),
  shareArtClear: (id) => shareArtCall('shareArtClear', id),
  signalsGet: async () => signalsPayload(), signalsFetch: () => (state.hoyo?.connected ? phoneSignals() : Promise.resolve(signalsPayload())), signalsOpen: notHere, signalsExport,
  onSignals: on('signals:update'),
  updateGet: async () => updateState(),
  updateCheck: () => updateCheck({ manual: true }),
  updateSkip: async (version) => {
    state.settings.updates = { ...state.settings.updates, skip: UPD.isVersion(version) ? version : '' };
    save();
    const st = updateState();
    emit('update:status', st);
    return st;
  },
  onUpdate: on('update:status'),
  openExternal: (url) => { if (/^https:\/\//.test(url)) { if (NATIVE?.openUrl) NATIVE.openUrl(url); else window.open(url, '_blank', 'noopener'); } return Promise.resolve(); },
  computeFarm: async () => {
    await boot();
    return Planner.computeFarm(engine, personalBuildEntries());
  },
  updateData: notHere, gameCheck: async () => gameView(), gameUpdate: () => phoneGameData({ manual: true }),
  onDataStatus: on('data:status'), onDataProgress: on('data:progress'), onDataUpdated: on('data:updated'),
  hoyoLogin, hoyoSync, hoyoLogout, hoyoCalc: notHere, hoyoStatus: async () => hoyoStatusView(),
  onHoyoProgress: on('hoyo:progress'), onHoyoConnected: on('hoyo:connected'), onHoyoAuto: on('hoyo:auto'),
  onCaptureResult: on('capture:result'), onCaptureBusy: on('capture:busy'), onCaptureStatus: on('capture:status'),
  onEnkaAuto: on('enka:auto'), onRefreshStatus: on('refresh:status'), onRefreshError: on('refresh:error'),
  getNotes: async () => notesView(), fetchNotes: () => (state.hoyo?.connected ? phoneNotes() : notHere()), enableNotes: notHere, openRecordPage: notHere, testNotification: notHere,
  onNotes: on('notes:update'),
  getCheckin: async ({ refresh } = {}) => (refresh && state.hoyo?.connected ? phoneCheckin() : checkinView()), claimCheckin: notHere, openCheckinPage: notHere, onCheckin: on('checkin:update'),
  // Inicio: when the current Shiyu Defense ends, from the last read only.
  shiyuEnds: async () => { const e = state.challenges?.cur?.shiyu?.end; return e ? e - (SERVER_UTC[state.region] ?? -5) * 3600e3 : null; },
  getChallenges: async (opts = {}) => (state.hoyo?.connected ? phoneChallenges(opts) : state.challenges[opts.previous ? 'prev' : 'cur'] || null),
  planList: async () => {
    await boot();
    return [...engine.agents].sort((a, b) => a.name.localeCompare(b.name));
  },
  planGet: async (agentId) => {
    await boot();
    const id = String(agentId);
    const own = state.builds[id] || state.pcBuilds[id];
    return { ...Planner.agentPlan(engine, id), pcGuide: guideFor(id, own?.input) };
  },
  ...prydwenApi,
  ...activityApi,
  planMats: async (agentId) => ({
    staticTotals: true,
    rows: Object.entries(agentMaterials.agents[String(agentId)] || {}).map(([id, need]) => ({ id, need, name: agentMaterials.items[id] })),
  }),
  onNav: on('nav'),
  // Android side: the page is ready to receive shared pictures.
  _ready: () => { try { NATIVE?.ready(); } catch { /* browser preview */ } setTimeout(autoSync, 1500); setTimeout(scheduleReminders, 2500); setTimeout(phoneAuto, 2000); setTimeout(() => phoneGameData(), 6000); },
};
scheduleUpdates();
