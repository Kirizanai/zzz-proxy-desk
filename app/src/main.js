'use strict';
/**
 * ZZZ - Proxy Desk (formerly ZZZ Score) — Electron main process.
 * - Scoring: unmodified engine from southxpaw/zzz.optimizer (bundled as engine.cjs)
 * - Enka import by UID (direct HTTPS, no proxy) + auto-refresh with change notifications
 * - Capture mode: watches the clipboard and a screenshots folder, OCRs each disc
 * Nothing here reads or touches the game process or its files.
 */
const { app, BrowserWindow, ipcMain, dialog, clipboard, nativeImage, Notification, shell, net, globalShortcut, desktopCapturer, screen, Tray, Menu, session, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { createEngine } = require('./engine.cjs');
const WHY = require('./why.js');
const ocr = require('./ocr');
const P = require('./ocr-parse');
const hoyo = require('./hoyolab');
const updater = require('./data-updater');
const { pathToFileURL, fileURLToPath } = require('url');
const HP = require('./hoyolab-parse');
const { tr } = require('./i18n');
const N = require('./notes');
const { createLanServer, networkAddresses, refreshProfile } = require('./lan-server');
const QRCode = require('qrcode');
const { createTransfer } = require('./transfer');
const CODES = require('./codes');
const UPD = require('./update-check');
const G = require('./gacha');
const Planner = require('./planner');
const { migrateUserData } = require('./rename-migrate');
const { repairShortcuts } = require('./repair-shortcuts');
const { rewriteCookies } = require('./cookie-crypt');
const { isAllowedExternal, isLocalImagePath } = require('./safe-input');
const PRY = require('./prydwen');
const ACT = require('./activity');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const TESSDATA = path.join(ROOT, 'tessdata');
const UA = 'ZZZ-Proxy-Desk/1.0 (personal use)';
const APP_NAME = 'ZZZ - Proxy Desk';

app.setAppUserModelId('com.nano.zzzscore');
const appData = app.getPath('appData');
const profile = process.env.ZZZ_USERDATA || migrateUserData(appData, app.getName());
// Electron keys the instance lock by userData. Use one key before selecting the runtime profile.
const instancePath = path.join(appData, app.getName());
app.setPath('userData', instancePath);
if (!app.requestSingleInstanceLock()) {
  app.quit();
  return;
}
if (profile !== instancePath) app.setPath('userData', profile);

let win = null;
let windowOpening = null;
let windowUiReady = false;
let queuedView = null;
let engine = null;
let locale = null;
let matchSet = null;
let matchAgent = null;
let bangbooData = null;
let assetOverrides = {};
const cacheDir = () => path.join(app.getPath('userData'), 'data-cache');

// ---------------------------------------------------------------- store
const storePath = () => path.join(app.getPath('userData'), 'store.json');
const defaults = {
  uid: '', autoRefresh: { enabled: false, minutes: 10 },
  builds: {}, // Personal builds by agent ID.
  showcases: {}, // Enka snapshots by UID.
  showcaseUid: '',
  myUid: '', // "Es mi cuenta": this UID's showcase builds go into your builds.
  legacyShowcase: null, // Older Enka builds have no reliable UID.
  capture: { clipboard: true, folder: true, folderPath: '', hotkey: 'Ctrl+Alt+Z', hotkeyEnabled: true },
  history: {}, // agentId -> [{ t, score, grade, src }]
  icons: null,  // HoYoLAB icon_info: { buddy: {id: url}, avatar: {id: url} }
  capturesDraft: null,
  hoyolab: { connected: false }, // { connected, uid, region, nickname, level, lastSync }
  guides: {},   // agentId -> official HoYoLAB guide (parsed)
  planGuides: {}, // agents you do not have yet: agentId -> { at, guide } (Agentes nuevos), kept 3 days
  hoyoMeta: {}, // agentId -> levels/skills needed for the materials calculator
  settings: {
    lang: 'es',
    closeAction: 'tray', // 'tray' keeps the app running next to the clock so alerts can arrive; 'quit' closes it
    startWithWindows: false,
    startDelay: 0, // minutes to wait after Windows starts before opening (minimized); 0 = right away
    battery: { notify: true, at: 220 },
    reminder: { enabled: true, time: '21:00' },
    dailies: { engagement: true, scratchVideo: true, weekly: true, temple: true },
    // Off for new installs since 1.18.0 (a store from an earlier version keeps what it had: see loadStore).
    checkin: { auto: false, notify: true },
    signOutOnQuit: false, // true: quitting the app deletes the HoYoLAB session from this PC (sign in again next time)
    codes: { auto: false, notify: true }, // redemption codes: redeem new codes from the community list
    // Signal Search (official HoYoLAB tool): alerts and view options
    signals: { notifyNew: true, notifyPity: true, pityAt: 10, notifyEnd: true, endDays: 3, includeMono: false, showUid: false, histView: 'grid', histSort: 'new', animateNew: true },
    weekly: { enabled: true, time: '21:00' },
    // Shiyu Defense and Deadly Assault: a reminder `days` before each period ends if it is not done or is below the last
    challenges: { enabled: true, days: 2, time: '21:00' },
    // Stats table: in-game agent screen by default; "battle" adds the checked combat bonuses
    statsView: { battle: false, wengine: true, mindscape: true, passives: true, fourPiece: true },
    // Builds tab: card size and order. Share picture: what it shows (uid: hidden / partial / full).
    builds: { size: 'm', sort: 'score' },
    look: { theme: 'neon', motion: true },
    share: { nick: true, uid: 'hidden', profile: true, weapon: true, stats: true, discs: true, date: true },
    // "New version" notice: check GitHub on start and every 6 h; skip = a version the person chose to ignore.
    updates: { check: true, skip: '' },
    // "Comparar guías": which columns show. Prydwen is read only while its column is on (see prydwen.js).
    guides: { official: true, prydwen: false },
  },
  shareArt: {},     // agentId -> { use, x, y, z }: own picture on the share card (file in userData/share-art)
  notes: null,      // last parsed real-time notes
  notesState: {},   // { batteryNotified, reminderDay, weeklyKey, hiddenHintShown, disabled, lastError }
  checkin: {},      // { day, signed, totalDays, reward, captcha, lastTry, lastError }
  codes: {},        // { device, tried: {CODE: {at, result}}, log: [], lastCheck, lastError, needsLogin, pausedUntil }
  challenges: {},   // { cur: {at, shiyu, assault, errors}, prev: … }
  signals: {},      // { uid, snapshot, records (every S-Rank ever seen, kept locally), histDone, poolTotals, alerts, fetchedAt, lastError }
  updates: {},      // { checkedAt, latest: {version, tag, url, notes, publishedAt}, error, notified (version already announced) }
  prydwen: {},      // { index: {at, list}, agents: {agentId: {at, slug, data}}, fetched: {index|slug: at} } (prydwen.js)
};
const L = () => store.settings?.lang || 'es';
const t = (k, ...a) => tr(L(), k, ...a);
let store = { ...defaults };
function loadStore() {
  let saved = null;
  try { saved = JSON.parse(fs.readFileSync(storePath(), 'utf8')); } catch { saved = null; }
  store = saved && typeof saved === 'object' ? { ...defaults, ...saved } : { ...defaults };
  const firstShowcaseVersion = !!saved && !('showcases' in saved);
  if (!store.capture.folderPath) store.capture.folderPath = path.join(app.getPath('pictures'), 'Screenshots');
  store.capture = { ...defaults.capture, ...store.capture };
  store.history = store.history || {};
  if (!store.legacyShowcase) {
    const builds = Object.fromEntries(Object.entries(store.builds).filter(([, b]) => b.source === 'enka'));
    const history = {};
    for (const [id, points] of Object.entries(store.history)) {
      const enkaPoints = points.filter((point) => point.src === 'enka');
      if (!enkaPoints.length) continue;
      history[id] = enkaPoints;
      store.history[id] = points.filter((point) => point.src !== 'enka');
    }
    if (Object.keys(builds).length || Object.keys(history).length) {
      store.legacyShowcase = { builds, history };
      for (const id of Object.keys(builds)) delete store.builds[id];
    }
  }
  // Up to 1.16 a HoYoLAB sync copied the account's UID into the showcase box. The box is now only for the
  // UID showcase, so that copy would start showcase look-ups nobody asked for: clear it once, unless the
  // person had really used the showcase (its builds were kept above as legacyShowcase).
  if (firstShowcaseVersion && store.uid && store.uid === store.hoyolab?.uid && !store.legacyShowcase) store.uid = '';
  const ds = defaults.settings, ss = store.settings || {};
  // Up to 1.17 the automatic check-in came on by default. Someone updating keeps that: only new installs start
  // with it off. (Each run saves the whole settings object, so a store that ran a version with the check-in has the key.)
  const legacyCheckin = !!saved && !saved.settings?.checkin;
  store.settings = { ...ds, ...ss, battery: { ...ds.battery, ...ss.battery }, reminder: { ...ds.reminder, ...ss.reminder }, dailies: { ...ds.dailies, ...ss.dailies }, statsView: { ...ds.statsView, ...ss.statsView }, checkin: { ...ds.checkin, ...ss.checkin }, codes: { ...ds.codes, ...ss.codes }, weekly: { ...ds.weekly, ...ss.weekly }, challenges: { ...ds.challenges, ...ss.challenges }, signals: { ...ds.signals, ...ss.signals }, builds: { ...ds.builds, ...ss.builds }, share: { ...ds.share, ...ss.share }, updates: { ...ds.updates, ...ss.updates }, guides: { ...ds.guides, ...ss.guides } };
  if (legacyCheckin) store.settings.checkin.auto = true;
  store.updates = store.updates && typeof store.updates === 'object' ? store.updates : {};
  store.shareArt = store.shareArt && typeof store.shareArt === 'object' ? store.shareArt : {};
  store.signals = { records: [], histDone: {}, poolTotals: {}, alerts: {}, ...(store.signals || {}) };
  store.notesState = store.notesState || {};
  store.planGuides = store.planGuides && typeof store.planGuides === 'object' ? store.planGuides : {};
  store.checkin = store.checkin || {};
  store.codes = { tried: {}, log: [], ...(store.codes || {}) };
  // Phone mode (the PC serving the app to a phone's browser) was removed in 1.11.0: drop what it kept.
  delete store.settings.mobile; delete store.mobileKey; delete store.mobileKeyEnc; delete store.mobileLog; delete store.mobileError;
  store.challenges = store.challenges || {};
  const pc = store.prydwen && typeof store.prydwen === 'object' ? store.prydwen : {};
  store.prydwen = { index: pc.index || null, agents: pc.agents || {}, fetched: pc.fetched || {} };
  hoyo.setLang(store.settings.lang);
}
let prydwenFetch = null;
const prydwenFetcher = () => prydwenFetch || (prydwenFetch = PRY.createFetcher({
  fetchImpl: (url, opts) => net.fetch(url, opts),
  userAgent: `ZZZ-Proxy-Desk/${app.getVersion()} (+https://github.com/Kirizanai/zzz-proxy-desk)`,
}));
let saveTimer = null;
let wiped = false; // "Borrar todo" ran: nothing writes the store again before the app restarts
function writeStore() {
  if (wiped) return;
  saveTimer = null;
  try { fs.mkdirSync(path.dirname(storePath()), { recursive: true }); fs.writeFileSync(storePath(), JSON.stringify(store, null, 1)); } catch (e) { console.error('store save', e); }
}
function saveStore() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writeStore, 200);
}
/** Write a save that is still waiting (on quit: a change made in the last moment would otherwise be lost). */
function saveStoreNow() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  writeStore();
}

const send = (ch, payload) => { if (win && !win.isDestroyed()) win.webContents.send(ch, payload); };

// ---------------------------------------------------------------- engine
// "Apoyo" profile: Support agents are scored with what their official HoYoLAB guide recommends (main stats, substats
// and stat targets); without a guide the engine uses a general support profile (ATK% and Energy Regen).
function supportGuideOf(g) {
  if (!g) return null;
  return {
    name: g.planName || null,
    mains: (g.mains || []).map((m) => ({ slot: m.slot, wanted: m.wanted || [] })),
    subs: (g.subs || []).map((x) => x.type).filter(Boolean),
    targets: (g.targets || []).map((x) => ({ key: HP.PANEL_ID[x.id], goal: x.goal })).filter((x) => x.key),
  };
}
// HoYoLAB plans → engine: Support/Defense agents follow theirs (setRoleGuide); every other agent gets it as the extra
// "Plan" profile, and a new agent without game data follows it (setPlan). Agents you do not have yet use the plan
// cached by Agentes nuevos.
function applySupportGuides(ids) {
  if (!engine?.setRoleGuide) return;
  const all = ids || [...new Set([...Object.keys(store.guides || {}), ...Object.keys(store.planGuides || {})])];
  for (const id of all) {
    const g = store.guides?.[id] || store.planGuides?.[id]?.guide;
    if (!g) continue;
    try { const plan = supportGuideOf(g); engine.setRoleGuide(id, plan); engine.setPlan?.(id, plan); } catch (e) { console.error('plan', id, e.message); }
  }
}
let dataLoad = null; // reads game data (updated or bundled), for "Por qué se recomienda"
let engineGen = 0; // bumps when game data reloads (invalidates the agent plans)
async function initEngine() {
  const dirs = [cacheDir(), DATA];
  const loader = updater.makeLoader(dirs);
  dataLoad = loader;
  engine = await createEngine(loader, { extraEquipmentIds: updater.equipmentIds(dirs) });
  engineGen++;
  applySupportGuides();
  locale = await loader('assets/data/locale.json');
  assetOverrides = Object.fromEntries(updater.cachedImages(cacheDir()).map(([rel, f]) => [rel, pathToFileURL(f).href]));
  matchSet = P.buildSetMatcher(locale);
  matchAgent = P.buildAgentMatcher(engine.agents, locale);
  try { bangbooData = await loader('assets/data/bangboo.json'); } catch { bangbooData = null; }
  ocr.configure({ langPath: TESSDATA, cachePath: path.join(app.getPath('userData'), 'ocr-cache') });
}

/** Set name as the person reads it: Spanish name in Spanish, English name in English. */
function setName(en) {
  if (L() === 'en' || !en) return en;
  const su = Object.values(locale?.suits || {}).find((x) => x?.en === en);
  return su?.es || en;
}

function summarize(agentId, b = store.builds[agentId], personal = true) {
  if (!b) return null;
  try {
    const r = engine.evaluate(b.input);
    let battle = null;
    try { battle = { parts: engine.battleParts(b.input), all: engine.statsWith(b.input, { wengine: true, mindscape: true, passives: true, fourPiece: true }) }; } catch (e) { console.error('battle stats', e.message); }
    const hm = personal ? store.hoyoMeta?.[agentId] : null;
    let official = null;
    if (hm?.panel && hm.panelKey === discKey(b.input)) {
      // The app always calculates a finished agent (level 60, core skill 7, W-Engine 60); say when the
      // game's agent is not there yet, so its lower numbers are not read as mistakes.
      const level = Number(hm.level) || 0;
      const core = Number((hm.skills || []).find((x) => Number(x.type) === 5)?.level) || 0;
      const wLevel = Number(hm.weapon?.level) || null; // no W-Engine, or HoYoLAB did not say its level
      official = { stats: hm.panel, at: hm.panelAt || store.hoyolab?.lastSync || null, level, core, wLevel, full: level >= 60 && core >= 7 && (wLevel == null || wLevel >= 60) };
    }
    return { agentId, source: b.source, updatedAt: b.updatedAt, inShowcase: b.source === 'uid' ? b.inShowcase !== false : undefined, result: r, battle, official, guide: personal ? store.guides?.[agentId] || null : null, history: personal ? store.history?.[agentId] || [] : [] };
  } catch (e) {
    return { agentId, source: b.source, updatedAt: b.updatedAt, error: String(e.message || e) };
  }
}

// ---------------------------------------------------------------- Enka
const enkaError = (status) => ([400, 404, 424, 429, 500, 503].includes(status) ? t(`enka.${status}`) : t('enka.status', status));

