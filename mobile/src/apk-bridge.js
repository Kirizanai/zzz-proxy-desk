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
const UPD = require('../../app/src/update-check.js');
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
  signals: { includeMono: false, showUid: false, histView: 'grid', histSort: 'new', animateNew: true }, builds: { size: 'm', sort: 'score' },
  updates: { check: true, skip: '' }, // new version notice (GitHub releases)
};
function loadState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; }
  s = s && typeof s === 'object' ? s : {};
  return {
    uid: s.uid || '', lastFetch: s.lastFetch || null, ttl: s.ttl || 0, player: s.player || null,
    builds: s.builds || {}, history: s.history || {}, capturesDraft: s.capturesDraft || null,
    signals: s.signals && s.signals.snapshot ? s.signals : null, // Signal Search records brought from the PC
    updates: s.updates && typeof s.updates === 'object' ? s.updates : {}, // { checkedAt, latest, error }
    settings: { ...DEFAULT_SETTINGS, ...(s.settings || {}), statsView: { ...DEFAULT_SETTINGS.statsView, ...(s.settings?.statsView || {}) }, signals: { ...DEFAULT_SETTINGS.signals, ...(s.settings?.signals || {}) }, builds: { ...DEFAULT_SETTINGS.builds, ...(s.settings?.builds || {}) }, updates: { ...DEFAULT_SETTINGS.updates, ...(s.settings?.updates || {}) } },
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

// ------------------------------------------------------------------ engine
async function loadJSON(p) {
  const r = await fetch(DATA + p);
  if (!r.ok) { const e = new Error(`404 ${p}`); e.status = 404; throw e; }
  return r.json();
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
function summarize(agentId) {
  const b = state.builds[agentId];
  if (!b) return null;
  try {
    const r = engine.evaluate(b.input);
    let battle = null;
    try { battle = { parts: engine.battleParts(b.input), all: engine.statsWith(b.input, { wengine: true, mindscape: true, passives: true, fourPiece: true }) }; } catch { battle = null; }
    return { agentId, source: b.source, updatedAt: b.updatedAt, result: r, battle, official: null, guide: null, history: state.history[agentId] || [] };
  } catch (e) {
    return { agentId, source: b.source, updatedAt: b.updatedAt, error: String(e.message || e) };
  }
}
const allBuilds = () => Object.keys(state.builds).map(summarize).filter(Boolean);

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
    const r = await nativeCall('httpGet', url);
    return { status: r.status, json: r.status === 200 ? JSON.parse(r.body) : null };
  }
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  return { status: res.status, json: res.ok ? await res.json() : null };
}

// ------------------------------------------------------------------ UID showcase
const enkaError = (status) => ([400, 404, 424, 429, 500, 503].includes(status) ? t(`enka.${status}`) : t('enka.status', status));
async function fetchEnka(uid) {
  await boot();
  uid = String(uid || '').trim();
  if (!/^\d{6,12}$/.test(uid)) throw new Error(enkaError(400));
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
  const changes = [];
  const now = new Date().toISOString();
  for (const b of parsed.builds) {
    const prev = state.builds[b.agentId];
    if (prev?.input?.preferredBuildType) b.preferredBuildType = prev.input.preferredBuildType;
    if (prev && prev.source === 'enka' && discKey(prev.input) === discKey(b)) continue;
    let score = null, grade = null;
    try { const e = engine.evaluate(b); score = e.composite.score; grade = e.composite.rating.grade; } catch { /* keep going */ }
    changes.push({ agentId: b.agentId, name: engine.agents.find((a) => a.id === b.agentId)?.name, before: prev?.lastScore ?? null, beforeGrade: prev?.lastGrade ?? null, after: score, grade, isNew: !prev });
    state.builds[b.agentId] = { source: 'enka', input: b, updatedAt: now, lastScore: score, lastGrade: grade };
    recordHistory(b.agentId, score, grade, 'enka', now);
  }
  state.uid = uid;
  state.lastFetch = now;
  state.ttl = Number(json.ttl) || 0;
  state.player = { name: parsed.playerName, level: parsed.playerLevel };
  save();
  return { player: state.player, showcaseCount: parsed.showcaseCount, unknownAgentIds: parsed.unknownAgentIds, changes, ttl: state.ttl, fetchedAt: now };
}

