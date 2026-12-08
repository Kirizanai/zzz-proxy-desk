'use strict';
/**
 * ZZZ - Proxy Desk (formerly ZZZ Score) — Electron main process.
 * - Scoring: unmodified engine from southxpaw/zzz.optimizer (bundled as engine.cjs)
 * - Enka import by UID (direct HTTPS, no proxy) + auto-refresh with change notifications
 * - Capture mode: watches the clipboard and a screenshots folder, OCRs each disc
 * Nothing here reads or touches the game process or its files.
 */
const { app, BrowserWindow, ipcMain, dialog, clipboard, nativeImage, Notification, shell, net, globalShortcut, desktopCapturer, screen, Tray, Menu, session } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { createEngine } = require('./engine.cjs');
const ocr = require('./ocr');
const P = require('./ocr-parse');
const hoyo = require('./hoyolab');
const updater = require('./data-updater');
const { pathToFileURL } = require('url');
const HP = require('./hoyolab-parse');
const { tr } = require('./i18n');
const N = require('./notes');
const { createLanServer, networkAddresses, refreshProfile } = require('./lan-server');
const QRCode = require('qrcode');
const { createTransfer } = require('./transfer');
const CODES = require('./codes');
const UPD = require('./update-check');
const G = require('./gacha');
const { migrateUserData } = require('./rename-migrate');
const { rewriteCookies } = require('./cookie-crypt');
const { isAllowedExternal, isLocalImagePath } = require('./safe-input');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const TESSDATA = path.join(ROOT, 'tessdata');
const UA = 'ZZZ-Proxy-Desk/1.0 (personal use)';
const APP_NAME = 'ZZZ - Proxy Desk';