// ---------------------------------------------------------------- history
// 2 = HP/ATK/DEF % bonuses counted once (1.6.0). Older history points used the website's calculation.
const CALC_VERSION = 2;
function recordHistory(agentId, score, grade, src, t = new Date().toISOString()) {
  if (score == null || grade === 'INCOMPLETE') return;
  const list = (store.history[agentId] = store.history[agentId] || []);
  const last = list[list.length - 1];
  if (last && Math.abs(last.score - score) < 0.05) return;
  list.push({ t, score, grade, src, calc: CALC_VERSION });
  if (list.length > 300) list.splice(0, list.length - 300);
}
function backfillHistory() {
  for (const [id, b] of Object.entries(store.builds)) {
    if (store.history[id]?.length) continue;
    try { const r = engine.evaluate(b.input); recordHistory(id, r.composite.score, r.composite.rating.grade, b.source, b.updatedAt); } catch { /* skip */ }
  }
  saveStore();
}

function discKey(input) {
  const d = Object.values(input.discs || {}).filter(Boolean).map((x) => [x.slot, x.set, x.mainStat?.type, x.level, (x.subStats || []).map((s) => `${s.type}:${s.rolls}`).sort().join(',')].join('|')).sort();
  return crypto.createHash('md5').update(JSON.stringify([d, input.wEngineId, input.wEngineRefinement, input.mindscapeLevel, input.level])).digest('hex');
}

function showcaseView(uid = store.showcaseUid) {
  const snapshot = store.showcases[uid];
  if (!snapshot) return null;
  return {
    uid, player: snapshot.player, fetchedAt: snapshot.fetchedAt, ttl: snapshot.ttl, mine: !!uid && uid === store.myUid,
    builds: Object.entries(snapshot.builds).map(([agentId, b]) => ({
      agentId, name: engine.agents.find((a) => a.id === agentId)?.name || agentId,
      score: b.lastScore, grade: b.lastGrade,
    })),
  };
}

/**
 * "Es mi cuenta": the showcase builds of your own UID become your builds, one per agent. An agent that is
 * already there is replaced only by a newer change (a HoYoLAB build stays while HoYoLAB is connected: it reads
 * the live game, the showcase only what you last saved). Agents that left the showcase stay, marked as such.
 */
function mergeMine(uid) {
  const snap = store.showcases[uid];
  if (!snap || !uid || uid !== store.myUid) return 0;
  let moved = 0;
  for (const [id, sc] of Object.entries(snap.builds)) {
    const prev = store.builds[id];
    if (prev && discKey(prev.input) === discKey(sc.input)) { if (prev.source === 'uid') prev.inShowcase = true; continue; }
    if (prev?.source === 'hoyolab' && store.hoyolab?.connected) continue;
    const fromHere = prev?.source === 'uid' && prev.uid === uid; // untouched since this showcase put it there
    if (prev && !fromHere && (Date.parse(prev.updatedAt) || 0) > (Date.parse(sc.updatedAt) || 0)) continue;
    const input = { ...sc.input };
    if (prev?.input?.preferredBuildType) input.preferredBuildType = prev.input.preferredBuildType;
    store.builds[id] = { source: 'uid', uid, input, updatedAt: sc.updatedAt, lastScore: sc.lastScore, lastGrade: sc.lastGrade, inShowcase: true };
    recordHistory(id, sc.lastScore, sc.lastGrade, 'uid', sc.updatedAt);
    moved++;
  }
  for (const [id, b] of Object.entries(store.builds)) if (b.source === 'uid' && b.uid === uid) b.inShowcase = !!snap.builds[id];
  return moved;
}
function setMine(uid, on) {
  uid = String(uid || '').trim();
  if (!/^\d{6,12}$/.test(uid)) throw new Error(enkaError(400));
  let moved = 0, removed = 0;
  if (on) {
    store.myUid = uid;
    moved = mergeMine(uid);
  } else if (store.myUid === uid) {
    store.myUid = '';
    // Only what came from this showcase and was never replaced by HoYoLAB, a screenshot or an edit.
    for (const [id, b] of Object.entries(store.builds)) if (b.source === 'uid' && b.uid === uid) { delete store.builds[id]; removed++; }
  }
  saveStore();
  return { showcase: showcaseView(), moved, removed };
}

let enkaRequest = 0;
function clearShowcase() {
  enkaRequest++;
  if (store.showcaseUid) delete store.showcases[store.showcaseUid];
  store.uid = '';
  store.showcaseUid = '';
  saveStore();
  scheduleRefresh();
}

async function fetchEnka(uid, { silent = false } = {}) {
  uid = String(uid || '').trim();
  if (!/^\d{6,12}$/.test(uid)) throw new Error(enkaError(400));
  const request = ++enkaRequest;
  let res;
  try {
    res = await net.fetch(`https://enka.network/api/zzz/uid/${uid}`, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  } catch (e) {
    throw new Error(t('enka.offline'));
  }
  if (!res.ok) throw new Error(enkaError(res.status));
  const json = await res.json();
  if (!json || !json.PlayerInfo) throw new Error(t('enka.bad'));
  const parsed = await engine.parseEnka(uid, json);
  for (const b of parsed.builds) for (const d of Object.values(b.discs || {})) {
    const m = String(d?.set || '').match(/^Unknown Set (\d+)$/);
    if (m && locale?.suits?.[m[1]]?.en) d.set = locale.suits[m[1]].en;
  }

  if (request !== enkaRequest || (silent && uid !== store.uid)) return { stale: true };
  const previous = store.showcases[uid]?.builds || {};
  const builds = {};
  const changes = [];
  const now = new Date().toISOString();
  for (const b of parsed.builds) {
    const prev = previous[b.agentId];
    if (prev && discKey(prev.input) === discKey(b)) {
      builds[b.agentId] = prev;
      continue;
    }
    let score = null, grade = null;
    try { const r = engine.evaluate(b); score = r.composite.score; grade = r.composite.rating.grade; } catch { /* ignore */ }
    changes.push({ agentId: b.agentId, name: engine.agents.find((a) => a.id === b.agentId)?.name, before: prev?.lastScore ?? null, beforeGrade: prev?.lastGrade ?? null, after: score, grade, isNew: !prev });
    builds[b.agentId] = { input: b, updatedAt: now, lastScore: score, lastGrade: grade };
  }
  store.uid = uid;
  store.showcaseUid = uid;
  store.showcases = {
    ...store.showcases,
    [uid]: { builds, player: { name: parsed.playerName, level: parsed.playerLevel }, fetchedAt: now, ttl: Number(json.ttl) || 0 },
  };
  mergeMine(uid);
  saveStore();

  if (silent) notifyChanges(changes);
  return { showcase: showcaseView(uid), showcaseCount: parsed.showcaseCount, unknownAgentIds: parsed.unknownAgentIds, changes };
}

function notifyChanges(changes) {
  if (changes.length && Notification.isSupported()) {
    const body = changes.slice(0, 4).map((c) => c.isNew ? `${c.name}: ${t('notify.new')} (${c.after ?? '—'} ${c.grade ?? ''})` : `${c.name}: ${c.before ?? '—'} → ${c.after ?? '—'} (${c.grade ?? ''})`).join('\n');
    const n = new Notification({ title: t('notify.changedTitle'), body });
    n.on('click', () => showWindow());
    n.show();
  }
}

// ---------------------------------------------------------------- HoYoLAB
async function syncHoyolab({ silent = false } = {}) {
  const st = await hoyo.status();
  if (!st.connected) {
    if (st.reason) {
      // Network or page problem: keep the session, just report it.
      store.hoyolab = { ...store.hoyolab, lastError: { t: new Date().toISOString(), msg: st.reason } };
      saveStore();
      throw new Error(st.reason);
    }
    const msg = t('hoyo.sessionClosed');
    store.hoyolab = { ...store.hoyolab, connected: false, lastError: { t: new Date().toISOString(), msg } };
    saveStore();
    throw new Error(msg);
  }
  let fetched;
  try { fetched = await hoyo.fetchAll(st, (p) => send('hoyo:progress', p)); }
  catch (e) {
    store.hoyolab = { ...store.hoyolab, lastError: { t: new Date().toISOString(), msg: t('hoyo.replied', e.message) } };
    saveStore();
    throw new Error(t('hoyo.replied', e.message));
  }
  const { owned, details } = fetched;
  const known = new Set(engine.agents.map((a) => a.id));
  const now = new Date().toISOString();
  const changes = [], unknown = [];
  let synced = 0;
  for (const det of details) {
    let parsed;
    try { parsed = HP.parseDetail(det, { locale, lang: store.settings.lang }); } catch (e) { console.error('hoyolab parse', e); continue; }
    const { input, guide, meta } = parsed;
    if (!known.has(input.agentId)) { unknown.push(meta.name || input.agentId); continue; }
    synced++;
    store.guides[input.agentId] = guide;
    applySupportGuides([input.agentId]);
    const prev = store.builds[input.agentId];
    if (prev?.input?.preferredBuildType) input.preferredBuildType = prev.input.preferredBuildType;
    if (input.wEngineId && !engine.wEngines.some((w) => w.id === input.wEngineId)) input.wEngineId = null;
    meta.panelKey = discKey(input); // the panel numbers belong to exactly this build
    meta.panelAt = now;
    store.hoyoMeta[input.agentId] = meta;
    const changed = !prev || prev.source !== 'hoyolab' || discKey(prev.input) !== discKey(input);
    if (!changed) continue;
    let score = null, grade = null;
    try { const r = engine.evaluate(input); score = r.composite.score; grade = r.composite.rating.grade; } catch { /* ignore */ }
    if (prev && Object.keys(input.discs).length === 0 && Object.keys(prev.input?.discs || {}).length) continue; // never wipe a build with an empty one
    changes.push({ agentId: input.agentId, name: engine.agents.find((a) => a.id === input.agentId)?.name, before: prev?.lastScore ?? null, after: score, grade, isNew: !prev });
    store.builds[input.agentId] = { source: 'hoyolab', input, updatedAt: now, lastScore: score, lastGrade: grade };
    recordHistory(input.agentId, score, grade, 'hoyolab', now);
  }
  try {
    const ic = await hoyo.icons(st);
    const pick = (o) => Object.fromEntries(Object.entries(o || {}).map(([id, v]) => [id, v?.square_avatar || null]));
    store.icons = { buddy: pick(ic?.buddy_icon), avatar: pick(ic?.avatar_icon) };
  } catch (e) { console.error('icon_info', e.message); }
  store.hoyolab = { connected: true, uid: st.uid, region: st.region, nickname: st.nickname, level: st.level, lastSync: now, lastError: null };
  await hoyo.flush();

  saveStore();
  if (silent) notifyChanges(changes.filter((c) => !c.isNew));
  return { status: store.hoyolab, owned, synced, unknown, changes, icons: store.icons };
}

// ---------------------------------------------------------------- auto-refresh
/**
 * The automatic HoYoLAB read. When it fails, the window still gets the new state: a closed session must not
 * leave the sidebar showing "connected" with an old battery while the dailies page says to connect.
 */
function autoSyncHoyolab() {
  return syncHoyolab({ silent: true }).then((result) => send('hoyo:auto', result), (error) => {
    send('hoyo:auto', { status: store.hoyolab, changes: [] });
    send('notes:update', notesPayload());
    throw error;
  });
}
let refreshTimer = null;
let refreshStatus = { enabled: false };
function scheduleRefresh() {
  clearTimeout(refreshTimer);
  const ar = store.autoRefresh;
  if (!ar?.enabled || (!store.uid && !store.hoyolab?.connected)) {
    refreshStatus = { enabled: false };
    send('refresh:status', refreshStatus);
    return;
  }
  const ttl = store.showcases[store.uid]?.ttl || 0;
  const ms = Math.max((Number(ar.minutes) || 10) * 60_000, ttl * 1000, 5 * 60_000);
  refreshStatus = { enabled: true, nextAt: Date.now() + ms };
  send('refresh:status', refreshStatus);
  refreshTimer = setTimeout(async () => {
    const refreshes = [];
    if (store.hoyolab?.connected) refreshes.push(autoSyncHoyolab());
    if (store.uid) {
      refreshes.push(fetchEnka(store.uid, { silent: true }).then((result) => {
        if (!result.stale) send('enka:auto', result);
      }));
    }
    for (const result of await Promise.allSettled(refreshes)) {
      if (result.status === 'rejected') send('refresh:error', String(result.reason?.message || result.reason));
    }
    scheduleRefresh();
  }, ms);
}

// ---------------------------------------------------------------- capture mode
let capture = { active: false, clipTimer: null, clipSig: null, watcher: null, seen: new Set(), busy: Promise.resolve() };

function imageSig(img) {
  const s = img.getSize();
  const small = img.resize({ width: 48, quality: 'good' }).toBitmap();
  return `${s.width}x${s.height}:` + crypto.createHash('md5').update(small).digest('hex');
}

function nativeToRGBA(img) {
  const { width, height } = img.getSize();
  const bgra = img.toBitmap();
  const data = Buffer.allocUnsafe(bgra.length);
  for (let i = 0; i < bgra.length; i += 4) { data[i] = bgra[i + 2]; data[i + 1] = bgra[i + 1]; data[i + 2] = bgra[i]; data[i + 3] = 255; }
  return { width, height, data };
}

const pendingCaptures = [];

function publishCapture(result) {
  if (windowUiReady) {
    send('capture:result', result);
    return;
  }
  // Keep recent hotkey reads during a tray-only startup without loading the UI.
  pendingCaptures.push(result);
  if (pendingCaptures.length > 24) pendingCaptures.shift();
}

function queueOcr(img, origin) {
  capture.busy = capture.busy.then(async () => {
    send('capture:busy', { origin });
    try {
      const r = await ocr.recognizeRGBA(nativeToRGBA(img), { matchSet, matchAgent, lang: L() });
      r.origin = origin;
      const { width: W, height: H } = img.getSize();
      if (r.region) {
        const pad = Math.round(W * 0.012);
        const x = Math.max(0, Math.round(r.region.x0) - pad), y = Math.max(0, Math.round(r.region.y0) - pad);
        const rect = { x, y, width: Math.min(W - x, Math.round(r.region.x1 - r.region.x0) + pad * 2), height: Math.min(H - y, Math.round(r.region.y1 - r.region.y0) + pad * 2) };
        r.thumb = img.crop(rect).resize({ width: Math.min(420, rect.width) }).toDataURL();
      } else {
        r.thumb = img.resize({ width: 360 }).toDataURL();
      }
      if (!r.ok) {
        // Keep the last failed captures so a misread can be diagnosed (10 at most, 30 days at most).
        try {
          const dir = failedShotsDir();
          fs.mkdirSync(dir, { recursive: true });
          const f = path.join(dir, `fallo-${new Date().toISOString().replace(/[:.]/g, '-')}.png`);
          fs.writeFileSync(f, img.toPNG());
          pruneFailedShots();
          r.savedTo = f;
        } catch { /* best effort */ }
      }
      publishCapture(r);
      if (origin === 'atajo' && !win?.isFocused() && Notification.isSupported()) {
        let body = r.error;
        if (r.ok && r.kind === 'agent') {
          const agent = engine.agents.find((item) => item.id === r.agentId);
          body = t('ocr.agentNotify', agent?.name || r.agentId);
        } else if (r.ok) {
          body = t('ocr.readNotify', r.slot.replace('Drive', ''), setName(r.disc.set));
        }
        new Notification({ title: APP_NAME, body, silent: true }).show();
      }
    } catch (e) {
      publishCapture({ ok: false, error: t('ocr.failed', e.message || e), origin });
    }
  });
  return capture.busy;
}

function startCapture() {
  stopCapture();
  capture.active = true;
  if (store.capture.clipboard) {
    const first = clipboard.readImage();
    capture.clipSig = first.isEmpty() ? null : imageSig(first);
    capture.clipTimer = setInterval(() => {
      const img = clipboard.readImage();
      if (img.isEmpty()) return;
      const sig = imageSig(img);
      if (sig === capture.clipSig) return;
      capture.clipSig = sig;
      queueOcr(img, 'portapapeles');
    }, 700);
  }
  if (store.capture.folder && store.capture.folderPath && fs.existsSync(store.capture.folderPath)) {
    const dir = store.capture.folderPath;
    capture.seen = new Set(fs.readdirSync(dir));
    const pending = new Map();
    capture.watcher = fs.watch(dir, (ev, name) => {
      if (!name || !/\.(png|jpe?g|bmp)$/i.test(name) || capture.seen.has(name)) return;
      clearTimeout(pending.get(name));
      pending.set(name, setTimeout(async () => {
        const f = path.join(dir, name);
        try {
          // wait until the file stops growing
          let size = -1;
          for (let i = 0; i < 10; i++) { const s = fs.statSync(f).size; if (s > 0 && s === size) break; size = s; await new Promise((r) => setTimeout(r, 150)); }
          capture.seen.add(name);
          const img = nativeImage.createFromPath(f);
          if (!img.isEmpty()) queueOcr(img, name);
        } catch { /* file vanished */ }
      }, 350));
    });
  }
  send('capture:status', { active: true, clipboard: !!capture.clipTimer, folder: !!capture.watcher, folderPath: store.capture.folderPath });
}

function stopCapture() {
  clearInterval(capture.clipTimer); capture.clipTimer = null;
  try { capture.watcher?.close(); } catch { /* noop */ }
  capture.watcher = null;
  capture.active = false;
  send('capture:status', { active: false });
}

// ---------------------------------------------------------------- game data updates
let dataUpdating = null;
function dataStatus() {
  const m = (() => { try { return JSON.parse(fs.readFileSync(path.join(cacheDir(), 'manifest.json'), 'utf8')); } catch { return {}; } })();
  return { checkedAt: m.checkedAt || null, updatedAt: m.updatedAt || null, lastError: store.dataError || null, busy: !!dataUpdating };
}
function runDataUpdate({ manual = false } = {}) {
  if (dataUpdating) return dataUpdating;
  send('data:status', { ...dataStatus(), busy: true });
  dataUpdating = (async () => {
    try {
      const res = await updater.update({
        bundledDir: DATA, cacheDir: cacheDir(), fetch: net.fetch, lang: L(),
        onProgress: (p) => send('data:progress', p),
        validate: async (loader) => {
          const e = await createEngine(loader, { extraEquipmentIds: updater.equipmentIds([path.join(app.getPath('userData'), 'data-staging'), cacheDir(), DATA]) });
          const sample = Object.values(store.builds).find((b) => Object.keys(b.input?.discs || {}).length === 6);
          if (sample) e.evaluate(sample.input);
          return { agents: e.agents, wEngines: e.wEngines, discSetNames: e.discSetNames };
        },
      });
      store.dataError = null;
      if (res.changed) {
        await initEngine();
        if (res.newAgents?.length) {
          const ids = engine.agents.filter((a) => res.newAgents.includes(a.name)).map((a) => a.id);
          store.dataNew = { ids: [...new Set([...(store.dataNew?.ids || []), ...ids])], at: new Date().toISOString() };
        }
        send('data:updated', res);
        if (res.newAgents?.length && store.hoyolab?.connected) {
          try { send('hoyo:auto', await syncHoyolab({ silent: true })); } catch (e) { console.error('post-update sync', e.message); }
        }
      }
      saveStore();
      return res;
    } catch (e) {
      const msg = e.status === 403 || e.status === 429 ? t('data.rateLimited') : /fetch|ERR_|ENOTFOUND|network/i.test(String(e.message)) ? t('data.offline') : t('data.failed', e.message);
      store.dataError = { t: new Date().toISOString(), msg };
      saveStore();
      if (manual) throw new Error(msg);
      return { error: msg };
    } finally {
      dataUpdating = null;
      send('data:status', dataStatus());
    }
  })();
  return dataUpdating;
}

// ---------------------------------------------------------------- global hotkey
let hotkeyActive = null;
async function captureScreenUnderCursor() {
  const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const size = { width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor) };
  const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: size });
  const src = sources.find((s) => s.display_id === String(d.id)) || sources[0];
  if (!src || src.thumbnail.isEmpty()) throw new Error(t('capture.screenFail'));
  return src.thumbnail;
}
function registerHotkey() {
  if (hotkeyActive) { try { globalShortcut.unregister(hotkeyActive); } catch { /* noop */ } hotkeyActive = null; }
  const { hotkey, hotkeyEnabled } = store.capture;
  if (!hotkeyEnabled || !hotkey) return { ok: true, active: null };
  let ok = false;
  try {
    ok = globalShortcut.register(hotkey, async () => {
      try { queueOcr(await captureScreenUnderCursor(), 'atajo'); }
      catch (e) { publishCapture({ ok: false, error: e.message, origin: 'atajo' }); }
    });
  } catch { ok = false; }
  hotkeyActive = ok ? hotkey : null;
  return { ok, active: hotkeyActive };
}