// ------------------------------------------------------------------ builds from the PC
// The Android side scans the PC's one-time code, downloads the encrypted builds over the Wi-Fi and
// decrypts them (PcTransfer.java); this side checks every field before keeping anything.
const SLOT_NAMES = ['Drive1', 'Drive2', 'Drive3', 'Drive4', 'Drive5', 'Drive6'];
const XFER_ERRORS = new Set(['badqr', 'unreachable', 'expired', 'corrupt', 'noscanner']);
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
async function transferScan() {
  await boot();
  if (!NATIVE?.scanTransfer) throw new Error(t('xfer.e.noscanner'));
  let text;
  try { text = await nativeCall('scanTransfer'); } catch (e) {
    const code = String(e.message || '').split(':')[0];
    if (code === 'cancelled') return null;
    throw new Error(t(`xfer.e.${XFER_ERRORS.has(code) ? code : 'corrupt'}`));
  }
  let data = text; // __native.done already parsed the JSON text
  if (typeof data === 'string') { try { data = JSON.parse(data); } catch { throw new Error(t('xfer.e.corrupt')); } }
  if (!data || data.app !== 'zzz-score' || data.v !== 1 || !Array.isArray(data.builds)) throw new Error(t('xfer.e.corrupt'));
  const known = new Set(engine.agents.map((a) => String(a.id)));
  const now = new Date().toISOString();
  let added = 0, updated = 0;
  for (const b of data.builds.slice(0, 500)) {
    const input = cleanInput(b?.input);
    if (!input || !known.has(input.agentId)) continue;
    let r;
    try { r = engine.evaluate(input); } catch { continue; }
    const source = ['enka', 'hoyolab', 'ocr'].includes(b.source) ? b.source : 'ocr';
    const at = typeof b.updatedAt === 'string' && !Number.isNaN(Date.parse(b.updatedAt)) ? b.updatedAt : now;
    if (state.builds[input.agentId]) updated++; else added++;
    state.builds[input.agentId] = { source, input, updatedAt: at, lastScore: r.composite.score, lastGrade: r.composite.rating.grade };
    recordHistory(input.agentId, r.composite.score, r.composite.rating.grade, source, now);
  }
  // Signal Search records (checked field by field; never trusted as they come)
  let signals = 0;
  const sg = data.signals ? G.sanitizeState(data.signals) : null;
  if (sg) {
    const pl = data.signals.player || {};
    const player = { nickname: str(pl.nickname, 40) || '', uid: /^\d{6,12}$/.test(String(pl.uid || '')) ? String(pl.uid) : '' };
    const same = state.signals && (!player.uid || !state.signals.player?.uid || state.signals.player.uid === player.uid);
    const merged = G.mergeRecords(same ? state.signals.records : [], sg.records);
    state.signals = { snapshot: sg.snapshot, records: merged.records, player };
    signals = sg.records.length;
    emit('signals:update', signalsPayload());
  }
  if (!added && !updated && !signals) throw new Error(t('xfer.e.none'));
  save();
  return { count: added + updated, added, updated, signals };
}
function signalsPayload() {
  const sg = state.signals;
  return {
    connected: false, busy: false, lastError: null, fetchedAt: sg?.snapshot?.at || null, player: sg?.player || null,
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
      const r = await nativeCall('latestRelease');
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
        uid: state.uid, autoRefresh: { enabled: false, minutes: 10 }, lastFetch: state.lastFetch, ttl: state.ttl, player: state.player,
        capture: { clipboard: false, folder: false, folderPath: '' }, capturesDraft: state.capturesDraft, hoyolab: { connected: false },
        icons: {}, hotkeyActive: null, settings: state.settings,
      },
      notes: { connected: false }, checkin: {}, signals: signalsPayload(), platform: 'android',
      builds: allBuilds(), bangboo, assetOverrides: thumbsOverride(),
      dataStatus: { dataDate: info.dataDate || null }, version: info.version || null, web: true,
      update: updateState(),
    };
  },
  fetchEnka,
  transferScan,
  listBuilds: async () => { await boot(); return allBuilds(); },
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
  setSettings: async (patch = {}) => {
    if (patch.uid !== undefined) state.uid = String(patch.uid).trim();
    if (patch.capturesDraft !== undefined) state.capturesDraft = patch.capturesDraft;
    if (patch.settings) {
      const p = patch.settings;
      state.settings = { ...state.settings, ...(p.lang ? { lang: p.lang } : {}), statsView: { ...state.settings.statsView, ...(p.statsView || {}) }, signals: { ...state.settings.signals, ...(p.signals || {}) }, builds: { ...state.settings.builds, ...(p.builds || {}) }, updates: { ...state.settings.updates, ...(p.updates || {}) } };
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
  shareCapture, shareSave: shareCaptured, shareCopy: shareCaptured,
  signalsGet: async () => signalsPayload(), signalsFetch: async () => signalsPayload(), signalsOpen: notHere, signalsExport,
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
  computeFarm: notHere,
  updateData: notHere,
  onDataStatus: on('data:status'), onDataProgress: on('data:progress'), onDataUpdated: on('data:updated'),
  hoyoLogin: notHere, hoyoSync: notHere, hoyoLogout: notHere, hoyoCalc: notHere,
  onHoyoProgress: on('hoyo:progress'), onHoyoConnected: on('hoyo:connected'), onHoyoAuto: on('hoyo:auto'),
  onCaptureResult: on('capture:result'), onCaptureBusy: on('capture:busy'), onCaptureStatus: on('capture:status'),
  onEnkaAuto: on('enka:auto'), onRefreshStatus: on('refresh:status'), onRefreshError: on('refresh:error'),
  getNotes: async () => ({ connected: false }), fetchNotes: notHere, enableNotes: notHere, openRecordPage: notHere, testNotification: notHere,
  onNotes: on('notes:update'),
  getCheckin: async () => ({}), claimCheckin: notHere, openCheckinPage: notHere, onCheckin: on('checkin:update'),
  getChallenges: notHere, planList: async () => [], planGet: notHere, planMats: notHere,
  onNav: on('nav'),
  // Android side: the page is ready to receive shared pictures.
  _ready: () => { try { NATIVE?.ready(); } catch { /* browser preview */ } },
};
scheduleUpdates();