app.setAppUserModelId('com.nano.zzzscore');
if (process.env.ZZZ_USERDATA) app.setPath('userData', process.env.ZZZ_USERDATA);
else {
  // Data saved under the app's former name moves to the new one (see rename-migrate.js).
  const dir = migrateUserData(app.getPath('appData'), app.getName());
  if (dir !== app.getPath('userData')) app.setPath('userData', dir);
}
if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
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
  uid: '', autoRefresh: { enabled: false, minutes: 10 }, lastFetch: null, ttl: 0,
  builds: {}, // agentId -> { source: 'enka'|'ocr', input, updatedAt, lastScore, lastGrade }
  capture: { clipboard: true, folder: true, folderPath: '', hotkey: 'Ctrl+Alt+Z', hotkeyEnabled: true },
  history: {}, // agentId -> [{ t, score, grade, src }]
  icons: null,  // HoYoLAB icon_info: { buddy: {id: url}, avatar: {id: url} }
  capturesDraft: null,
  hoyolab: { connected: false }, // { connected, uid, region, nickname, level, lastSync }
  guides: {},   // agentId -> official HoYoLAB guide (parsed)
  hoyoMeta: {}, // agentId -> levels/skills needed for the materials calculator
  settings: {
    lang: 'es',
    closeAction: 'tray', // 'tray' keeps the app running next to the clock so alerts can arrive; 'quit' closes it
    startWithWindows: false,
    startDelay: 0, // minutes to wait after Windows starts before opening (minimized); 0 = right away
    battery: { notify: true, at: 220 },
    reminder: { enabled: true, time: '21:00' },
    dailies: { engagement: true, scratchVideo: true, weekly: true, temple: true },
    checkin: { auto: true, notify: true },
    codes: { auto: false, notify: true }, // redemption codes: redeem new codes from the community list
    // Signal Search (official HoYoLAB tool): alerts and view options
    signals: { notifyNew: true, notifyPity: true, pityAt: 10, notifyEnd: true, endDays: 3, includeMono: false, showUid: false, histView: 'grid', histSort: 'new', animateNew: true },
    weekly: { enabled: true, time: '21:00' },
    // Stats table: in-game agent screen by default; "battle" adds the checked combat bonuses
    statsView: { battle: false, wengine: true, mindscape: true, passives: true, fourPiece: true },
    // Builds tab: card size and order. Share picture: what it shows (uid: hidden / partial / full).
    builds: { size: 'm', sort: 'score' },
    share: { nick: true, uid: 'hidden', profile: true, weapon: true, stats: true, discs: true, date: true },
    // "New version" notice: check GitHub on start and every 6 h; skip = a version the person chose to ignore.
    updates: { check: true, skip: '' },
  },
  shareArt: {},     // agentId -> { use, x, y, z }: own picture on the share card (file in userData/share-art)
  notes: null,      // last parsed real-time notes
  notesState: {},   // { batteryNotified, reminderDay, weeklyKey, hiddenHintShown, disabled, lastError }
  checkin: {},      // { day, signed, totalDays, reward, captcha, lastTry, lastError }
  codes: {},        // { device, tried: {CODE: {at, result}}, log: [], lastCheck, lastError, needsLogin, pausedUntil }
  challenges: {},   // { cur: {at, shiyu, assault, errors}, prev: … }
  signals: {},      // { uid, snapshot, records (every S-Rank ever seen, kept locally), histDone, poolTotals, alerts, fetchedAt, lastError }
  updates: {},      // { checkedAt, latest: {version, tag, url, notes, publishedAt}, error, notified (version already announced) }
};
const L = () => store.settings?.lang || 'es';
const t = (k, ...a) => tr(L(), k, ...a);
let store = { ...defaults };
function loadStore() {
  try { store = { ...defaults, ...JSON.parse(fs.readFileSync(storePath(), 'utf8')) }; } catch { store = { ...defaults }; }
  if (!store.capture.folderPath) store.capture.folderPath = path.join(app.getPath('pictures'), 'Screenshots');
  store.capture = { ...defaults.capture, ...store.capture };
  store.history = store.history || {};
  const ds = defaults.settings, ss = store.settings || {};
  store.settings = { ...ds, ...ss, battery: { ...ds.battery, ...ss.battery }, reminder: { ...ds.reminder, ...ss.reminder }, dailies: { ...ds.dailies, ...ss.dailies }, statsView: { ...ds.statsView, ...ss.statsView }, checkin: { ...ds.checkin, ...ss.checkin }, codes: { ...ds.codes, ...ss.codes }, weekly: { ...ds.weekly, ...ss.weekly }, signals: { ...ds.signals, ...ss.signals }, builds: { ...ds.builds, ...ss.builds }, share: { ...ds.share, ...ss.share }, updates: { ...ds.updates, ...ss.updates } };
  store.updates = store.updates && typeof store.updates === 'object' ? store.updates : {};
  store.shareArt = store.shareArt && typeof store.shareArt === 'object' ? store.shareArt : {};
  store.signals = { records: [], histDone: {}, poolTotals: {}, alerts: {}, ...(store.signals || {}) };
  store.notesState = store.notesState || {};
  store.checkin = store.checkin || {};
  store.codes = { tried: {}, log: [], ...(store.codes || {}) };
  // Phone mode (the PC serving the app to a phone's browser) was removed in 1.11.0: drop what it kept.
  delete store.settings.mobile; delete store.mobileKey; delete store.mobileKeyEnc; delete store.mobileLog; delete store.mobileError;
  store.challenges = store.challenges || {};
  hoyo.setLang(store.settings.lang);
}
let saveTimer = null;
function saveStore() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.mkdirSync(path.dirname(storePath()), { recursive: true }); fs.writeFileSync(storePath(), JSON.stringify(store, null, 1)); } catch (e) { console.error('store save', e); }
  }, 200);
}

const send = (ch, payload) => { if (win && !win.isDestroyed()) win.webContents.send(ch, payload); };