// ---------------------------------------------------------------- plan for agents you do not have yet
const planCache = new Map();
/** Best main stat per slot and substat priority for an agent, from the scoring weights. */
function agentPlan(agentId) {
  const key = `${agentId}|${engineGen}`;
  if (planCache.has(key)) return planCache.get(key);
  const out = Planner.agentPlan(engine, agentId);
  planCache.set(key, out);
  return out;
}
/** Plan + the HoYoLAB plan (sets, W-Engines, team) when HoYoLAB shares it for an agent you do not own. */
// Agentes nuevos opens right away with what the game data has; the official guide comes from HoYoLAB after, and is
// kept 3 days so going back to an agent does not wait again.
const PLAN_GUIDE_MS = 3 * 86400e3;
function agentPlanQuick(agentId) {
  const c = store.planGuides[agentId];
  const connected = !!store.hoyolab?.connected;
  return {
    ...agentPlan(agentId), guide: c?.guide || null, guideAt: c?.at || null,
    guideDue: connected && (!c || Date.now() - c.at > PLAN_GUIDE_MS),
    guideError: !connected ? t('notes.notConnected') : c && !c.guide ? t('plan.noGuide') : null,
  };
}
async function agentPlanGuide(agentId) {
  if (!store.hoyolab?.connected) return { guide: null, guideError: t('notes.notConnected') };
  let guide = null;
  try {
    const det = await hoyo.guideDetail({ uid: store.hoyolab.uid, region: store.hoyolab.region }, agentId);
    const g = det ? HP.parseDetail(det, { locale, lang: store.settings.lang }).guide : null;
    if (g && (g.sets?.length || g.weapons?.length)) guide = g;
  } catch (e) {
    console.error('plan guide', e.retcode, e.message);
    return { guide: store.planGuides[agentId]?.guide || null, guideError: t('plan.noGuide') }; // not kept: tried again next time
  }
  store.planGuides[agentId] = { at: Date.now(), guide };
  if (!store.guides?.[agentId]) applySupportGuides([agentId]); // a new agent's score can follow it right away
  saveStore();
  return { guide, guideError: guide ? null : t('plan.noGuide') };
}
function plannerList() {
  const owned = new Set([...Object.keys(store.builds || {}), ...Object.keys(store.hoyoMeta || {})]);
  const fresh = new Set(store.dataNew?.ids || []);
  return engine.agents.filter((a) => !owned.has(a.id)).map((a) => ({ ...a, isNew: fresh.has(a.id) }))
    .sort((a, b) => (b.isNew - a.isNew) || Number(b.id) - Number(a.id));
}

// ---------------------------------------------------------------- real-time notes (battery, dailies)
// FIRST_AWAIT: fetchNotes, fetchSignals, runCheckin and runCodes keep their running promise in a "busy" slot that
// their finally clears. Each body starts with `await null` so that the slot is set before the body can finish:
// without it, a body that returned before its first await (not connected) ran its finally first, and the slot
// then kept that finished promise for good, so later calls silently did nothing until the app restarted.
let notesTimer = null;
let notesBusy = null;
const fmtTime = (ms) => new Date(ms).toLocaleTimeString(L() === 'en' ? 'en-US' : 'es-CR', { hour: 'numeric', minute: '2-digit' });

function notesPayload() {
  const st = store.notesState || {};
  return { notes: store.notes, connected: !!store.hoyolab?.connected, disabled: !!st.disabled, lastError: st.lastError || null, busy: !!notesBusy };
}

/** Reads the notes from HoYoLAB. Never throws: errors are kept in notesState and sent to the window. */
function fetchNotes({ reason = 'poll' } = {}) {
  if (notesBusy) return notesBusy;
  notesBusy = (async () => {
    await null; // FIRST_AWAIT (see the note above notesTimer)
    send('notes:update', { ...notesPayload(), busy: true });
    const ns = store.notesState;
    try {
      if (!store.hoyolab?.connected) { ns.lastError = { t: Date.now(), msg: t('notes.notConnected') }; return notesPayload(); }
      const st = { uid: store.hoyolab.uid, region: store.hoyolab.region };
      if (!st.uid || !st.region) {
        const s2 = await hoyo.status();
        if (!s2.connected) { ns.lastError = { t: Date.now(), msg: s2.reason || t('hoyo.sessionClosed') }; return notesPayload(); }
        Object.assign(st, { uid: s2.uid, region: s2.region });
      }
      const raw = await hoyo.notes(st);
      const n = N.parseNotes(raw);
      store.notes = n;
      ns.disabled = false; ns.lastError = null;
      // The person spent battery below the alert level: the next time it gets there is a new alert.
      if (n.battery && n.battery.current < batteryLevel()) ns.batteryNotified = false;
      updateTray();
      return notesPayload();
    } catch (e) {
      if (e.retcode === 10102) { ns.disabled = true; ns.lastError = { t: Date.now(), msg: t('notes.disabled') }; }
      else if (e.retcode === 10001 || e.retcode === -100) { ns.lastError = { t: Date.now(), msg: t('hoyo.expired') }; }
      else ns.lastError = { t: Date.now(), msg: t('hoyo.replied', e.message) };
      console.error('notes', reason, e.retcode, e.message);
      return notesPayload();
    } finally {
      saveStore();
      notesBusy = null;
      send('notes:update', notesPayload());
      checkAlerts();
    }
  })();
  return notesBusy;
}

function scheduleNotes() {
  clearTimeout(notesTimer);
  if (!store.hoyolab?.connected) return;
  const mins = store.notesState?.disabled ? 60 : 15;
  notesTimer = setTimeout(async () => { await fetchNotes(); scheduleNotes(); }, mins * 60_000);
}

const batteryLevel = () => Math.max(1, Math.min(240, Math.round(Number(store.settings.battery?.at) || 220)));

const notifyLog = []; // read by the test scripts (ZZZ_DEVSCRIPT) only
function notify(title, body, view = 'dailies') {
  if (process.env.ZZZ_DEVSCRIPT) notifyLog.push({ title, body, at: Date.now() });
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body });
  n.on('click', async () => {
    const window = await showWindow(view === 'checkin' ? 'dailies' : view);
    if (view === 'checkin' && window && !window.isDestroyed()) hoyo.openCheckinPage(window);
  });
  n.show();
}

let alertTimer = null;
let alertBusy = false;
let lastAlertFetch = 0;
/** Alerts confirm with fresh notes, but never ask HoYoLAB more than once every 10 minutes (e.g. when offline). */
async function alertFetch(reason) {
  if (Date.now() - lastAlertFetch < 10 * 60_000) return;
  lastAlertFetch = Date.now();
  await fetchNotes({ reason });
}
/** Runs every minute and when new notes arrive. */
async function checkAlerts() {
  if (alertBusy) return;
  alertBusy = true;
  try {
    const n = store.notes; const ns = store.notesState; const set = store.settings;
    // Battery alert, predicted from the last read (it refills 1 point every 6 minutes).
    if (set.battery?.notify && n?.battery && !ns.batteryNotified) {
      const level = batteryLevel();
      if (Date.now() >= N.batteryReachesAt(n, level)) {
        if (Date.now() - n.fetchedAt > 3 * 60_000) await alertFetch('battery'); // confirm with fresh data
        const m = store.notes;
        const now = N.batteryAt(m);
        if (now != null && now >= level && !ns.batteryNotified) {
          ns.batteryNotified = true; saveStore();
          const full = now >= m.battery.max;
          notify(t('notes.batteryTitle', now, m.battery.max), full ? t('notes.batteryBodyFull') : t('notes.batteryBody', fmtTime(m.fetchedAt + m.battery.restore * 1000)));
        }
      }
    }
    // Daily engagement reminder at the chosen time, once per game day.
    if (set.reminder?.enabled && store.hoyolab?.connected) {
      const [hh, mm] = String(set.reminder.time || '21:00').split(':').map(Number);
      const d = new Date();
      const due = d.getHours() > hh || (d.getHours() === hh && d.getMinutes() >= (mm || 0));
      const day = N.gameDayKey(store.hoyolab.region);
      if (due && ns.reminderDay !== day) {
        if (!store.notes || Date.now() - store.notes.fetchedAt > 3 * 60_000) await alertFetch('reminder');
        const m = store.notes;
        if (m?.engagement && Date.now() - m.fetchedAt < 10 * 60_000) {
          ns.reminderDay = day; saveStore();
          if (m.engagement.current < m.engagement.max) {
            const extra = [];
            if (set.dailies?.scratchVideo && m.scratch === false) extra.push(t('notes.scratch'));
            if (set.dailies?.scratchVideo && m.video === 'closed') extra.push(t('notes.video'));
            notify(t('notes.reminderTitle'), t('notes.reminderBody', m.engagement.current, m.engagement.max) + (extra.length ? t('notes.alsoPending', extra.join(', ')) : ''));
          }
        }
      }
    }
    // Weekly reminder: the evening before the weekly reset (or in its last 3 hours), once per week.
    if (set.weekly?.enabled && store.hoyolab?.connected && n?.weekly) {
      const w = n.weekly;
      const resetAt = Math.min(...[w.ridu?.resetAt, w.bounty?.resetAt].filter(Boolean));
      if (isFinite(resetAt) && resetAt > Date.now() && resetAt - Date.now() <= 24 * 3600_000) {
        const [hh, mm] = String(set.weekly.time || '21:00').split(':').map(Number);
        const d = new Date();
        const due = d.getHours() > hh || (d.getHours() === hh && d.getMinutes() >= (mm || 0)) || resetAt - Date.now() <= 3 * 3600_000;
        const key = new Date(resetAt).toISOString().slice(0, 13);
        if (due && ns.weeklyKey !== key) {
          if (Date.now() - n.fetchedAt > 3 * 60_000) await alertFetch('weekly');
          const m = store.notes?.weekly || {};
          const todo = [];
          if (m.ridu && m.ridu.current < m.ridu.max) todo.push(t('wk.ridu', m.ridu.current, m.ridu.max));
          if (m.bounty && m.bounty.current < m.bounty.total) todo.push(t('wk.bounty', m.bounty.current, m.bounty.total));
          ns.weeklyKey = key; saveStore();
          if (todo.length) notify(resetAt - Date.now() <= 3 * 3600_000 ? t('wk.titleSoon') : t('wk.title'), t('wk.body', todo.join(', ')));
        }
      }
    }
    if (set.challenges?.enabled !== false && store.hoyolab?.connected) await checkChallengeAlert();
    if (checkinDue()) runCheckin({ auto: true });
    if (codesDue()) runCodes({ auto: true });
    checkSignalAlerts();
  } catch (e) { console.error('alerts', e); }
  finally { alertBusy = false; }
}

// Shiyu Defense and Deadly Assault, before each period ends: a reminder if this period is not done yet, or its result
// is below the previous period's. HoYoLAB gives the end as server time; prod_gf_us is UTC-5, eu UTC+1, Asia UTC+8.
const SERVER_UTC = { prod_gf_us: -5, prod_gf_eu: 1, prod_gf_jp: 8, prod_gf_sg: 8 };
const serverToUtc = (ms) => (ms == null ? null : ms - (SERVER_UTC[store.hoyolab?.region] ?? -5) * 3600e3);
let chAlertFetchAt = 0;
const chResult = (c) => (c?.kind === 'shiyu' ? (c.summary?.score ?? c.summary?.maxFloor ?? null) : c?.summary?.score ?? null);
async function checkChallengeAlert() {
  const ns = store.notesState; ns.chAlert = ns.chAlert || {};
  const set = store.settings.challenges || {};
  const days = clampInt(set.days, 1, 3, 2);
  const [hh, mm] = String(set.time || '21:00').split(':').map(Number);
  const now = Date.now(); const d = new Date();
  const timeOk = d.getHours() > hh || (d.getHours() === hh && d.getMinutes() >= (mm || 0));
  const uid = store.hoyolab.uid;
  const inWindow = (cur) => ['shiyu', 'assault'].filter((k) => {
    const end = serverToUtc(cur?.[k]?.end);
    return end && end > now && now >= end - days * 86400e3 && (timeOk || end - now <= 6 * 3600e3) && ns.chAlert[k] !== `${uid}:${end}`;
  });
  let cur = store.challenges.cur?.uid === uid ? store.challenges.cur : null;
  // What the periods are (and when they end) comes from the last read: read again twice a day at most, and right
  // before reminding so the reminder is about the latest result.
  const stale = !cur || now - cur.at > 12 * 3600e3 || ['shiyu', 'assault'].some((k) => cur[k]?.end && serverToUtc(cur[k].end) <= now);
  if ((stale || (inWindow(cur).length && now - cur.at > 3600e3)) && now - chAlertFetchAt >= 30 * 60e3) {
    chAlertFetchAt = now;
    cur = await getChallenges({ force: true });
    if (cur.errors?.all || cur.uid !== uid) return;
  }
  const due = inWindow(cur);
  if (!due.length) return;
  const prev = await getChallenges({ previous: true });
  const lines = [];
  for (const k of due) {
    const c = cur[k]; const p = prev?.uid === uid ? prev[k] : null;
    const end = serverToUtc(c.end);
    ns.chAlert[k] = `${uid}:${end}`;
    if (cur.errors?.[k]) continue; // private Battle Chronicle or an error: nothing to say
    const when = new Date(end).toLocaleString(L() === 'en' ? 'en-US' : 'es-CR', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
    const now1 = chResult(c), was = chResult(p);
    const name = t(`chal.${k}`);
    if (!c.hasData) lines.push(t('chal.notDone', name, when));
    else if (now1 != null && was != null && p?.hasData && now1 < was) lines.push(t(k === 'shiyu' && c.summary?.score == null ? 'chal.belowFloor' : 'chal.below', name, now1, was, when));
  }
  saveStore();
  if (lines.length) notify(t('chal.title'), lines.join(' '));
}

// ---------------------------------------------------------------- Signal Search records (official HoYoLAB tool)
const clampInt = (v, lo, hi, dflt) => { const n = Math.round(Number(v)); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt; };
let signalsBusy = null;
let signalsTimer = null;
const SIGNALS_EVERY = 60 * 60_000; // the official records run about an hour behind
function signalsPayload() {
  const sg = store.signals || {};
  return {
    connected: !!store.hoyolab?.connected, busy: !!signalsBusy, lastError: sg.lastError || null, fetchedAt: sg.fetchedAt || null,
    player: store.hoyolab?.connected ? { nickname: store.hoyolab.nickname || '', uid: store.hoyolab.uid || '', level: store.hoyolab.level || null } : null,
    settings: store.settings.signals,
    view: G.analyze(sg, { includeMono: !!store.settings.signals?.includeMono }),
  };
}
function sendSignals() { send('signals:update', signalsPayload()); }
const chName = (key) => t(`sg.ch.${key}`);

/** Reads the official Signal Search tool. Never throws: errors are kept in signals.lastError. */
function fetchSignals({ reason = 'poll' } = {}) {
  if (signalsBusy) return signalsBusy;
  signalsBusy = (async () => {
    await null; // FIRST_AWAIT (see the note above notesTimer)
    send('signals:update', { ...signalsPayload(), busy: true });
    const sg = store.signals;
    try {
      if (!store.hoyolab?.connected) { sg.lastError = { t: Date.now(), msg: t('notes.notConnected') }; return signalsPayload(); }
      const st = { uid: store.hoyolab.uid, region: store.hoyolab.region };
      if (!st.uid || !st.region) {
        const s2 = await hoyo.status();
        if (!s2.connected) { sg.lastError = { t: Date.now(), msg: s2.reason || t('hoyo.sessionClosed') }; return signalsPayload(); }
        Object.assign(st, { uid: s2.uid, region: s2.region });
      }
      // Another account: start a separate history instead of mixing them.
      if (sg.uid && sg.uid !== st.uid) Object.assign(sg, { snapshot: null, records: [], histDone: {}, poolTotals: {}, alerts: {}, savings: [] });
      const gap = () => new Promise((r) => setTimeout(r, 250));
      const index = await hoyo.gachaIndex(st);
      const cur = {};
      for (const c of G.CHANNELS) { cur[c.num] = await hoyo.gachaCurrent(st, c.num); await gap(); }
      const pre = G.normalize({ index, cur: {}, hist: {} });
      // Past versions do not change, so each is read once; the most recent one is read again (late records).
      const done = { ...sg.histDone };
      for (const [key, ch] of Object.entries(pre.snapshot.channels)) { const past = (ch.vers || []).find((v) => v !== pre.snapshot.curVer); if (past) delete done[`${key}:${past}`]; }
      const missing = G.missingHistory(pre.snapshot, done);
      const hist = {};
      for (const [n, vers] of Object.entries(missing)) {
        hist[n] = [];
        for (let i = 0; i < vers.length; i += 8) { hist[n].push(await hoyo.gachaHistory(st, n, vers.slice(i, i + 8))); await gap(); }
      }
      const { snapshot, records } = G.normalize({ index, cur, hist });
      const first = !sg.snapshot;
      const merged = G.mergeRecords(sg.records, records);
      Object.assign(sg, { uid: st.uid, snapshot, records: merged.records, fetchedAt: Date.now(), lastError: null, savings: G.addSavingsPoint(sg.savings, snapshot) });
      for (const [n, vers] of Object.entries(missing)) for (const v of vers) sg.histDone[`${G.BY_NUM[n].key}:${v}`] = true;
      // Pulls seen when each live channel was first read: later reads tell whether the person is pulling on it.
      const live = new Set();
      for (const p of snapshot.pools) {
        if (p.state !== 'live' || !G.BY_KEY[p.ch].limited) continue;
        const k = `${p.ch}:${p.start || p.ver}`; live.add(k);
        if (!(k in sg.poolTotals)) sg.poolTotals[k] = snapshot.channels[p.ch]?.total ?? 0;
      }
      for (const k of Object.keys(sg.poolTotals)) if (!live.has(k)) delete sg.poolTotals[k];
      if (!first && merged.added.length) { notifyNewSignals(merged.added); sendNewSignals(merged.added); }
      return signalsPayload();
    } catch (e) {
      if (e.retcode === 10001 || e.retcode === -100) sg.lastError = { t: Date.now(), msg: t('hoyo.expired') };
      else sg.lastError = { t: Date.now(), msg: t('hoyo.replied', e.message) };
      console.error('signals', reason, e.retcode, e.message);
      return signalsPayload();
    } finally {
      saveStore();
      signalsBusy = null;
      sendSignals();
      checkSignalAlerts();
    }
  })();
  return signalsBusy;
}
function scheduleSignals() {
  clearTimeout(signalsTimer);
  if (!store.hoyolab?.connected) return;
  signalsTimer = setTimeout(async () => { await fetchSignals(); scheduleSignals(); }, SIGNALS_EVERY);
}

const itemName = (r) => {
  if (r.kind === 'agent') return engine?.agents?.find((a) => String(a.id) === String(r.id))?.name || r.name || r.id;
  if (r.kind === 'wengine') return engine?.wEngines?.find((w) => String(w.id) === String(r.id))?.name || r.name || r.id;
  return r.name || r.id;
};
/** The window plays a short animation for each new S-Rank (when the person has it on). */
function sendNewSignals(added) {
  if (store.settings.signals?.animateNew === false) return;
  const view = G.analyze(store.signals);
  const marks = Object.fromEntries((view?.channels || []).map((c) => [c.key, c.marks]));
  send('signals:new', added.slice(-5).map((r) => ({ ch: r.ch, id: r.id, kind: r.kind, name: r.name, rarity: r.rarity, pity: r.pity, sort: r.sort, time: r.time, mark: marks[r.ch]?.[r.sort] || null })));
}
function notifyNewSignals(added) {
  if (!store.settings.signals?.notifyNew) return;
  const view = G.analyze(store.signals);
  const marks = Object.fromEntries((view?.channels || []).map((c) => [c.key, c.marks]));
  const line = (r) => {
    const m = marks[r.ch]?.[r.sort];
    const tail = m === 'lost' ? t('sg.n.lost') : m === 'won' ? t('sg.n.won') : m === 'sure' ? t('sg.n.sure') : '';
    return t('sg.n.body', chName(r.ch), r.pity ?? '?') + tail;
  };
  if (added.length <= 3) for (const r of added) notify(t('sg.n.title', itemName(r)), line(r), 'signals');
  else notify(t('sg.n.many', added.length), added.slice(-3).map((r) => itemName(r)).join(', '), 'signals');
}
/** Pity close to the guaranteed S, and a channel about to end without its featured signal. */
function checkSignalAlerts() {
  const cfg = store.settings.signals || {}; const sg = store.signals;
  if (!sg?.snapshot || !store.hoyolab?.connected) return;
  const view = G.analyze(sg);
  if (!view) return;
  let changed = false;
  for (const c of view.channels) {
    if (cfg.notifyPity && c.total && c.pity > 0 && c.maxLeft > 0 && c.maxLeft <= (cfg.pityAt || 10)) {
      const k = `pity:${c.key}:${c.records[0]?.sort || 0}`;
      if (!sg.alerts[k]) {
        sg.alerts[k] = Date.now(); changed = true;
        notify(t('sg.p.title', chName(c.key)), t('sg.p.body', c.maxLeft) + (c.guaranteed ? t('sg.p.sure') : ''), 'signals');
      }
    }
    if (!cfg.notifyEnd || !c.limited) continue;
    for (const p of c.pools) {
      if (p.state !== 'live' || p.got || p.endsIn == null || p.endsIn > (cfg.endDays || 3) * 86400_000) continue;
      const pk = `${p.ch}:${p.start || p.ver}`;
      const pulled = (sg.snapshot.channels[p.ch]?.total ?? 0) > (sg.poolTotals[pk] ?? Infinity) || c.records.some((r) => r.time && p.start && r.time >= p.start);
      const k = `end:${pk}`;
      if (!pulled || sg.alerts[k]) continue;
      sg.alerts[k] = Date.now(); changed = true;
      const names = p.featured.map((f) => itemName(f)).join(', ');
      const days = Math.max(1, Math.ceil(p.endsIn / 86400_000));
      notify(t('sg.e.title', names, days), t('sg.e.body', c.plan.toUp, c.plan.have), 'signals');
    }
  }
  // forget alerts older than 120 days
  for (const [k, at] of Object.entries(sg.alerts)) if (Date.now() - at > 120 * 86400_000) { delete sg.alerts[k]; changed = true; }
  if (changed) saveStore();
}
async function exportSignals(format) {
  const rows = G.exportRows(store.signals);
  if (!rows.length) throw new Error(t('sg.x.empty'));
  const named = rows.map((r) => ({ ...r, channel: chName(r.channel), name: itemName(r), featured: r.featured == null ? '' : r.featured ? t('sg.x.yes') : t('sg.x.no') }));
  const day = new Date().toISOString().slice(0, 10);
  const isCsv = format !== 'json';
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), `ZZZ-senales-${day}.${isCsv ? 'csv' : 'json'}`), filters: [isCsv ? { name: 'CSV', extensions: ['csv'] } : { name: 'JSON', extensions: ['json'] }] });
  if (r.canceled || !r.filePath) return null;
  const headers = { channel: t('sg.x.channel'), version: t('sg.x.version'), date: t('sg.x.date'), name: t('sg.x.name'), kind: t('sg.x.kind'), pity: t('sg.x.pity'), featured: t('sg.x.featured'), pullNumber: t('sg.x.pull'), id: 'ID' };
  const body = isCsv ? '\ufeff' + G.toCSV(named, headers)
    : JSON.stringify({ app: 'zzz-score', kind: 'signal-search', exportedAt: new Date().toISOString(), totals: store.signals.snapshot?.totals || null, records: rows }, null, 1);
  fs.writeFileSync(r.filePath, body, 'utf8');
  return r.filePath;
}

// ---------------------------------------------------------------- HoYoLAB daily check-in (auto-claim)
const checkinDay = (t = Date.now()) => new Date(t + 8 * 3600_000).toISOString().slice(0, 10); // resets 00:00 UTC+8
let checkinBusy = null;
function checkinPayload() { return { ...store.checkin, today: checkinDay(), connected: !!store.hoyolab?.connected, settings: store.settings.checkin }; }
function rewardOf(home, idx) {
  const a = home?.awards?.[idx];
  return a ? { name: a.name, count: Number(a.cnt) || 1, icon: a.icon || null } : null;
}
/**
 * Sign out of HoYoLAB on this PC: deletes the whole session (HoYoLAB and the code-redemption page) and what
 * the app read with it. Used by "Desconectar" and, when the setting is on, by quitting the app.
 */
async function disconnectHoyolab({ forgetFirst = false } = {}) {
  const forget = () => {
    store.hoyolab = { connected: false };
    store.notes = null; store.notesState = {}; store.checkin = {}; store.challenges = {}; store.planGuides = {}; clearTimeout(notesTimer); clearTimeout(signalsTimer);
    // The Signal Search history stays on this PC (it is the person's own copy); it is replaced if another account signs in.
    store.signals.lastError = null;
    saveStore();
  };
  // On quit the app may be cut short: save "signed out" before deleting the session (the next start finishes it).
  if (forgetFirst) forget();
  await hoyo.logout();
  if (!forgetFirst) forget();
}

/** Reads the check-in state and, when asked, claims today's reward. Never throws. */
function runCheckin({ auto = false, claim = auto } = {}) {
  if (checkinBusy) return checkinBusy;
  checkinBusy = (async () => {
    await null; // FIRST_AWAIT (see the note above notesTimer)
    const c = store.checkin;
    try {
      if (!store.hoyolab?.connected) return checkinPayload(); // inside the try: the finally frees the slot
      c.lastTry = Date.now();
      let { info, home } = await hoyo.checkinInfo();
      const day = checkinDay();
      if (claim && !info.is_sign && !(c.captcha && c.day === day)) {
        const r = await hoyo.checkinClaim();
        if (r.captcha) {
          Object.assign(c, { day, captcha: true });
          notify(t('ci.captchaTitle'), t('ci.captchaBody'), 'checkin');
        } else {
          ({ info, home } = await hoyo.checkinInfo());
          const reward = rewardOf(home, Number(info.total_sign_day) - 1);
          if (!r.already && store.settings.checkin?.notify) notify(t('ci.claimedTitle'), t('ci.claimedBody', reward ? `${reward.name} ×${reward.count}` : '', info.total_sign_day), 'dailies');
          c.captcha = false;
        }
      }
      const signed = !!info.is_sign;
      Object.assign(c, {
        day, signed, totalDays: Number(info.total_sign_day) || 0, missed: Number(info.sign_cnt_missed) || 0,
        reward: rewardOf(home, signed ? Number(info.total_sign_day) - 1 : Number(info.total_sign_day)),
        month: home?.month ?? null, lastError: null, checkedAt: Date.now(),
      });
    } catch (e) {
      c.lastError = e.retcode === 10001 || e.retcode === -100 ? t('hoyo.expired') : t('hoyo.replied', e.message);
      console.error('checkin', e.retcode, e.message);
    } finally {
      saveStore();
      checkinBusy = null;
      send('checkin:update', checkinPayload());
    }
    return checkinPayload();
  })();
  return checkinBusy;
}
function checkinDue() {
  const c = store.checkin;
  if (!store.hoyolab?.connected || !store.settings.checkin?.auto) return false;
  if (c.day === checkinDay() && (c.signed || c.captcha)) return false;
  return !c.lastTry || Date.now() - c.lastTry > 60 * 60_000; // on failure, retry at most every hour
}