// ---------------------------------------------------------------- engine
let engineGen = 0; // bumps when game data reloads (invalidates the agent plans)
async function initEngine() {
  const dirs = [cacheDir(), DATA];
  const loader = updater.makeLoader(dirs);
  engine = await createEngine(loader, { extraEquipmentIds: updater.equipmentIds(dirs) });
  engineGen++;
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

function summarize(agentId) {
  const b = store.builds[agentId];
  if (!b) return null;
  try {
    const r = engine.evaluate(b.input);
    let battle = null;
    try { battle = { parts: engine.battleParts(b.input), all: engine.statsWith(b.input, { wengine: true, mindscape: true, passives: true, fourPiece: true }) }; } catch (e) { console.error('battle stats', e.message); }
    const hm = store.hoyoMeta?.[agentId];
    let official = null;
    if (hm?.panel && hm.panelKey === discKey(b.input)) {
      // The app always calculates a finished agent (level 60, core skill 7, W-Engine 60); say when the
      // game's agent is not there yet, so its lower numbers are not read as mistakes.
      const level = Number(hm.level) || 0;
      const core = Number((hm.skills || []).find((x) => Number(x.type) === 5)?.level) || 0;
      const wLevel = Number(hm.weapon?.level) || null; // no W-Engine, or HoYoLAB did not say its level
      official = { stats: hm.panel, at: hm.panelAt || store.hoyolab?.lastSync || null, level, core, wLevel, full: level >= 60 && core >= 7 && (wLevel == null || wLevel >= 60) };
    }
    return { agentId, source: b.source, updatedAt: b.updatedAt, result: r, battle, official, guide: store.guides?.[agentId] || null, history: store.history?.[agentId] || [] };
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

async function fetchEnka(uid, { silent = false } = {}) {
  uid = String(uid || '').trim();
  if (!/^\d{6,12}$/.test(uid)) throw new Error(enkaError(400));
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

  const changes = [];
  const now = new Date().toISOString();
  for (const b of parsed.builds) {
    const prev = store.builds[b.agentId];
    if (prev?.input?.preferredBuildType) b.preferredBuildType = prev.input.preferredBuildType;
    const changed = !prev || prev.source !== 'enka' || discKey(prev.input) !== discKey(b);
    if (!changed) continue;
    let score = null, grade = null;
    try { const r = engine.evaluate(b); score = r.composite.score; grade = r.composite.rating.grade; } catch { /* ignore */ }
    changes.push({ agentId: b.agentId, name: engine.agents.find((a) => a.id === b.agentId)?.name, before: prev?.lastScore ?? null, beforeGrade: prev?.lastGrade ?? null, after: score, grade, isNew: !prev });
    store.builds[b.agentId] = { source: 'enka', input: b, updatedAt: now, lastScore: score, lastGrade: grade };
    recordHistory(b.agentId, score, grade, 'enka', now);
  }
  store.uid = uid;
  store.lastFetch = now;
  store.ttl = Number(json.ttl) || 0;
  store.player = { name: parsed.playerName, level: parsed.playerLevel };
  saveStore();

  if (silent) notifyChanges(changes);
  return { player: store.player, showcaseCount: parsed.showcaseCount, unknownAgentIds: parsed.unknownAgentIds, changes, ttl: store.ttl, fetchedAt: now };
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
  if (!store.uid) store.uid = st.uid;
  store.player = { name: st.nickname, level: st.level };
  saveStore();
  if (silent) notifyChanges(changes.filter((c) => !c.isNew));
  return { status: store.hoyolab, owned, synced, unknown, changes, icons: store.icons };
}

// ---------------------------------------------------------------- auto-refresh
let refreshTimer = null;
function scheduleRefresh() {
  clearTimeout(refreshTimer);
  const ar = store.autoRefresh;
  if (!ar?.enabled || (!store.uid && !store.hoyolab?.connected)) { send('refresh:status', { enabled: false }); return; }
  const ms = Math.max((Number(ar.minutes) || 10) * 60_000, (store.ttl || 0) * 1000, 5 * 60_000);
  const nextAt = Date.now() + ms;
  send('refresh:status', { enabled: true, nextAt });
  refreshTimer = setTimeout(async () => {
    try {
      if (store.hoyolab?.connected) send('hoyo:auto', await syncHoyolab({ silent: true }));
      else send('enka:auto', await fetchEnka(store.uid, { silent: true }));
    } catch (e) {
      send('refresh:error', String(e.message || e));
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
      send('capture:result', r);
      if (origin === 'atajo' && win && !win.isFocused() && Notification.isSupported()) {
        new Notification({ title: APP_NAME, body: r.ok ? t('ocr.readNotify', r.slot.replace('Drive', ''), setName(r.disc.set)) : r.error, silent: true }).show();
      }
    } catch (e) {
      send('capture:result', { ok: false, error: t('ocr.failed', e.message || e), origin });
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
      catch (e) { send('capture:result', { ok: false, error: e.message, origin: 'atajo' }); }
    });
  } catch { ok = false; }
  hotkeyActive = ok ? hotkey : null;
  return { ok, active: hotkeyActive };
}

// ---------------------------------------------------------------- farming priorities
/**
 * For every complete build and every slot, swap in a "good" disc (S, +15, same set,
 * ideal main, the 4 substats that help most, rolls 3/2/2/2) and measure the build
 * score gain. Group by set + slot + main and rank by total gain across agents.
 */
function computeFarm() {
  const groups = new Map();
  let agentsUsed = 0;
  for (const [agentId, b] of Object.entries(store.builds)) {
    let base;
    try { base = engine.evaluate(b.input); } catch { continue; }
    if (base.composite.rating.grade === 'INCOMPLETE') continue;
    agentsUsed++;
    for (const u of base.upgrades) {
      const cur = b.input.discs[u.slot];
      if (!cur) continue;
      const main = u.mainOk ? cur.mainStat.type : u.idealMains[0];
      if (!main) continue;
      const adv = engine.slotAdvice(agentId, base.buildType, u.slot, main);
      const subs = adv.substats.filter((x) => engine.constants.SUBSTAT_ROLL_VALUES[x.stat]).slice(0, 4);
      if (subs.length < 4) continue;
      const rolls = [3, 2, 2, 2];
      const fixed = engine.constants.FIXED_MAIN[u.slot];
      const disc = {
        uid: `farm-${agentId}-${u.slot}`, slot: u.slot, set: cur.set, rarity: 'S', level: 15, lock: false,
        mainStat: { type: main, value: fixed ? fixed.value : engine.constants.DISC_MAIN_STAT_MAX[u.slot][main] },
        subStats: subs.map((x, i) => ({ type: x.stat, rolls: rolls[i], value: Math.round(engine.constants.SUBSTAT_ROLL_VALUES[x.stat] * rolls[i] * 10) / 10 })),
      };
      let after;
      try { after = engine.evaluate({ ...b.input, discs: { ...b.input.discs, [u.slot]: disc } }); } catch { continue; }
      const gain = Math.round((after.composite.score - base.composite.score) * 10) / 10;
      if (!(gain > 0.2)) continue;
      const key = `${cur.set}|${u.slot}|${main}`;
      const g = groups.get(key) || { set: cur.set, slot: u.slot, main, total: 0, agents: [], subs: new Map() };
      g.total = Math.round((g.total + gain) * 10) / 10;
      g.agents.push({ agentId, name: base.agent.name, icon: base.agent.icon, gain, from: base.composite.score, to: after.composite.score, fromGrade: base.composite.rating.grade, toGrade: after.composite.rating.grade });
      for (const x of subs) g.subs.set(x.stat, (g.subs.get(x.stat) || 0) + 1);
      groups.set(key, g);
    }
  }
  const list = [...groups.values()].map((g) => ({ ...g, agents: g.agents.sort((a, b) => b.gain - a.gain), subs: [...g.subs.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s).slice(0, 4) }))
    .sort((a, b) => b.total - a.total).slice(0, 12);
  return { agentsUsed, list, setIcons: engine.discSetIcons };
}


// ---------------------------------------------------------------- plan for agents you do not have yet
const planCache = new Map();
/** Best main stat per slot and substat priority for an agent, from the scoring weights. */
function agentPlan(agentId) {
  const key = `${agentId}|${engineGen}`;
  if (planCache.has(key)) return planCache.get(key);
  const base = engine.evaluate({ agentId, level: 60, mindscapeLevel: 0, wEngineId: null, wEngineRefinement: 1, discs: {} });
  const buildType = base.buildType;
  const SL = engine.constants.SLOTS;
  const slots = SL.map((slot) => {
    const fixed = engine.constants.FIXED_MAIN[slot];
    const a = engine.slotAdvice(agentId, buildType, slot);
    const main = fixed ? fixed.type : a.idealMains[0];
    const sub = engine.slotAdvice(agentId, buildType, slot, main);
    return { slot, mains: fixed ? [fixed.type] : a.idealMains, subs: sub.substats.slice(0, 5).map((x) => x.stat) };
  });
  // Disc sets barely move the score, so they are not ranked here: they come from the official HoYoLAB guide.
  const out = { agentId, buildType, slots, setIcons: engine.discSetIcons };
  planCache.set(key, out);
  return out;
}
/** Plan + the official guide (sets, W-Engines, team) when HoYoLAB shares it for an agent you do not own. */
async function agentPlanFull(agentId) {
  const plan = { ...agentPlan(agentId), guide: null, guideError: null };
  if (!store.hoyolab?.connected) { plan.guideError = t('notes.notConnected'); return plan; }
  try {
    const det = await hoyo.guideDetail({ uid: store.hoyolab.uid, region: store.hoyolab.region }, agentId);
    const g = det ? HP.parseDetail(det, { locale, lang: store.settings.lang }).guide : null;
    if (g && (g.sets?.length || g.weapons?.length)) plan.guide = g; else plan.guideError = t('plan.noGuide');
  } catch (e) { plan.guideError = t('plan.noGuide'); console.error('plan guide', e.retcode, e.message); }
  return plan;
}
function plannerList() {
  const owned = new Set([...Object.keys(store.builds || {}), ...Object.keys(store.hoyoMeta || {})]);
  const fresh = new Set(store.dataNew?.ids || []);
  return engine.agents.filter((a) => !owned.has(a.id)).map((a) => ({ ...a, isNew: fresh.has(a.id) }))
    .sort((a, b) => (b.isNew - a.isNew) || Number(b.id) - Number(a.id));
}

// ---------------------------------------------------------------- real-time notes (battery, dailies)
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

function notify(title, body, view = 'dailies') {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body });
  n.on('click', () => { showWindow(); if (view === 'checkin') { send('nav', 'dailies'); hoyo.openCheckinPage(win); } else send('nav', view); });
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
    if (checkinDue()) runCheckin({ auto: true });
    if (codesDue()) runCodes({ auto: true });
    checkSignalAlerts();
  } catch (e) { console.error('alerts', e); }
  finally { alertBusy = false; }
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
      if (sg.uid && sg.uid !== st.uid) Object.assign(sg, { snapshot: null, records: [], histDone: {}, poolTotals: {}, alerts: {} });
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
      Object.assign(sg, { uid: st.uid, snapshot, records: merged.records, fetchedAt: Date.now(), lastError: null });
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
/** Reads the check-in state and, when asked, claims today's reward. Never throws. */
function runCheckin({ auto = false, claim = auto } = {}) {
  if (checkinBusy) return checkinBusy;
  checkinBusy = (async () => {
    const c = store.checkin;
    if (!store.hoyolab?.connected) return checkinPayload();
    c.lastTry = Date.now();
    try {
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
  const cached = store.challenges[k];
  if (!force && cached && Date.now() - cached.at < 30 * 60_000) return cached;
  if (!store.hoyolab?.connected) return { at: Date.now(), shiyu: null, assault: null, errors: { all: t('notes.notConnected') } };
  const st = { uid: store.hoyolab.uid, region: store.hoyolab.region };
  const why = (e) => (e.retcode === 10102 ? t('ch.private') : e.retcode === 10001 || e.retcode === -100 ? t('hoyo.expired') : t('hoyo.replied', e.message));
  const errors = {};
  const [sh, as] = await Promise.all([
    hoyo.shiyu(st, previous).then(CH.parseShiyu).catch((e) => { errors.shiyu = why(e); return null; }),
    hoyo.assault(st, previous).then(CH.parseAssault).catch((e) => { errors.assault = why(e); return null; }),
  ]);
  const out = { at: Date.now(), shiyu: sh, assault: as, errors };
  store.challenges[k] = out; saveStore();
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

function showWindow() {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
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
    tray.on('click', showWindow);
  }
  const n = store.notes;
  const cur = n?.battery ? N.batteryAt(n) : null;
  const batt = cur != null ? t('tray.battery', cur, n.battery.max) : null;
  tray.setToolTip(batt ? `${APP_NAME}\n${batt}` : APP_NAME);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: t('tray.open'), click: showWindow },
    { label: t('tray.dailies') + (batt ? ` (${batt})` : ''), click: () => { showWindow(); send('nav', 'dailies'); } },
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
function ensureLanServer() {
  if (!lan) lan = createLanServer({ transfer, onRejected: ({ ip }) => console.warn('transfer: wrong code from', ip) });
  return lan;
}

// ---------------------------------------------------------------- send builds to the Android app
// The phone scans a one-time QR code and downloads the builds over the home Wi-Fi (see transfer.js).
const transfer = createTransfer({
  exportBuilds: () => JSON.stringify({
    app: 'zzz-score', v: 1, at: new Date().toISOString(),
    builds: Object.entries(store.builds).map(([agentId, b]) => ({ agentId, source: b.source, updatedAt: b.updatedAt, input: b.input })),
    // Signal Search records, so the phone can show them too (it has no HoYoLAB session of its own)
    signals: store.signals?.snapshot ? { snapshot: store.signals.snapshot, records: store.signals.records, player: store.hoyolab?.connected ? { nickname: store.hoyolab.nickname || '', uid: store.hoyolab.uid || '' } : null } : null,
  }),
  onEnd: (state, info) => {
    lan?.stop(); // the server is up only while a code is on screen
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
  if (!count && !store.signals?.snapshot) return { error: 'empty' };
  ensureLanServer();
  // a fresh server for every code: it re-checks that no other program took the port on one of the PC's addresses
  lan.stop();
  try { await lan.start(8765); } catch (e) { return { error: 'server', detail: e.message }; }
  await refreshProfile(0);
  lan.refresh();
  const net = networkAddresses();
  if (!net.allowed.length) {
    lan.stop();
    return { error: net.excluded.some((x) => x.reason === 'public') ? 'public' : 'nonet', ifaces: net.excluded.map((x) => x.iface) };
  }
  const { text, expires } = transfer.start(net.allowed.map((a) => `${a.address}:${lan.port}`));
  const qr = await QRCode.toDataURL(text, { margin: 1, width: 260, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } });
  return { qr, expires, count, port: lan.port, addresses: net.allowed.map(({ address, iface, tailscale }) => ({ address, iface, tailscale })) };
}

// ---------------------------------------------------------------- IPC
function registerIpc() {
  ipcMain.handle('init', async () => ({
    agents: engine.agents, wEngines: engine.wEngines, discSetNames: engine.discSetNames, discSetIcons: engine.discSetIcons, constants: engine.constants,
    locale, store: { uid: store.uid, autoRefresh: store.autoRefresh, lastFetch: store.lastFetch, ttl: store.ttl, player: store.player, capture: store.capture, capturesDraft: store.capturesDraft, hoyolab: store.hoyolab, icons: store.icons, hotkeyActive, settings: store.settings, shareArt: store.shareArt },
    notes: notesPayload(), checkin: checkinPayload(), signals: signalsPayload(), platform: process.platform,
    builds: Object.keys(store.builds).map(summarize).filter(Boolean),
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
  ipcMain.handle('builds:list', async () => Object.keys(store.builds).map(summarize).filter(Boolean));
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
      store.settings = { ...prev, ...p, battery: { ...prev.battery, ...p.battery }, reminder: { ...prev.reminder, ...p.reminder }, dailies: { ...prev.dailies, ...p.dailies }, statsView: { ...prev.statsView, ...p.statsView }, checkin: { ...prev.checkin, ...p.checkin }, codes: { ...prev.codes, ...p.codes }, weekly: { ...prev.weekly, ...p.weekly }, signals: { ...prev.signals, ...p.signals }, builds: { ...prev.builds, ...p.builds }, share: { ...prev.share, ...p.share }, updates: { ...prev.updates, ...p.updates } };
      if (p.builds) { const b = store.settings.builds; if (!['s', 'm', 'l'].includes(b.size)) b.size = 'm'; if (!['score', 'name', 'recent'].includes(b.sort)) b.sort = 'score'; }
      if (p.share) { const sh = store.settings.share; if (!['hidden', 'partial', 'full'].includes(sh.uid)) sh.uid = 'hidden'; for (const k of ['nick', 'profile', 'weapon', 'stats', 'discs', 'date']) sh[k] = sh[k] !== false; }
      if (p.signals) { store.settings.signals.pityAt = clampInt(store.settings.signals.pityAt, 1, 89, 10); store.settings.signals.endDays = clampInt(store.settings.signals.endDays, 1, 14, 3); }
      if (p.signals) {
        const sg = store.settings.signals;
        if (!['grid', 'list'].includes(sg.histView)) sg.histView = 'grid';
        if (!['new', 'old', 'pityLow', 'pityHigh'].includes(sg.histSort)) sg.histSort = 'new';
        sg.animateNew = sg.animateNew !== false;
      }
      if ('startDelay' in p) store.settings.startDelay = clampInt(p.startDelay, 0, 240, 0);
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
  ipcMain.handle('farm:compute', async () => computeFarm());
  ipcMain.handle('data:update', async () => runDataUpdate({ manual: true }));
  ipcMain.handle('capture:buffer', async (_e, { data, name }) => {
    const img = nativeImage.createFromBuffer(Buffer.from(data));
    if (img.isEmpty()) throw new Error(t('capture.badImage'));
    queueOcr(img, name || '');
    return true;
  });
  ipcMain.handle('capture:screenNow', async () => { queueOcr(await captureScreenUnderCursor(), 'atajo'); return true; });
  ipcMain.handle('hoyo:login', async () => {
    const st = await hoyo.openLogin(win, (s) => send('hoyo:connected', s));
    if (st.connected) {
      store.hoyolab = { ...store.hoyolab, ...st, connected: true };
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
    await hoyo.logout();
    store.hoyolab = { connected: false };
    store.notes = null; store.notesState = {}; store.checkin = {}; store.challenges = {}; clearTimeout(notesTimer); clearTimeout(signalsTimer); updateTray();
    // The Signal Search history stays on this PC (it is the person's own copy); it is replaced if another account signs in.
    store.signals.lastError = null;
    saveStore(); scheduleRefresh(); sendSignals();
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
  ipcMain.handle('plan:list', async () => plannerList());
  ipcMain.handle('transfer:start', async (_e) => {
    return transferStart();
  });
  ipcMain.handle('transfer:cancel', async () => {
    transfer.cancel();
    return true;
  });
  ipcMain.handle('plan:get', async (_e, agentId) => agentPlanFull(String(agentId)));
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
    width: 1360, height: 900, minWidth: 1100, minHeight: 720, show: !startHidden,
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
  if (wakeEarly) { openedByUser = true; wakeEarly(); return; }
  // Opened again while this copy is closing: start a fresh one as soon as this one is gone.
  if (quitting) { app.relaunch({ args: process.argv.slice(1).filter((a) => a !== '--hidden') }); return; }
  if (!win || win.isDestroyed()) {
    if (!appReady) return; // still starting: the window appears on its own
    createWindow().then(showWindow).catch((e) => console.error('reopen window', e.message));
    return;
  }
  showWindow();
});
app.whenReady().then(async () => {
  lockDownSessions();
  pruneFailedShots();
  loadStore();
  // Packaged builds encrypt cookies on disk; a HoYoLAB session saved before that is rewritten once so it is
  // stored encrypted too (cookie-crypt.js).
  if (app.isPackaged && !store.cookieCrypt) {
    try { await rewriteCookies(session.fromPartition('persist:hoyolab')); store.cookieCrypt = 1; saveStore(); } catch (e) { console.error('cookie rewrite', e.message); }
  }
  const delay = startHidden ? clampInt(store.settings.startDelay, 0, 240, 0) : 0;
  if (delay) await new Promise((res) => { const tm = setTimeout(res, delay * 60_000); wakeEarly = () => { clearTimeout(tm); res(); }; });
  wakeEarly = null;
  await initEngine();
  backfillHistory();
  registerIpc();
  registerHotkey();
  await createWindow();
  appReady = true;
  if (openedByUser) showWindow();
  scheduleRefresh();
  updateTray();
  applyLoginItem();
  if (store.hoyolab?.connected) { setTimeout(() => fetchNotes({ reason: 'start' }), 4000); scheduleNotes(); }
  if (store.hoyolab?.connected) setTimeout(() => runCheckin({ auto: !!store.settings.checkin?.auto && checkinDue(), claim: !!store.settings.checkin?.auto && checkinDue() }), 9000);
  if (store.hoyolab?.connected) {
    // Read again on start only if the last read is older than the hourly cycle.
    const age = Date.now() - (store.signals.fetchedAt || 0);
    setTimeout(() => { fetchSignals({ reason: 'start' }); scheduleSignals(); }, age >= SIGNALS_EVERY ? 15_000 : SIGNALS_EVERY - age);
  }
  alertTimer = setInterval(() => { checkAlerts(); if (tray) updateTray(); }, 60_000);
  setTimeout(() => runDataUpdate(), 8000);
  setInterval(() => runDataUpdate(), 12 * 3600 * 1000);
  scheduleUpdates();
  // Dev-only hook used for automated screenshots; inert unless the env var is set.
  if (process.env.ZZZ_DEVSCRIPT) require(process.env.ZZZ_DEVSCRIPT)({ app, win, ipcMain, queueOcr, nativeImage, runDataUpdate, dataStatus, store, fetchNotes, checkAlerts, saveStore, send, runCheckin, getChallenges, pruneFailedShots, transfer, fetchSignals, checkSignalAlerts, checkUpdates, setUpdateFetch: (fn) => { updateFetch = fn; } });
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
  Promise.race([hoyo.flush(), new Promise((r) => setTimeout(r, 1500))]).finally(() => app.quit());
});
app.on('window-all-closed', async () => {
  stopCapture(); hoyo.closeApiWindow();
  await Promise.race([ocr.terminate().catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);
  app.quit();
});