// ---------------------------------------------------------------- redemption codes
const CODES_EVERY = 3 * 3600_000; // community list check
const CODE_GAP = 6000; // HoYoverse asks for a few seconds between two redemptions
let codesBusy = null;
let codesProgress = null;
async function codesPayload() {
  const c = store.codes;
  return {
    settings: store.settings.codes, connected: !!store.hoyolab?.connected, signedIn: store.hoyolab?.connected ? await hoyo.redeemSignedIn() : false,
    log: (c.log || []).slice(0, 15), lastCheck: c.lastCheck || null, lastError: c.lastError || null, needsLogin: !!c.needsLogin,
    pausedUntil: c.pausedUntil && c.pausedUntil > Date.now() ? c.pausedUntil : null, busy: !!codesBusy, progress: codesProgress,
  };
}
async function sendCodes() { send('codes:update', await codesPayload()); }
function codesDue() {
  const c = store.codes;
  if (codesBusy || !store.hoyolab?.connected || !store.settings.codes?.auto) return false;
  if (c.pausedUntil && Date.now() < c.pausedUntil) return false;
  return !c.lastCheck || Date.now() - c.lastCheck > CODES_EVERY;
}
/**
 * Redeems the given codes, or (auto) the community list's codes not tried yet. One at a time, with a pause
 * between them. Stops at the first answer that needs the person: sign-in or a verification. Never throws.
 */
function runCodes({ auto = false, codes = null } = {}) {
  if (codesBusy) return codesBusy;
  codesBusy = (async () => {
    await null; // FIRST_AWAIT (see the note above notesTimer)
    const c = store.codes;
    c.device = c.device || crypto.randomUUID();
    const results = [];
    try {
      if (!store.hoyolab?.connected) throw new Error(t('notes.notConnected'));
      let list;
      if (auto) {
        c.lastCheck = Date.now();
        list = CODES.pickNew(await CODES.fetchList((u, o) => net.fetch(u, o), `ZZZ-Proxy-Desk/${app.getVersion()}`), c.tried);
      } else list = (codes || []).map((code) => ({ code, rewards: '' }));
      const st = { uid: store.hoyolab.uid, region: store.hoyolab.region };
      for (let i = 0; i < list.length; i++) {
        const { code, rewards } = list[i];
        codesProgress = { done: i, total: list.length, code };
        sendCodes();
        if (i > 0) await new Promise((r) => setTimeout(r, CODE_GAP));
        let ans = await hoyo.redeemCode(st, code, c.device).catch((e) => ({ retcode: -1, message: e.message }));
        let result = CODES.classify(ans);
        if (result === 'cooldown') { await new Promise((r) => setTimeout(r, CODE_GAP * 2)); ans = await hoyo.redeemCode(st, code, c.device).catch((e) => ({ retcode: -1, message: e.message })); result = CODES.classify(ans); }
        const entry = { code, result, msg: ans.message || '', rewards, at: Date.now(), auto };
        results.push(entry);
        c.log = [entry, ...(c.log || [])].slice(0, 40);
        c.tried[code] = { at: entry.at, result };
        if (result === 'login' || result === 'noaccount') {
          c.needsLogin = true;
          if (auto) notify(t('codes.loginTitle'), t('codes.loginBody'), 'settings');
          break;
        }
        if (result === 'verify') {
          c.pausedUntil = Date.now() + 24 * 3600_000;
          notify(t('codes.verifyTitle'), t('codes.verifyBody'), 'settings');
          break;
        }
        if (result === 'network') break;
        c.needsLogin = false;
      }
      const ok = results.filter((r) => r.result === 'ok');
      if (ok.length && store.settings.codes?.notify) notify(t('codes.okTitle', ok.length), t('codes.okBody', ok.map((r) => r.code).join(', ')), 'settings');
      c.lastError = null;
    } catch (e) {
      c.lastError = String(e.message || e).slice(0, 200);
      console.error('codes', e.message);
    } finally {
      codesProgress = null;
      saveStore();
      codesBusy = null;
      sendCodes();
    }
    return { results, ...(await codesPayload()) };
  })();
  return codesBusy;
}

// ---------------------------------------------------------------- Shiyu Defense / Deadly Assault
const CH = require('./challenges');
async function getChallenges({ previous = false, force = false } = {}) {
  const k = previous ? 'prev' : 'cur';
  const uid = store.hoyolab?.uid;
  const cached = store.challenges[k];
  if (!force && cached?.uid === uid && Date.now() - cached.at < 30 * 60_000) return cached;
  if (!store.hoyolab?.connected) return { at: Date.now(), shiyu: null, assault: null, errors: { all: t('notes.notConnected') } };
  const st = { uid: store.hoyolab.uid, region: store.hoyolab.region };
  const why = (e) => (e.retcode === 10102 ? t('ch.private') : e.retcode === 10001 || e.retcode === -100 ? t('hoyo.expired') : t('hoyo.replied', e.message));
  const errors = {};
  const [sh, as] = await Promise.all([
    hoyo.shiyu(st, previous).then(CH.parseShiyu).catch((e) => { errors.shiyu = why(e); return null; }),
    hoyo.assault(st, previous).then(CH.parseAssault).catch((e) => { errors.assault = why(e); return null; }),
  ]);
  const out = { uid, at: Date.now(), shiyu: sh, assault: as, errors };
  if (store.hoyolab?.connected && store.hoyolab.uid === uid) {
    store.challenges[k] = out;
    saveStore();
  }
  return out;
}

// ---------------------------------------------------------------- tray, close behaviour, start with Windows
let tray = null;
let quitting = false;
const startHidden = process.argv.includes('--hidden');

// ---------------------------------------------------------------- new version notice
// Asks GitHub's public API for the releases of the public repository (no account, no token); nothing is
// downloaded. A Windows notification goes out once per new version; Inicio keeps the notice until the person
// updates or skips that version.
let updateFetch = (url, opts) => net.fetch(url, opts);
let updateBusy = null;
const updateState = () => UPD.status({ current: app.getVersion(), latest: store.updates.latest, skip: store.settings.updates?.skip, enabled: store.settings.updates?.check !== false, checkedAt: store.updates.checkedAt || null, error: store.updates.error || null });
function checkUpdates({ manual = false } = {}) {
  if (!manual && store.settings.updates?.check === false) return Promise.resolve(updateState());
  if (updateBusy) return updateBusy;
  updateBusy = (async () => {
    try {
      const r = await updateFetch(UPD.RELEASES_URL, { headers: { 'User-Agent': `ZZZ-Proxy-Desk/${app.getVersion()}`, Accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const text = await r.text();
      if (text.length > 4_000_000) throw new Error('answer too big');
      const json = JSON.parse(text);
      store.updates = { ...store.updates, checkedAt: Date.now(), latest: UPD.pickLatest(json, 'pc'), error: null };
    } catch (e) {
      store.updates = { ...store.updates, checkedAt: Date.now(), error: 'network' };
      console.error('update check', e.message);
    }
    const st = updateState();
    if (st.newer && !st.skipped && st.enabled && store.updates.notified !== st.latest.version) {
      store.updates.notified = st.latest.version;
      notify(t('upd.notifyTitle', st.latest.version), t('upd.notifyBody'), 'home');
    }
    saveStore();
    send('update:status', st);
    return st;
  })().finally(() => { updateBusy = null; });
  return updateBusy;
}
let updateTimer = null;
function scheduleUpdates() {
  clearInterval(updateTimer);
  setTimeout(() => checkUpdates(), 20_000);
  // Every 30 minutes, check if 6 hours passed (also catches up after the PC slept).
  updateTimer = setInterval(() => { if (UPD.due(store.updates.checkedAt)) checkUpdates(); }, 30 * 60_000);
}

async function showWindow(view = null) {
  if (quitting) return null;
  if (view) {
    if (windowUiReady) send('nav', view);
    else queuedView = view;
  }
  if (!windowOpening && (!win || win.isDestroyed())) {
    windowOpening = createWindow().finally(() => { windowOpening = null; });
  }
  try {
    if (windowOpening) await windowOpening;
  } catch (error) {
    console.error('open window', error.message);
    win?.destroy();
    return null;
  }
  if (quitting || !win || win.isDestroyed()) return null;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
  return win;
}
function trayIcon() {
  // tray.png (16 px) and tray@2x.png (32 px, picked on high-DPI screens) are drawn for small sizes.
  const img = nativeImage.createFromPath(path.join(ROOT, 'build', 'tray.png'));
  return img.isEmpty() ? nativeImage.createEmpty() : img;
}
function updateTray() {
  const want = store.settings.closeAction === 'tray' || store.settings.startWithWindows;
  if (!want) { if (tray) { tray.destroy(); tray = null; } return; }
  if (!tray) {
    tray = new Tray(trayIcon());
    tray.on('click', () => showWindow());
  }
  const n = store.notes;
  const cur = n?.battery ? N.batteryAt(n) : null;
  const batt = cur != null ? t('tray.battery', cur, n.battery.max) : null;
  tray.setToolTip(batt ? `${APP_NAME}\n${batt}` : APP_NAME);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: t('tray.open'), click: () => showWindow() },
    { label: t('tray.dailies') + (batt ? ` (${batt})` : ''), click: () => showWindow('dailies') },
    { type: 'separator' },
    { label: t('tray.quit'), click: () => { quitting = true; app.quit(); } },
  ]));
}
function applyLoginItem() {
  if (process.platform !== 'win32') return;
  // The portable build runs from a temp copy; register the real .exe so Windows finds it at login.
  const exe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
  try {
    if (store.settings.startWithWindows) app.setLoginItemSettings({ openAtLogin: true, path: exe, args: ['--hidden'] });
    else app.setLoginItemSettings({ openAtLogin: false, path: exe, args: ['--hidden'] });
  } catch (e) { console.error('login item', e.message); }
}


// ---------------------------------------------------------------- local-network server
let lan = null;
let phonePairs = null;
let challengeRefresh = null;

function refreshPhoneChallenges() {
  if (!store.hoyolab?.connected) return Promise.resolve();
  if (!challengeRefresh) {
    challengeRefresh = Promise.allSettled([getChallenges(), getChallenges({ previous: true })])
      .finally(() => { challengeRefresh = null; });
  }
  return challengeRefresh;
}

const phonePairsPath = () => path.join(app.getPath('userData'), 'paired-phones.bin');

function readPhonePairs() {
  if (phonePairs) return phonePairs;
  if (!safeStorage.isEncryptionAvailable()) return [];
  try {
    const rows = JSON.parse(safeStorage.decryptString(fs.readFileSync(phonePairsPath())));
    phonePairs = Array.isArray(rows) ? rows : [];
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('read paired phones', error.message);
    phonePairs = [];
  }
  return phonePairs;
}

function savePhonePairs(rows) {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('pair storage unavailable');
  const file = phonePairsPath();
  const temp = `${file}.${crypto.randomUUID()}.tmp`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try {
    fs.writeFileSync(temp, safeStorage.encryptString(JSON.stringify(rows)), { flag: 'wx', flush: true });
    fs.renameSync(temp, file);
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
  phonePairs = rows;
}

function startPhoneServer() {
  return ensureLanServer().start(8765);
}

function ensureLanServer() {
  if (!lan) lan = createLanServer({ transfer, onRejected: ({ ip }) => console.warn('transfer: wrong code from', ip) });
  return lan;
}

/** provisional.json as the PC has it (cache → bundled), plus the icons it downloaded, as data URLs (≤ 900 KB in all). */
function provisionalForPhone() {
  let prov = null;
  for (const d of [cacheDir(), DATA]) { try { prov = JSON.parse(fs.readFileSync(path.join(d, 'assets/data/provisional.json'), 'utf8')); break; } catch { /* next */ } }
  if (!prov || (!Object.keys(prov.agents || {}).length && !Object.keys(prov.wengines || {}).length)) return null;
  const icons = {};
  let total = 0;
  for (const it of prov.icons || []) {
    // The phone shows small portraits only: thumbnails and W-Engine icons.
    if (icons[it.rel] || !/^assets\/data\/images\/(agents\/thumbs|wengines)\//.test(it.rel)) continue;
    let buf;
    try { buf = fs.readFileSync(path.join(cacheDir(), it.rel)); } catch { continue; }
    if (buf.length > 300 * 1024) { // a big thumbnail goes smaller (the phone keeps it in its own storage)
      try { const img = nativeImage.createFromBuffer(buf); buf = img.isEmpty() ? buf : img.resize({ width: 240, quality: 'best' }).toPNG(); } catch { /* as it is */ }
    }
    if (buf.length > 300 * 1024 || total + buf.length > 900 * 1024) continue;
    const webp = buf.slice(0, 4).toString('latin1') === 'RIFF';
    icons[it.rel] = `data:image/${webp ? 'webp' : 'png'};base64,${buf.toString('base64')}`;
    total += buf.length;
  }
  return { agents: prov.agents || {}, wengines: prov.wengines || {}, icons };
}

// ---------------------------------------------------------------- send builds to the Android app
// A scanned QR can authorize subsequent downloads from the same PC (see transfer.js).
const transfer = createTransfer({
  getPairs: readPhonePairs,
  savePairs: savePhonePairs,
  exportBuilds: () => JSON.stringify({
    app: 'zzz-score', v: 1, at: new Date().toISOString(),
    builds: Object.entries(store.builds).map(([agentId, b]) => ({ agentId, source: b.source, updatedAt: b.updatedAt, input: b.input })),
    // Signal Search records, so the phone can show them too (it has no HoYoLAB session of its own)
    signals: store.signals?.snapshot ? { snapshot: store.signals.snapshot, records: store.signals.records, savings: store.signals.savings || [], player: store.hoyolab?.connected ? { nickname: store.hoyolab.nickname || '', uid: store.hoyolab.uid || '' } : null } : null,
    pcPlayer: store.hoyolab?.connected ? { name: store.hoyolab.nickname || '', uid: store.hoyolab.uid || '' } : null,
    // The official HoYoLAB guide of each agent you have, for "Comparar guías" on the phone (only what it shows)
    guides: Object.fromEntries(Object.entries(store.guides || {}).filter(([id, g]) => g && store.builds[id]).map(([id, g]) => [id, {
      planName: typeof g.planName === 'string' ? g.planName.slice(0, 80) : null,
      weapons: (g.weapons || []).map((w) => ({ id: w.id, name: w.name, rank: w.rank })),
      sets: (g.sets || []).map((x) => ({ set: x.set, name: x.name, need: x.need })),
      mains: (g.mains || []).map((m) => ({ slot: m.slot, wanted: m.wanted })),
      subs: (g.subs || []).map((x) => ({ type: x.type, name: x.name })),
      targets: (g.targets || []).map((x) => ({ name: x.name, goal: x.goal, percent: x.percent === true, key: HP.PANEL_ID[x.id] || null })),
    }])),
    // For the phone's reminders: the last battery read, the server region (HoYoLAB times are server time) and the
    // PC's reminder settings as a starting point.
    notes: store.hoyolab?.connected && store.notes?.battery ? {
      battery: { current: store.notes.battery.current, max: store.notes.battery.max, restore: store.notes.battery.restore }, fetchedAt: store.notes.fetchedAt,
      // For the phone's Inicio ("Hoy"): the PC's last read; the phone resets what a new day or week resets.
      engagement: store.notes.engagement || null, scratch: store.notes.scratch ?? null, video: store.notes.video || null,
      ridu: store.notes.weekly?.ridu ? { current: store.notes.weekly.ridu.current, max: store.notes.weekly.ridu.max, resetAt: store.notes.weekly.ridu.resetAt || null } : null,
    } : null,
    checkin: store.hoyolab?.connected && store.checkin?.day ? { day: store.checkin.day, signed: !!store.checkin.signed } : null,
    region: store.hoyolab?.connected ? store.hoyolab.region || null : null,
    // Agents/W-Engines the game data does not have yet (provisional.json) and their icons, so the phone can show and
    // score them before its own app update brings them.
    provisional: provisionalForPhone(),
    // Only whether HoYoLAB is connected here (nothing of the session): HoYoLAB keeps one web session at a time, so
    // the phone warns before signing in on its own and closing this one.
    hoyoConnected: !!store.hoyolab?.connected,
    challengeUid: store.hoyolab?.connected ? store.hoyolab.uid : null,
    challenges: store.hoyolab?.connected ? Object.fromEntries(
      Object.entries(store.challenges).filter(([, value]) => value?.uid === store.hoyolab.uid)
    ) : null,
  }),
  onEnd: (state, info) => {
    if (!transfer.hasPairs) lan?.stop();
    const device = info.ua ? transferDevice(info.ua) : '';
    send('transfer:status', { state, count: info.count || 0, device });
    if (state === 'done') notify(t('xfer.notifyTitle'), t('xfer.notifyBody', info.count || 0, device), 'settings');
  },
});
function transferDevice(ua) {
  const m = /^ZZZScore-Android\/[\w.]+ \(([\w .-]{1,40})\)/.exec(ua);
  return m ? m[1] : '';
}
async function transferStart() {
  transfer.cancel();
  const count = Object.keys(store.builds).length;
  if (!count && !store.signals?.snapshot && !store.hoyolab?.connected) return { error: 'empty' };
  // A fresh listener for every code re-checks that no other program took the port on one of the PC's
  // addresses since the last start (1.15.1). Paired phones find the new port on their next sync.
  lan?.stop();
  try { await startPhoneServer(); } catch (e) { return { error: 'server', detail: e.message }; }
  await refreshProfile(0);
  lan.refresh();
  const net = networkAddresses();
  if (!net.allowed.length) {
    if (!transfer.hasPairs) lan.stop();
    return { error: net.excluded.some((x) => x.reason === 'public') ? 'public' : 'nonet', ifaces: net.excluded.map((x) => x.iface) };
  }
  // Refresh Challenges while the phone scans: the export is built only when the phone asks, so the QR
  // does not have to wait for HoYoLAB.
  refreshPhoneChallenges();
  const { text, expires } = transfer.start(net.allowed.map((a) => `${a.address}:${lan.port}`));
  const qr = await QRCode.toDataURL(text, { margin: 1, width: 260, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } });
  return { qr, expires, count, port: lan.port, addresses: net.allowed.map(({ address, iface, tailscale }) => ({ address, iface, tailscale })) };
}

// ---------------------------------------------------------------- IPC
function registerIpc() {
  ipcMain.on('ui:ready', (event) => {
    if (!win || event.sender !== win.webContents) return;
    windowUiReady = true;
    if (queuedView) {
      send('nav', queuedView);
      queuedView = null;
    }
    send('refresh:status', refreshStatus);
    for (const result of pendingCaptures.splice(0)) send('capture:result', result);
  });
  ipcMain.handle('init', async () => ({
    agents: engine.agents, wEngines: engine.wEngines, discSetNames: engine.discSetNames, discSetIcons: engine.discSetIcons, constants: engine.constants,
    locale, store: { uid: store.uid, autoRefresh: store.autoRefresh, capture: store.capture, capturesDraft: store.capturesDraft, hoyolab: store.hoyolab, icons: store.icons, hotkeyActive, settings: store.settings, shareArt: store.shareArt },
    showcase: showcaseView(),
    notes: notesPayload(), checkin: checkinPayload(), signals: signalsPayload(), platform: process.platform,
    builds: Object.keys(store.builds).map((agentId) => summarize(agentId)).filter(Boolean),
    bangboo: bangbooData,
    assetOverrides, dataStatus: dataStatus(),
    version: app.getVersion(),
    update: updateState(),
  }));
  ipcMain.handle('update:get', async () => updateState());
  ipcMain.handle('update:check', async () => checkUpdates({ manual: true }));
  ipcMain.handle('update:skip', async (_e, version) => {
    store.settings.updates = { ...store.settings.updates, skip: UPD.isVersion(version) ? version : '' };
    saveStore();
    const st = updateState();
    send('update:status', st);
    return st;
  });
  ipcMain.handle('enka:fetch', async (_e, uid) => {
    const r = await fetchEnka(uid);
    scheduleRefresh();
    return r;
  });
  ipcMain.handle('showcase:clear', () => clearShowcase());
  ipcMain.handle('showcase:mine', async (_e, { uid, on }) => setMine(uid, !!on));
  ipcMain.handle('showcase:build', async (_e, { uid, agentId }) => {
    if (!/^\d{6,12}$/.test(uid) || !/^\d+$/.test(agentId)) return null;
    const build = store.showcases[uid]?.builds[agentId];
    return build ? summarize(agentId, { ...build, source: 'enka' }, false) : null;
  });
  ipcMain.handle('builds:list', async () => Object.keys(store.builds).map((agentId) => summarize(agentId)).filter(Boolean));
  ipcMain.handle('evaluate', async (_e, input) => engine.evaluate(input));
  ipcMain.handle('stats:with', async (_e, { input, flags }) => engine.statsWith(input, flags));
  ipcMain.handle('build:save', async (_e, { input, source }) => {
    const r = engine.evaluate(input);
    store.builds[input.agentId] = { source, input, updatedAt: new Date().toISOString(), lastScore: r.composite.score, lastGrade: r.composite.rating.grade };
    recordHistory(input.agentId, r.composite.score, r.composite.rating.grade, source);
    saveStore();
    return summarize(input.agentId);
  });
  ipcMain.handle('build:setPref', async (_e, { agentId, preferredBuildType }) => {
    const b = store.builds[agentId]; if (!b) return null;
    b.input.preferredBuildType = preferredBuildType || undefined;
    saveStore();
    return summarize(agentId);
  });
  ipcMain.handle('build:delete', async (_e, agentId) => { delete store.builds[agentId]; saveStore(); return true; });
  // Every build read from HoYoLAB, at once (a clean list). The next sync, by hand or a rescan, brings them back.
  // "Por qué se recomienda": what a W-Engine or set does, and the score your build would get with that W-Engine.
  ipcMain.handle('why:info', async (_e, { kind, id }) => (dataLoad && ['w', 's'].includes(kind) ? WHY.info(dataLoad, kind, id) : null));
  ipcMain.handle('why:score', async (_e, { agentId, wEngineId }) => {
    const b = store.builds[String(agentId)];
    if (!b || !/^\d{4,7}$/.test(String(wEngineId)) || !engine.wEngines.some((w) => String(w.id) === String(wEngineId))) return null;
    try { const r = engine.evaluate({ ...b.input, wEngineId: String(wEngineId), wEngineRefinement: String(b.input.wEngineId) === String(wEngineId) ? b.input.wEngineRefinement : 1 }); return { score: r.composite.score, grade: r.composite.rating.grade }; } catch { return null; }
  });
  ipcMain.handle('builds:deleteHoyolab', async () => {
    let n = 0;
    for (const [id, b] of Object.entries(store.builds)) if (b.source === 'hoyolab') { delete store.builds[id]; n++; }
    saveStore();
    return n;
  });
  ipcMain.handle('settings:set', async (_e, patch) => {
    if (patch.uid !== undefined) store.uid = String(patch.uid).trim();
    if (patch.autoRefresh) store.autoRefresh = { ...store.autoRefresh, ...patch.autoRefresh };
    if (patch.capture) store.capture = { ...store.capture, ...patch.capture };
    if (patch.capturesDraft !== undefined) store.capturesDraft = patch.capturesDraft;
    if (patch.shareArt && typeof patch.shareArt === 'object') {
      const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);
      for (const [id, v] of Object.entries(patch.shareArt)) {
        if (!/^\d{1,8}$/.test(id)) continue;
        if (!v) delete store.shareArt[id];
        else store.shareArt[id] = { use: !!v.use, x: num(v.x, 0, 1, 0.5), y: num(v.y, 0, 1, 0.3), z: num(v.z, 1, 4, 1) };
      }
    }
    if (patch.settings) {
      const prev = store.settings, p = patch.settings;
      store.settings = { ...prev, ...p, battery: { ...prev.battery, ...p.battery }, reminder: { ...prev.reminder, ...p.reminder }, dailies: { ...prev.dailies, ...p.dailies }, statsView: { ...prev.statsView, ...p.statsView }, checkin: { ...prev.checkin, ...p.checkin }, codes: { ...prev.codes, ...p.codes }, weekly: { ...prev.weekly, ...p.weekly }, challenges: { ...prev.challenges, ...p.challenges }, signals: { ...prev.signals, ...p.signals }, builds: { ...prev.builds, ...p.builds }, share: { ...prev.share, ...p.share }, updates: { ...prev.updates, ...p.updates }, guides: { ...prev.guides, ...p.guides }, look: { ...prev.look, ...p.look } };
      if (p.builds) { const b = store.settings.builds; if (!['s', 'm', 'l'].includes(b.size)) b.size = 'm'; if (!['score', 'name', 'recent'].includes(b.sort)) b.sort = 'score'; }
      if (p.share) { const sh = store.settings.share; if (!['hidden', 'partial', 'full'].includes(sh.uid)) sh.uid = 'hidden'; for (const k of ['nick', 'profile', 'weapon', 'stats', 'discs', 'date']) sh[k] = sh[k] !== false; }
      if (p.signals) { store.settings.signals.pityAt = clampInt(store.settings.signals.pityAt, 1, 89, 10); store.settings.signals.endDays = clampInt(store.settings.signals.endDays, 1, 14, 3); }
      if (p.signals) {
        const sg = store.settings.signals;
        if (!['grid', 'list'].includes(sg.histView)) sg.histView = 'grid';
        if (!['new', 'old', 'pityLow', 'pityHigh'].includes(sg.histSort)) sg.histSort = 'new';
        sg.animateNew = sg.animateNew !== false;
        // "Tu año" filters
        sg.yrPity = sg.yrPity !== false;
        if (!(sg.yrCh === 'all' || /^[A-Z_]{3,30}$/.test(String(sg.yrCh || '')))) sg.yrCh = 'all';
        if (!['all', 'agent', 'wengine'].includes(sg.yrType)) sg.yrType = 'all';
        sg.yrGuess = sg.yrGuess !== false;
        sg.yrHide = Array.isArray(sg.yrHide) ? [...new Set(sg.yrHide.filter((k) => ['cover', 'extremes', 'fifty', 'streak', 'months', 'versus', 'coll'].includes(k)))].slice(0, 6) : [];
      }
      // Look (1.23): colour theme and animations.
      if (p.look) { const l = store.settings.look; if (!['neon', 'fire', 'ice', 'electric', 'ether', 'physical', 'auto'].includes(l.theme)) l.theme = 'neon'; l.motion = l.motion !== false; for (const k of Object.keys(l)) if (!['theme', 'motion'].includes(k)) delete l[k]; }
      if ('newsSeen' in p) store.settings.newsSeen = UPD.isVersion(p.newsSeen) ? p.newsSeen : '';
      if ('startDelay' in p) store.settings.startDelay = clampInt(p.startDelay, 0, 240, 0);
      if ('signOutOnQuit' in p) store.settings.signOutOnQuit = p.signOutOnQuit === true;
      if (p.guides) { const g = store.settings.guides; g.official = g.official !== false; g.prydwen = g.prydwen === true; }
      if (p.updates) {
        const u = store.settings.updates;
        u.check = u.check !== false;
        if (!UPD.isVersion(u.skip)) u.skip = '';
        if (u.check && !prev.updates?.check) setTimeout(() => checkUpdates(), 500);
        setTimeout(() => send('update:status', updateState()), 50);
      }
      if (p.signals && 'includeMono' in p.signals) setTimeout(sendSignals, 50);
      if (p.codes?.auto && !prev.codes?.auto) { store.codes.pausedUntil = 0; setTimeout(() => runCodes({ auto: true }), 800); }
      if (p.weekly?.time && p.weekly.time !== prev.weekly?.time) store.notesState.weeklyKey = null;
      if (p.challenges) {
        const c = store.settings.challenges;
        c.enabled = c.enabled !== false; c.days = clampInt(c.days, 1, 3, 2);
        if (!/^\d{2}:\d{2}$/.test(String(c.time || ''))) c.time = '21:00';
        if (p.challenges.days !== undefined || p.challenges.time !== undefined) store.notesState.chAlert = {};
      }
      if (p.checkin?.auto) setTimeout(() => runCheckin({ auto: true }), 800);
      // Changing the level counts as having seen the battery: alert next time it climbs to the new level.
      if (p.battery) store.notesState.batteryNotified = !!(store.notes?.battery && N.batteryAt(store.notes) >= batteryLevel());
      if (p.reminder?.time && p.reminder.time !== prev.reminder?.time) store.notesState.reminderDay = null;
      if ('startWithWindows' in p) applyLoginItem();
      if (p.lang && p.lang !== prev.lang) {
        hoyo.setLang(store.settings.lang);
        // Guide texts and skill names come from HoYoLAB in the chosen language.
        if (store.hoyolab?.connected) setTimeout(() => syncHoyolab({ silent: true }).then((r) => send('hoyo:auto', r)).catch((e) => console.error('lang resync', e.message)), 300);
      }
      updateTray();
      setTimeout(checkAlerts, 500);
    }
    saveStore();
    if (patch.autoRefresh || patch.uid !== undefined) scheduleRefresh();
    if (patch.capture && capture.active) startCapture();
    if (patch.capture && ('hotkey' in patch.capture || 'hotkeyEnabled' in patch.capture)) return registerHotkey();
    return true;
  });
  ipcMain.handle('farm:compute', async () => Planner.computeFarm(engine, Object.entries(store.builds)));
  ipcMain.handle('data:update', async () => runDataUpdate({ manual: true }));
  // An agent picture as data, so the window can find the head in it (see artHeadSafe in app.js). Only agent pictures
  // of the app's own data folders.
  ipcMain.handle('art:data', async (_e, src) => {
    let file;
    try { file = path.resolve(fileURLToPath(String(src))); } catch { return null; }
    const roots = [DATA, cacheDir()].map((d) => path.resolve(d, 'assets/data/images/agents') + path.sep);
    const same = (a, b) => (process.platform === 'win32' ? a.toLowerCase().startsWith(b.toLowerCase()) : a.startsWith(b));
    if (!roots.some((r) => same(file, r)) || !/\.(webp|png)$/i.test(file)) return null;
    try {
      const buf = await fs.promises.readFile(file);
      if (buf.length > 6 * 1024 * 1024) return null;
      const webp = buf.slice(0, 4).toString('latin1') === 'RIFF';
      return `data:image/${webp ? 'webp' : 'png'};base64,${buf.toString('base64')}`;
    } catch { return null; }
  });
  ipcMain.handle('capture:buffer', async (_e, { data, name }) => {
    const img = nativeImage.createFromBuffer(Buffer.from(data));
    if (img.isEmpty()) throw new Error(t('capture.badImage'));
    queueOcr(img, name || '');
    return true;
  });
  ipcMain.handle('capture:screenNow', async () => { queueOcr(await captureScreenUnderCursor(), 'atajo'); return true; });
  ipcMain.handle('hoyo:login', async (_e, opts) => {
    const st = await hoyo.openLogin(win, (s) => send('hoyo:connected', s));
    if (st.connected) {
      store.hoyolab = { ...store.hoyolab, ...st, connected: true };
      // The notice shown before signing in lets the person choose the automatic check-in; applied only once connected.
      if (typeof opts?.checkin === 'boolean') store.settings.checkin = { ...store.settings.checkin, auto: opts.checkin };
      saveStore();
      scheduleRefresh();
      fetchNotes({ reason: 'login' }); scheduleNotes();
      setTimeout(() => runCheckin({ auto: !!store.settings.checkin?.auto }), 3000);
      setTimeout(() => { fetchSignals({ reason: 'login' }); scheduleSignals(); }, 6000);
    }
    return st;
  });
  ipcMain.handle('hoyo:sync', async () => { const r = await syncHoyolab(); scheduleRefresh(); fetchNotes({ reason: 'sync' }); scheduleNotes(); fetchSignals({ reason: 'sync' }); scheduleSignals(); return r; });
  ipcMain.handle('hoyo:logout', async () => {
    await disconnectHoyolab();
    updateTray(); scheduleRefresh(); sendSignals();
    return true;
  });
  ipcMain.handle('hoyo:calc', async (_e, agentId) => {
    const meta = store.hoyoMeta?.[agentId];
    if (!meta) throw new Error(t('hoyo.syncFirst'));
    const st = await hoyo.status();
    if (!st.connected) throw new Error(t('hoyo.expired'));
    const data = await hoyo.calc(st, HP.calcBody(meta, agentId));
    return HP.parseCalc(data);
  });
  ipcMain.handle('capture:start', async () => { startCapture(); return true; });
  ipcMain.handle('capture:stop', async () => { stopCapture(); return true; });
  ipcMain.handle('capture:pickFolder', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'], defaultPath: store.capture.folderPath });
    if (r.canceled || !r.filePaths[0]) return null;
    store.capture.folderPath = r.filePaths[0]; saveStore();
    if (capture.active) startCapture();
    return store.capture.folderPath;
  });
  ipcMain.handle('capture:openFiles', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'], filters: [{ name: t('capture.images'), extensions: ['png', 'jpg', 'jpeg', 'bmp'] }] });
    if (r.canceled) return 0;
    for (const f of r.filePaths) { const img = nativeImage.createFromPath(f); if (!img.isEmpty()) queueOcr(img, path.basename(f)); }
    return r.filePaths.length;
  });
  ipcMain.handle('capture:files', async (_e, paths) => {
    // Only pictures on this computer (no network paths), at most 50 at a time.
    const list = (Array.isArray(paths) ? paths : []).filter((f) => isLocalImagePath(f)).slice(0, 50);
    for (const f of list) { const img = nativeImage.createFromPath(f); if (!img.isEmpty()) queueOcr(img, path.basename(f)); }
    return true;
  });
  ipcMain.handle('share:capture', async (_e, rect) => {
    const img = await win.webContents.capturePage(rect);
    return img.toDataURL();
  });
  ipcMain.handle('share:save', async (_e, { dataUrl, name }) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('pictures'), `${name || 'build'}.png`), filters: [{ name: 'PNG', extensions: ['png'] }] });
    if (r.canceled || !r.filePath) return null;
    fs.writeFileSync(r.filePath, nativeImage.createFromDataURL(dataUrl).toPNG());
    return r.filePath;
  });
  // Own picture for an agent's share card: picked from the PC, kept in userData/share-art/<agentId>.<ext>.
  // PNG and JPEG are decoded, shrunk to at most 2400 px and saved as JPEG (no metadata); WebP is kept as is.
  const artDir = () => path.join(app.getPath('userData'), 'share-art');
  const ART_EXT = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  const artFiles = (id) => Object.keys(ART_EXT).map((e) => path.join(artDir(), `${id}.${e}`)).filter((f) => fs.existsSync(f));
  const artUrl = (f) => `data:${ART_EXT[path.extname(f).slice(1)]};base64,${fs.readFileSync(f).toString('base64')}`;
  const okId = (id) => /^\d{1,8}$/.test(String(id));
  ipcMain.handle('share:artGet', async (_e, id) => { if (!okId(id)) return null; const f = artFiles(id)[0]; return f ? artUrl(f) : null; });
  ipcMain.handle('share:artClear', async (_e, id) => { if (!okId(id)) return false; for (const f of artFiles(id)) fs.rmSync(f, { force: true }); return true; });
  ipcMain.handle('share:artPick', async (_e, id) => {
    if (!okId(id)) return null;
    const r = await dialog.showOpenDialog(win, { title: t('share.pickArt'), properties: ['openFile'], filters: [{ name: t('share.images'), extensions: ['png', 'jpg', 'jpeg', 'webp'] }] });
    if (r.canceled || !r.filePaths?.[0]) return null;
    const src = r.filePaths[0];
    if (fs.statSync(src).size > 25 * 1024 * 1024) throw new Error(t('share.artTooBig'));
    const buf = fs.readFileSync(src);
    const kind = buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png'
      : buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff ? 'jpg'
        : buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP' ? 'webp' : null;
    if (!kind) throw new Error(t('share.artBad'));
    let out = buf, ext = kind;
    if (kind !== 'webp') {
      let im = nativeImage.createFromBuffer(buf);
      if (im.isEmpty()) throw new Error(t('share.artBad'));
      const { width, height } = im.getSize();
      if (Math.max(width, height) > 2400) im = im.resize(width >= height ? { width: 2400, quality: 'best' } : { height: 2400, quality: 'best' });
      out = im.toJPEG(92); ext = 'jpg';
    } else if (buf.length > 15 * 1024 * 1024) throw new Error(t('share.artTooBig'));
    fs.mkdirSync(artDir(), { recursive: true });
    for (const f of artFiles(id)) fs.rmSync(f, { force: true });
    const dest = path.join(artDir(), `${id}.${ext}`);
    fs.writeFileSync(dest, out);
    return artUrl(dest);
  });
  // Several images at once (the year summary): one folder prompt, then a PNG per image.
  // ---- "Tu año" as a video (1.23). The page makes the MP4; this side only saves it, after checking it is one.
  ipcMain.handle('video:save', async (_e, bytes, name) => {
    const buf = Buffer.from(bytes instanceof Uint8Array ? bytes : []);
    if (buf.length < 64 || buf.length > 400 * 1024 * 1024 || buf.slice(4, 8).toString('latin1') !== 'ftyp') throw new Error(t('share.badVideo'));
    const safe = String(name || 'ZZZ-video').replace(/[^\w.-]+/g, '_').slice(0, 60) || 'ZZZ-video';
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('videos'), `${safe}.mp4`), filters: [{ name: 'MP4', extensions: ['mp4'] }] });
    if (r.canceled || !r.filePath) return null;
    fs.writeFileSync(r.filePath, buf);
    return r.filePath;
  });
  // Pictures for the video: a hidden window (offscreen, no preload, sandboxed) draws each picture at 1080 px wide,
  // in two halves (a window can't be taller than the screen), which the page puts back together.
  let snapWin = null, snapReady = null, snapIdle = null;
  const snapClose = () => { clearTimeout(snapIdle); snapIdle = null; try { snapWin?.destroy(); } catch { /* gone */ } snapWin = null; snapReady = null; };
  const snapOpen = () => {
    if (snapReady) return snapReady;
    snapWin = new BrowserWindow({ show: false, width: 1080, height: 675, useContentSize: true, frame: false, paintWhenInitiallyHidden: true,
      webPreferences: { offscreen: true, sandbox: true, contextIsolation: true, nodeIntegration: false, zoomFactor: 2, backgroundThrottling: false, spellcheck: false } });
    snapWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    snapWin.webContents.on('will-navigate', (e) => e.preventDefault());
    snapReady = snapWin.loadFile(path.join(ROOT, 'renderer', 'video-frame.html')).then(() => { snapWin.webContents.setZoomFactor(2); });
    snapReady.catch(() => snapClose());
    return snapReady;
  };
  ipcMain.handle('video:snap', async (_e, p) => {
    const html = String(p?.html || '');
    if (html.length > 400000) throw new Error('too big');
    await snapOpen();
    clearTimeout(snapIdle); snapIdle = setTimeout(snapClose, 60000);
    const payload = { html, vars: String(p?.vars || '').slice(0, 4000), cls: String(p?.cls || '').slice(0, 300), lang: p?.lang === 'en' ? 'en' : 'es' };
    await snapWin.webContents.executeJavaScript(`window.yvRender(${JSON.stringify(payload)})`);
    const halves = [];
    for (const half of [0, 1]) {
      await snapWin.webContents.executeJavaScript(`window.yvHalf(${half})`);
      const img = await snapWin.webContents.capturePage();
      halves.push(`data:image/jpeg;base64,${img.toJPEG(92).toString('base64')}`);
    }
    return halves;
  });
  ipcMain.handle('video:snapDone', async () => { snapClose(); return true; });
  // The person's own audio for the video: one file, copied into this app's folder (at most 20 MB), never sent anywhere.
  const AUDIO_EXT = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'opus', 'flac'];
  const audioDir = () => path.join(app.getPath('userData'), 'video-audio');
  const audioFile = () => { try { const f = fs.readdirSync(audioDir()).find((x) => /^audio\.[a-z0-9]+$/.test(x)); return f ? path.join(audioDir(), f) : null; } catch { return null; } };
  const audioMeta = () => { try { return JSON.parse(fs.readFileSync(path.join(audioDir(), 'name.json'), 'utf8')); } catch { return null; } };
  const looksAudio = (b) => b.slice(0, 3).toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || b.slice(4, 8).toString('latin1') === 'ftyp'
    || (b.slice(0, 4).toString('latin1') === 'RIFF' && b.slice(8, 12).toString('latin1') === 'WAVE') || b.slice(0, 4).toString('latin1') === 'OggS' || b.slice(0, 4).toString('latin1') === 'fLaC';
  ipcMain.handle('video:audioInfo', async () => { const f = audioFile(); return f ? { name: String(audioMeta()?.name || path.basename(f)).slice(0, 80), size: fs.statSync(f).size } : null; });
  ipcMain.handle('video:audioPick', async () => {
    const r = await dialog.showOpenDialog(win, { title: t('share.pickAudio'), properties: ['openFile'], filters: [{ name: t('share.audio'), extensions: AUDIO_EXT }] });
    if (r.canceled || !r.filePaths?.[0]) return null;
    const src = r.filePaths[0];
    if (fs.statSync(src).size > 20 * 1024 * 1024) throw new Error(t('share.audioTooBig'));
    const buf = fs.readFileSync(src);
    const ext = path.extname(src).slice(1).toLowerCase();
    if (!AUDIO_EXT.includes(ext) || !looksAudio(buf)) throw new Error(t('share.audioBad'));
    fs.rmSync(audioDir(), { recursive: true, force: true }); fs.mkdirSync(audioDir(), { recursive: true });
    fs.writeFileSync(path.join(audioDir(), `audio.${ext}`), buf);
    fs.writeFileSync(path.join(audioDir(), 'name.json'), JSON.stringify({ name: path.basename(src).slice(0, 80) }));
    return { name: path.basename(src).slice(0, 80), size: buf.length };
  });
  ipcMain.handle('video:audioGet', async () => { const f = audioFile(); return f ? fs.readFileSync(f) : null; });
  ipcMain.handle('video:audioClear', async () => { fs.rmSync(audioDir(), { recursive: true, force: true }); return true; });
  ipcMain.handle('share:saveMany', async (_e, items) => {
    if (!Array.isArray(items) || !items.length || items.length > 12) return null;
    const r = await dialog.showOpenDialog(win, { title: t('share.pickFolder'), defaultPath: app.getPath('pictures'), properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths?.[0]) return null;
    const dir = r.filePaths[0];
    for (const it of items) {
      if (typeof it?.dataUrl !== 'string' || !it.dataUrl.startsWith('data:image/png;base64,')) continue;
      const name = String(it.name || 'imagen').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/^\.+/, '').slice(0, 60) || 'imagen';
      fs.writeFileSync(path.join(dir, `${name}.png`), nativeImage.createFromDataURL(it.dataUrl).toPNG());
    }
    return dir;
  });
  ipcMain.handle('share:copy', async (_e, dataUrl) => {
    const img = nativeImage.createFromDataURL(dataUrl);
    // don't OCR our own share image
    capture.clipSig = imageSig(img);
    clipboard.writeImage(img);
    return true;
  });
  ipcMain.handle('open:external', async (_e, url) => { if (isAllowedExternal(url)) shell.openExternal(url); });

  // ---- "Comparar guías": Prydwen column (rules in prydwen.js). The window parses; this side fetches and keeps.
  ipcMain.handle('prydwen:get', async (_e, agentId) => {
    const id = String(agentId || '');
    const c = store.prydwen;
    const entry = /^\d{1,8}$/.test(id) ? c.agents[id] || null : null;
    return { index: c.index, entry, indexDue: PRY.mayFetch(c, 'index'), entryDue: !entry || PRY.mayFetch(c, entry.slug), manualIn: PRY.manualIn(c, entry ? entry.slug : 'index'), url: entry ? PRY.pageUrl(entry.slug) : PRY.indexUrl() };
  });
  ipcMain.handle('prydwen:wait', async () => ({ ms: prydwenFetcher().waitMs(), gap: PRY.GAP_MS }));
  ipcMain.handle('prydwen:fetch', async (_e, req) => {
    if (!store.settings.guides?.prydwen) throw new Error(t('gc.off'));
    const key = req?.index ? 'index' : String(req?.slug || '');
    if (key !== 'index' && !PRY.SLUG_RE.test(key)) throw new Error('bad page name');
    const mode = ['missing', 'manual'].includes(req?.mode) ? req.mode : 'auto';
    if (!PRY.mayFetch(store.prydwen, key, Date.now(), mode)) return { skipped: true, manualIn: PRY.manualIn(store.prydwen, key) };
    const before = store.prydwen.fetched[key];
    store.prydwen.fetched[key] = Date.now(); saveStore();
    try {
      const html = key === 'index' ? await prydwenFetcher().index() : await prydwenFetcher().agent(key);
      return { html };
    } catch (e) {
      // No answer at all (offline, timeout): it may be tried again right away. An answer with an error waits.
      if (!e.status) { if (before) store.prydwen.fetched[key] = before; else delete store.prydwen.fetched[key]; saveStore(); }
      throw e;
    }
  });
  ipcMain.handle('prydwen:save', async (_e, req) => {
    const c = store.prydwen;
    if (req?.index) {
      const list = PRY.cleanIndex(req.index);
      if (list.length) c.index = { at: Date.now(), list };
    } else {
      const id = String(req?.agentId || ''), slug = String(req?.slug || '');
      if (!/^\d{1,8}$/.test(id) || !PRY.SLUG_RE.test(slug)) throw new Error('bad agent');
      const data = PRY.cleanAgent(req.data);
      if (data) c.agents[id] = { at: Date.now(), slug, data };
      else if (req.none) c.agents[id] = { at: Date.now(), slug, data: null };
    }
    saveStore();
    return { index: c.index, entry: c.agents[String(req?.agentId || '')] || null };
  });
  ipcMain.handle('activity:get', async () => ({ entries: activity.list(), summary: activity.summary(), live }));
  ipcMain.handle('activity:clear', async () => { activity.clear(); return true; });
  ipcMain.handle('mydata:info', async () => dataInfo());
  ipcMain.handle('mydata:open', async () => { await shell.openPath(app.getPath('userData')); return true; });
  ipcMain.handle('mydata:export', async () => {
    const day = new Date().toISOString().slice(0, 10);
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), `ZZZ-Proxy-Desk-datos-${day}.json`), filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return null;
    // Everything the app keeps about you, readable. The HoYoLAB session (cookies) is not in it: it never leaves the PC.
    fs.writeFileSync(r.filePath, JSON.stringify({ app: 'ZZZ - Proxy Desk', version: app.getVersion(), exportedAt: new Date().toISOString(), store, activity: activity.list() }, null, 1));
    return r.filePath;
  });
  ipcMain.handle('mydata:wipe', async () => {
    const r = await dialog.showMessageBox(win, { type: 'warning', buttons: [t('wipe.yes'), t('wipe.no')], defaultId: 1, cancelId: 1, title: t('wipe.title'), message: t('wipe.title'), detail: t('wipe.detail') });
    if (r.response !== 0) return false;
    await wipeAllData();
    return true;
  });
  ipcMain.handle('notes:get', async () => notesPayload());
  ipcMain.handle('notes:fetch', async () => fetchNotes({ reason: 'manual' }));
  ipcMain.handle('notes:enable', async () => {
    await hoyo.enableNotes();
    store.notesState.disabled = false;
    return fetchNotes({ reason: 'enabled' });
  });
  ipcMain.handle('notes:openRecord', async () => { hoyo.openRecordPage(win); return true; });
  ipcMain.handle('checkin:get', async (_e, { refresh } = {}) => (refresh ? runCheckin({ claim: false }) : checkinPayload()));
  ipcMain.handle('checkin:claim', async () => runCheckin({ claim: true }));
  ipcMain.handle('checkin:open', async () => { hoyo.openCheckinPage(win); return true; });
  ipcMain.handle('codes:get', async () => codesPayload());
  ipcMain.handle('codes:redeem', async (_e, text) => {
    const codes = CODES.splitInput(text);
    if (!codes.length) throw new Error(t('codes.none'));
    return runCodes({ codes });
  });
  ipcMain.handle('codes:check', async (_e) => {
    store.codes.pausedUntil = 0;
    return runCodes({ auto: true });
  });
  ipcMain.handle('codes:login', async (_e) => {
    await hoyo.openRedeemPage(win, () => { store.codes.needsLogin = false; saveStore(); sendCodes(); });
    await sendCodes();
    return codesPayload();
  });
  ipcMain.handle('challenges:get', async (_e, opts) => getChallenges(opts || {}));
  // Inicio (1.23.1): when the current Shiyu Defense ends, from the last read only (never reads HoYoLAB for this).
  ipcMain.handle('challenges:shiyuEnds', async () => { const c = store.challenges?.cur; return c?.uid === store.hoyolab?.uid ? serverToUtc(c?.shiyu?.end) : null; });
  ipcMain.handle('plan:list', async () => plannerList());
  ipcMain.handle('transfer:start', async (_e) => {
    return transferStart();
  });
  ipcMain.handle('transfer:pairs', async () => transfer.listPairs());
  ipcMain.handle('transfer:revoke', async (_e, id) => {
    const removed = transfer.revokePair(id);
    if (!transfer.hasPairs && !transfer.active) lan?.stop();
    return removed;
  });
  ipcMain.handle('transfer:cancel', async () => {
    transfer.cancel();
    return true;
  });
  ipcMain.handle('plan:get', async (_e, agentId) => agentPlanQuick(String(agentId)));
  ipcMain.handle('plan:guide', async (_e, agentId) => agentPlanGuide(String(agentId)));
  ipcMain.handle('plan:mats', async (_e, agentId) => {
    const st = await hoyo.status();
    if (!st.connected) throw new Error(t('notes.notConnected'));
    // From level 1 to 60, all skills to 12 and the core skill to its last level.
    const meta = { level: 1, promotes: 0, skills: [0, 1, 2, 3, 5, 6].map((type) => ({ type, level: 1 })), planSkills: [0, 1, 2, 3, 6].map((type) => ({ type, level: 12 })).concat([{ type: 5, level: 7 }]) };
    return HP.parseCalc(await hoyo.calc(st, HP.calcBody(meta, agentId)));
  });
  ipcMain.handle('signals:get', async () => signalsPayload());
  ipcMain.handle('signals:fetch', async () => fetchSignals({ reason: 'manual' }));
  ipcMain.handle('signals:open', async () => { hoyo.openGachaPage(win); return true; });
  ipcMain.handle('signals:export', async (_e, format) => exportSignals(format === 'json' ? 'json' : 'csv'));
  ipcMain.handle('notes:test', async () => { notify(t('notes.testTitle'), t('notes.testBody')); return Notification.isSupported(); });
}

// ---------------------------------------------------------------- window
async function createWindow() {
  win = new BrowserWindow({
    width: 1360, height: 900, minWidth: 1100, minHeight: 720, show: false,
    backgroundColor: '#0d0d10', title: APP_NAME, autoHideMenuBar: true,
    icon: path.join(ROOT, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (isAllowedExternal(url)) shell.openExternal(url); return { action: 'deny' }; });
  // The app window only ever shows the app's own page: any other page would get the app's functions.
  const appPage = pathToFileURL(path.join(ROOT, 'renderer', 'index.html')).href;
  const stayHome = (e, url) => { if (url.split('#')[0] !== appPage) { e.preventDefault(); if (isAllowedExternal(url)) shell.openExternal(url); } };
  win.webContents.on('will-navigate', stayHome);
  win.webContents.on('will-redirect', stayHome);
  win.on('close', (e) => {
    if (quitting) return;
    if (store.settings.closeAction !== 'tray') {
      // "Close the app": quit for real. Hidden HoYoLAB windows would otherwise keep the app running with no
      // window, and opening it again would do nothing until they closed (up to a few minutes).
      quitting = true;
      setImmediate(() => app.quit());
      return;
    }
    e.preventDefault();
    win.hide();
    if (!store.notesState.hiddenHintShown) {
      store.notesState.hiddenHintShown = true; saveStore();
      notify(t('tray.hiddenTitle'), t('tray.hiddenBody'), 'settings');
    }
  });
  win.webContents.on('did-start-loading', () => { windowUiReady = false; });
  win.once('closed', () => {
    win = null;
    windowUiReady = false;
  });
  await win.loadFile(path.join(ROOT, 'renderer', 'index.html'));
}

// Failed captures are kept only for diagnosis: the newest 10, never older than 30 days.
const failedShotsDir = () => path.join(app.getPath('userData'), 'ocr-fallos');
function pruneFailedShots(maxFiles = 10, maxDays = 30) {
  const dir = failedShotsDir();
  let files;
  try { files = fs.readdirSync(dir).filter((x) => x.endsWith('.png')).sort(); } catch { return 0; }
  const cutoff = Date.now() - maxDays * 86400000;
  let removed = 0;
  files.forEach((x, i) => {
    const p = path.join(dir, x);
    let old = i < files.length - maxFiles;
    if (!old) { try { old = fs.statSync(p).mtimeMs < cutoff; } catch { old = false; } }
    if (old) { try { fs.rmSync(p, { force: true }); removed++; } catch { /* in use */ } }
  });
  return removed;
}

// ---------------------------------------------------------------- transparency: activity log and your data
// Every connection of every session the app uses shows in Ajustes → Actividad (activity.js keeps the site only).
const activityPath = () => path.join(app.getPath('userData'), 'activity.json');
let activity = null;
let liveTimer = null, live = { active: 0, host: '', purpose: '', at: 0 };
function startActivity() {
  activity = ACT.createActivity({
    load: () => { try { return JSON.parse(fs.readFileSync(activityPath(), 'utf8')); } catch { return []; } },
    save: (list) => { try { fs.writeFileSync(activityPath(), JSON.stringify(list.slice(-400))); } catch (e) { console.error('activity save', e.message); } },
    // The window's "live" line: what is being contacted right now, sent at most 4 times a second.
    onEvent: (e) => {
      live.active = Math.max(0, live.active + (e.kind === 'start' ? 1 : -1));
      if (e.kind === 'start' || !live.host) Object.assign(live, { host: e.host, purpose: e.purpose });
      live.at = Date.now();
      if (!liveTimer) liveTimer = setTimeout(() => { liveTimer = null; send('net:live', { ...live }); }, 250);
    },
  });
  activity.attach(session.defaultSession, 'app');
  activity.attach(session.fromPartition('persist:hoyolab'), 'hoyolab');
}
const fileSize = (f) => { try { const st = fs.statSync(f); if (st.isFile()) return st.size; let n = 0; for (const x of fs.readdirSync(f, { withFileTypes: true })) n += fileSize(path.join(f, x.name)); return n; } catch { return 0; } };
function dataInfo() {
  const dir = app.getPath('userData');
  const items = [
    ['store', 'store.json'], ['activity', 'activity.json'], ['session', 'Partitions'], ['gameData', 'data-cache'], ['phone', 'paired-phones.bin'], ['failedShots', 'ocr-fallos'], ['shareArt', 'share-art'], ['videoAudio', 'video-audio'],
  ].map(([what, name]) => ({ what, name, bytes: fileSize(path.join(dir, name)) })).filter((x) => x.bytes > 0);
  return { dir, items, captures: store.capture?.folderPath || null };
}
async function wipeAllData() {
  // Signed out first (HoYoLAB session cookies), then every saved file of the app; screenshots in the person's own
  // folder are not touched. The app starts again empty.
  try { await disconnectHoyolab(); } catch (e) { console.error('wipe sign out', e.message); }
  for (const ses of [session.defaultSession, session.fromPartition('persist:hoyolab')]) {
    try { await ses.clearStorageData(); await ses.clearCache(); } catch (e) { console.error('wipe session', e.message); }
  }
  quitting = true;
  wiped = true; clearTimeout(saveTimer); // nothing may write the store again
  const dir = app.getPath('userData');
  phonePairs = []; // forget paired phones too
  for (const name of ['store.json', 'activity.json', 'paired-phones.bin', 'data-cache', 'data-staging', 'ocr-fallos', 'share-art', 'video-audio']) {
    try { fs.rmSync(path.join(dir, name), { recursive: true, force: true }); } catch (e) { console.error('wipe', name, e.message); }
  }
  app.relaunch({ args: process.argv.slice(1).filter((a) => a !== '--hidden') });
  app.exit(0);
}

// Hardening for every page the app opens (app window and HoYoLAB windows).
function lockDownSessions() {
  // The app's own window needs no web permissions (notifications, camera, location… all come from the main process).
  const deny = (s, allow = []) => {
    s.setPermissionRequestHandler((_wc, perm, cb) => cb(allow.includes(perm)));
    s.setPermissionCheckHandler((_wc, perm) => allow.includes(perm));
  };
  deny(session.defaultSession);
  // HoYoLAB pages may copy text (e.g. a code) but get nothing else.
  deny(session.fromPartition('persist:hoyolab'), ['clipboard-sanitized-write']);
}
app.on('web-contents-created', (_e, wc) => {
  wc.on('will-attach-webview', (e) => e.preventDefault()); // the app never embeds <webview>
});

// "Start with Windows" can wait a few minutes (settings.startDelay) so the app does not add to the login rush.
// Opening the .exe during that wait starts it right away and shows the window.
let wakeEarly = null;
let appReady = false;
let openedByUser = false;
app.on('second-instance', () => {
  openedByUser = true;
  if (wakeEarly) { wakeEarly(); return; }
  // Opened again while this copy is closing: start a fresh one as soon as this one is gone.
  if (quitting) { app.relaunch({ args: process.argv.slice(1).filter((a) => a !== '--hidden') }); return; }
  if (appReady) showWindow();
});
app.whenReady().then(async () => {
  lockDownSessions();
  startActivity();
  pruneFailedShots();
  loadStore();
  // Packaged builds encrypt cookies on disk; a HoYoLAB session saved before that is rewritten once so it is
  // stored encrypted too (cookie-crypt.js).
  if (app.isPackaged && !store.cookieCrypt) {
    try { await rewriteCookies(session.fromPartition('persist:hoyolab')); store.cookieCrypt = 1; saveStore(); } catch (e) { console.error('cookie rewrite', e.message); }
  }
  // "Cerrar la sesión al salir": every start begins signed out. The last quit may not have finished (Windows shut
  // down, the app was ended from the Task Manager…), so the session is deleted again before anything uses it.
  if (store.settings.signOutOnQuit) {
    try { if (store.hoyolab?.connected) await disconnectHoyolab(); else await hoyo.logout(); } catch (e) { console.error('sign out on start', e.message); }
  }
  const delay = startHidden ? clampInt(store.settings.startDelay, 0, 240, 0) : 0;
  if (delay) await new Promise((res) => { const tm = setTimeout(res, delay * 60_000); wakeEarly = () => { clearTimeout(tm); res(); }; });
  wakeEarly = null;
  await initEngine();
  backfillHistory();
  registerIpc();
  registerHotkey();
  appReady = true;
  scheduleRefresh();
  updateTray();
  // A tray startup can run without a main renderer. The dev harness still needs its window.
  if (!startHidden || openedByUser || !tray) await showWindow();
  else if (process.env.ZZZ_DEVSCRIPT) await createWindow();
  applyLoginItem();
  if (transfer.hasPairs) {
    startPhoneServer().catch((error) => console.error('phone sync', error.message));
    refreshPhoneChallenges();
  }
  // An isolated preview must not redirect shortcuts for the regular profile.
  if (app.isPackaged && !process.env.ZZZ_USERDATA && process.platform === 'win32') {
    repairShortcuts(process.execPath, app.getPath('desktop'), app.getPath('appData'))
      .catch((error) => console.error('shortcut repair', error.message));
  }
  if (store.hoyolab?.connected) { setTimeout(() => fetchNotes({ reason: 'start' }), 4000); scheduleNotes(); }
  if (store.hoyolab?.connected) setTimeout(() => runCheckin({ auto: !!store.settings.checkin?.auto && checkinDue(), claim: !!store.settings.checkin?.auto && checkinDue() }), 9000);
  if (store.hoyolab?.connected) {
    // Read again on start only if the last read is older than the hourly cycle.
    const age = Date.now() - (store.signals.fetchedAt || 0);
    setTimeout(() => { fetchSignals({ reason: 'start' }); scheduleSignals(); }, age >= SIGNALS_EVERY ? 15_000 : SIGNALS_EVERY - age);
  }
  alertTimer = setInterval(() => {
    checkAlerts();
    if (tray) updateTray();
    if (transfer.hasPairs) {
      if (!lan?.running) startPhoneServer().catch((error) => console.error('phone sync', error.message));
      else refreshProfile().then(() => lan.refresh());
      refreshPhoneChallenges();
    }
  }, 60_000);
  setTimeout(() => runDataUpdate(), 8000);
  setInterval(() => runDataUpdate(), 12 * 3600 * 1000);
  scheduleUpdates();
  // Dev-only hook used for automated screenshots; inert unless the env var is set.
  if (process.env.ZZZ_DEVSCRIPT) require(process.env.ZZZ_DEVSCRIPT)({ app, win, ipcMain, autoSyncHoyolab, runCodes, queueOcr, nativeImage, runDataUpdate, dataStatus, store, fetchNotes, checkAlerts, saveStore, send, runCheckin, getChallenges, checkChallengeAlert, notifyLog, pruneFailedShots, transfer, fetchSignals, checkSignalAlerts, checkUpdates, setUpdateFetch: (fn) => { updateFetch = fn; }, setPrydwenFetch: (fn) => { prydwenFetch = PRY.createFetcher({ fetchImpl: fn, userAgent: 'test', sleep: async () => {} }); } });
});
app.on('will-quit', () => { try { globalShortcut.unregisterAll(); } catch { /* noop */ } });
let flushedOnQuit = false;
app.on('before-quit', (e) => {
  quitting = true;
  try { transfer.cancel(); lan?.stop(); } catch { /* ignore */ }
  clearInterval(alertTimer);
  if (flushedOnQuit) return;
  e.preventDefault();
  flushedOnQuit = true;
  // "Cerrar la sesión al salir": delete the session instead of saving it. If Windows shuts down before this
  // finishes, the next start does it (see whenReady).
  const signOut = appReady && store.settings?.signOutOnQuit && store.hoyolab?.connected;
  const work = signOut ? disconnectHoyolab({ forgetFirst: true }).catch((err) => console.error('sign out on quit', err.message)) : hoyo.flush();
  Promise.race([work, new Promise((r) => setTimeout(r, signOut ? 5000 : 1500))]).finally(() => { saveStoreNow(); try { activity?.flush(); } catch { /* best effort */ } app.quit(); });
});
app.on('window-all-closed', async () => {
  // HoYoLAB closes its own background window after use, even before the main UI was opened.
  if (!quitting && tray) return;
  stopCapture(); hoyo.closeApiWindow();
  await Promise.race([ocr.terminate().catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);
  app.quit();
});
