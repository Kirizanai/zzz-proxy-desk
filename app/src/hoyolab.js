'use strict';
/**
 * HoYoLAB connection (main process).
 * The person signs in on the official HoYoLAB page inside an app window; the session lives in
 * its own persistent partition on this PC. API calls run inside a hidden window on the same
 * official page, exactly like the "Guía de mejora de agente" tool does.
 * Almost everything here only reads. The calls that change something on the account are the daily check-in
 * claim (setting, off by default since 1.18.0), redeeming codes (setting, off by default) and turning on
 * Real-Time Notes (a button). None of them solves a captcha: a captcha stops the call and tells the person.
 */
const { BrowserWindow, session } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { tr } = require('./i18n');

const PARTITION = 'persist:hoyolab';
let LANG = 'es';
const hoyoLang = () => (LANG === 'en' ? 'en-us' : 'es-es');
const toolUrl = () => `https://act.hoyolab.com/zzz/gt/character-builder-h/index.html?lang=${hoyoLang()}#/`;
const API = 'https://sg-act-public-api.hoyolab.com';
const CARD_API = 'https://bbs-api-os.hoyolab.com/game_record/card/wapi';
const RECORD_URL = 'https://act.hoyolab.com/app/zzz-game-record/index.html';
// Same dynamic-secret header the official Battle Chronicle page sends with game-record requests.
const DS_SALT = '6s25p5ox5y14umn1p61aqyyvbvvl3lrt';
function ds() {
  const t = Math.floor(Date.now() / 1000);
  const r = Array.from({ length: 6 }, () => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'[crypto.randomInt(52)]).join('');
  return `${t},${r},${crypto.createHash('md5').update(`salt=${DS_SALT}&t=${t}&r=${r}`).digest('hex')}`;
}
function recordHeaders() {
  return { 'x-rpc-app_version': '1.5.0', 'x-rpc-client_type': '5', 'x-rpc-language': hoyoLang(), 'x-rpc-lang': hoyoLang(), ds: ds() };
}
function setLang(l) {
  const next = l === 'en' ? 'en' : 'es';
  if (next === LANG) return;
  LANG = next;
  closeApiWindow(); // the page language is part of its URL
  closeRedeemWindow();
}
const BATCH = 10; // batch_avatar_detail_v2 rejects more than 10 agents per call

let apiWin = null;
let apiReady = null;
let apiGen = 0;
let idleTimer = null;

let uaSet = false;
function webPrefs() {
  if (!uaSet) {
    // Present as regular Chrome so the official login page treats this like a browser tab.
    const ses = session.fromPartition(PARTITION);
    ses.setUserAgent(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`);
    uaSet = true;
  }
  return { partition: PARTITION, contextIsolation: true, nodeIntegration: false, sandbox: true };
}

// The app's own files: if they disappear while it runs (an old portable build deleted them), HoYoLAB windows
// cannot start, and restarting the app is the fix.
const appFilesOk = () => ['../renderer/index.html', '../data/manifest.json'].every((f) => fs.existsSync(path.join(__dirname, f)));
function loadError(e) {
  const m = String(e?.message || e);
  if (/ERR_(INTERNET|NAME|TUNNEL|CONNECTION|TIMED|NETWORK|ADDRESS|PROXY)/.test(m)) return new Error(tr(LANG, 'hoyo.offline'));
  if (!appFilesOk()) return new Error(tr(LANG, 'hoyo.filesGone'));
  return new Error(tr(LANG, 'hoyo.openFail', (m.match(/ERR_[A-Z_]+/) || ['?'])[0]));
}
/** Opens a hidden window on an official page, trying twice; a window that failed is always closed. */
async function loadHidden(url) {
  let last;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 2500));
    const w = new BrowserWindow({ show: false, width: 800, height: 600, webPreferences: webPrefs() });
    w.webContents.setAudioMuted(true);
    try {
      await w.loadURL(url);
      return w;
    } catch (e) {
      last = e;
      try { w.destroy(); } catch { /* noop */ }
    }
  }
  throw loadError(last);
}
function ensureApiWindow() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(closeApiWindow, 3 * 60_000);
  if (apiReady && !(apiWin && apiWin.isDestroyed())) return apiReady; // ready, or still loading
  const gen = ++apiGen;
  apiWin = null;
  apiReady = loadHidden(toolUrl()).then((w) => {
    if (gen !== apiGen) { w.destroy(); throw new Error(tr(LANG, 'hoyo.openFail', 'closed')); }
    apiWin = w;
    w.webContents.on('render-process-gone', () => { if (apiWin === w) { apiWin = null; apiReady = null; } });
    return w;
  }).catch((e) => { if (gen === apiGen) apiReady = null; throw e; });
  return apiReady;
}
function closeApiWindow() {
  apiGen++;
  try { if (apiWin && !apiWin.isDestroyed()) apiWin.destroy(); } catch { /* noop */ }
  apiWin = null; apiReady = null;
}

/** Run one request from inside the official page (same origin, same cookies). */
async function api(method, path, body, { base = API, headers = {} } = {}) {
  const w = await ensureApiWindow();
  const init = { method, credentials: 'include', headers: { 'x-rpc-lang': hoyoLang(), ...headers } };
  if (body) { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(body); }
  const code = `fetch(${JSON.stringify(base + path)}, ${JSON.stringify(init)}).then(r => r.json()).catch(e => ({ retcode: -1, message: String(e) }))`;
  const r = await w.webContents.executeJavaScript(code, false);
  if (!r || r.retcode !== 0) {
    const err = new Error(r?.retcode === -1 ? tr(LANG, 'hoyo.offline') : r?.message || tr(LANG, 'hoyo.badReply'));
    err.retcode = r?.retcode;
    throw err;
  }
  return r.data;
}

async function status() {
  try {
    const d = await api('GET', `/common/badge/v1/login/info?game_biz=nap_global&lang=${hoyoLang()}&ts=${Date.now()}`);
    if (!d?.game_uid) return { connected: false, reason: tr(LANG, 'hoyo.noZzz') };
    return { connected: true, uid: String(d.game_uid), region: d.region, nickname: d.nickname, level: d.level };
  } catch (e) {
    return { connected: false, reason: e.retcode === -100 || /login|sesi/i.test(e.message) ? null : e.message };
  }
}

/** Shows the official page so the person can sign in. Resolves with the status once the window closes. */
function openLogin(parent, onConnected) {
  return new Promise((resolve) => {
    const w = new BrowserWindow({
      parent, width: 1200, height: 820, title: tr(LANG, 'hoyo.loginTitle'), autoHideMenuBar: true,
      backgroundColor: '#111', webPreferences: webPrefs(),
    });
    // OAuth providers (Google, Apple…) open popups: keep them in the same session.
    w.webContents.setWindowOpenHandler(() => ({ action: 'allow', overrideBrowserWindowOptions: { parent: w, autoHideMenuBar: true, webPreferences: webPrefs() } }));
    w.loadURL(toolUrl());
    let done = false;
    const poll = setInterval(async () => {
      if (done) return;
      const st = await status();
      if (st.connected && !done) {
        done = true; clearInterval(poll);
        await flush();
        onConnected?.(st);
        setTimeout(() => { if (!w.isDestroyed()) w.close(); }, 1200);
      }
    }, 3000);
    w.on('closed', async () => { clearInterval(poll); resolve(await status()); });
  });
}

/** Every owned agent with full detail (discs, W-Engine, official plan). */
async function fetchAll(st, onProgress) {
  const q = `uid=${encodeURIComponent(st.uid)}&region=${encodeURIComponent(st.region)}`;
  const basic = await api('GET', `/event/nap_cultivate_tool/user/avatar_basic_list?${q}`);
  const owned = (basic?.list || []).filter((x) => x.unlocked).map((x) => x.avatar.id);
  const details = [];
  for (let i = 0; i < owned.length; i += BATCH) {
    const chunk = owned.slice(i, i + BATCH);
    onProgress?.({ done: i, total: owned.length });
    const d = await api('POST', `/event/nap_cultivate_tool/user/batch_avatar_detail_v2?${q}`, {
      avatar_list: chunk.map((id) => ({ avatar_id: id, is_teaser: false, teaser_need_weapon: false, teaser_sp_skill: false })),
    });
    details.push(...(d?.list || []));
    await new Promise((r) => setTimeout(r, 350));
  }
  onProgress?.({ done: owned.length, total: owned.length });
  return { owned: owned.length, details };
}

/** Official guide for an agent you do not own (the tool's "teaser" mode). */
async function guideDetail(st, agentId) {
  const q = `uid=${encodeURIComponent(st.uid)}&region=${encodeURIComponent(st.region)}`;
  const d = await api('POST', `/event/nap_cultivate_tool/user/batch_avatar_detail_v2?${q}`, {
    avatar_list: [{ avatar_id: Number(agentId), is_teaser: true, teaser_need_weapon: true, teaser_sp_skill: false }],
  });
  return d?.list?.[0] || null;
}

async function calc(st, body) {
  const q = `uid=${encodeURIComponent(st.uid)}&region=${encodeURIComponent(st.region)}`;
  return api('POST', `/event/nap_cultivate_tool/user/avatar_calc?${q}`, body);
}

async function icons(st) {
  const q = `uid=${encodeURIComponent(st.uid)}&region=${encodeURIComponent(st.region)}`;
  return api('GET', `/event/nap_cultivate_tool/user/icon_info?${q}`);
}

/** Real-time notes: battery, daily engagement, scratch card, video store, weeklies, Suibian Temple. */
async function notes(st) {
  const q = `server=${encodeURIComponent(st.region)}&role_id=${encodeURIComponent(st.uid)}`;
  return api('GET', `/event/game_record_zzz/api/zzz/note?${q}`, null, { headers: recordHeaders() });
}

/** Shiyu Defense of the current (or previous) period. */
async function shiyu(st, previous = false) {
  const q = `server=${encodeURIComponent(st.region)}&role_id=${encodeURIComponent(st.uid)}&schedule_type=${previous ? 2 : 1}`;
  return api('GET', `/event/game_record_zzz/api/zzz/hadal_info_v2?${q}`, null, { headers: recordHeaders() });
}
/** Deadly Assault of the current (or previous) period. */
async function assault(st, previous = false) {
  const q = `uid=${encodeURIComponent(st.uid)}&region=${encodeURIComponent(st.region)}&schedule_type=${previous ? 2 : 1}`;
  return api('GET', `/event/game_record_zzz/api/zzz/hadal_mem_detail_v2?${q}`, null, { headers: recordHeaders() });
}

// Signal Search records: HoYoLAB's official "Signal Search" tool (S-Rank list, pity and resources).
const GACHA = '/event/nap_gacha_record/api/zzz';
const GACHA_PAGE = () => `https://act.hoyolab.com/zzz/event/gacha-record/index.html?lang=${hoyoLang()}`;
const gachaQ = (st) => `uid=${encodeURIComponent(st.uid)}&region=${encodeURIComponent(st.region)}&lang=${hoyoLang()}`;
async function gachaIndex(st) { return api('GET', `${GACHA}/index?${gachaQ(st)}`); }
async function gachaCurrent(st, type) { return api('GET', `${GACHA}/cur_pool_stat?${gachaQ(st)}&gacha_type=${Number(type)}`); }
async function gachaHistory(st, type, vers) {
  const v = vers.filter((x) => /^\d+\.\d+$/.test(x)).join(',');
  return api('GET', `${GACHA}/hist_pool_stat?${gachaQ(st)}&gacha_type=${Number(type)}&vers=${v}`); // validated above: digits, dots and commas only
}
function openGachaPage(parent) {
  const w = new BrowserWindow({ parent, width: 1280, height: 860, title: 'HoYoLAB', autoHideMenuBar: true, backgroundColor: '#111', webPreferences: webPrefs() });
  w.loadURL(GACHA_PAGE());
}

// HoYoLAB daily check-in for ZZZ (the "luna" sign-in page). It resets at 00:00 UTC+8.
const SIGN_BASE = 'https://sg-public-api.hoyolab.com/event/luna/zzz/os';
const SIGN_ACT = 'e202406031448091';
const SIGN_PAGE = `https://act.hoyolab.com/bbs/event/signin/zzz/${SIGN_ACT}.html?act_id=${SIGN_ACT}`;
const signHeaders = () => ({ 'x-rpc-signgame': 'zzz' });
async function checkinInfo() {
  const q = `act_id=${SIGN_ACT}&lang=${hoyoLang()}`;
  const [info, home] = await Promise.all([
    api('GET', `/info?${q}`, null, { base: SIGN_BASE, headers: signHeaders() }),
    api('GET', `/home?${q}`, null, { base: SIGN_BASE, headers: signHeaders() }).catch(() => null),
  ]);
  return { info, home };
}
/** Claims today's reward. Returns { ok, already, captcha }. Never tries to solve a verification. */
async function checkinClaim() {
  try {
    const r = await api('POST', `/sign?act_id=${SIGN_ACT}&lang=${hoyoLang()}`, { act_id: SIGN_ACT, lang: hoyoLang() }, { base: SIGN_BASE, headers: signHeaders() });
    const gt = r?.gt_result;
    // Same test genshin.py uses: a verification puzzle was requested instead of claiming.
    if (gt && gt.risk_code !== 0 && gt.gt && gt.challenge && gt.success !== 0) return { ok: false, captcha: true };
    return { ok: true };
  } catch (e) {
    if (e.retcode === -5003) return { ok: true, already: true }; // already checked in today
    throw e;
  }
}
function openCheckinPage(parent) {
  const w = new BrowserWindow({ parent, width: 1000, height: 820, title: 'HoYoLAB', autoHideMenuBar: true, backgroundColor: '#111', webPreferences: webPrefs() });
  w.loadURL(SIGN_PAGE);
}

// ---------------------------------------------------------------- redemption codes
// Codes are redeemed from inside the official redemption page, exactly as its own "Redeem" button does.
// That page signs in with the HoYoverse account (cookies on hoyoverse.com), which can differ from the
// HoYoLAB sign-in: the person signs in there once, in this same session. Never solves a verification.
const REDEEM_PAGE = 'https://zenless.hoyoverse.com/redemption';
const REDEEM_API = 'https://public-operation-nap.hoyoverse.com/common/apicdkey/api/webExchangeCdkeyRisk';
let redeemWin = null;
let redeemReady = null;
let redeemIdle = null;
let redeemGen = 0;
const redeemLang = () => (LANG === 'en' ? 'en' : 'es');
function ensureRedeemWindow() {
  clearTimeout(redeemIdle);
  redeemIdle = setTimeout(closeRedeemWindow, 2 * 60_000);
  if (redeemReady && !(redeemWin && redeemWin.isDestroyed())) return redeemReady;
  const gen = ++redeemGen;
  redeemWin = null;
  redeemReady = loadHidden(`${REDEEM_PAGE}?lang=${redeemLang()}`).then((w) => {
    if (gen !== redeemGen) { w.destroy(); throw new Error(tr(LANG, 'hoyo.openFail', 'closed')); }
    redeemWin = w;
    w.webContents.on('render-process-gone', () => { if (redeemWin === w) { redeemWin = null; redeemReady = null; } });
    return w;
  }).catch((e) => { if (gen === redeemGen) redeemReady = null; throw e; });
  return redeemReady;
}
function closeRedeemWindow() {
  redeemGen++;
  try { if (redeemWin && !redeemWin.isDestroyed()) redeemWin.destroy(); } catch { /* noop */ }
  redeemWin = null; redeemReady = null;
}
/** Redeems one code for this game account (st = { uid, region }). Returns the raw answer { retcode, message, data }. */
async function redeemCode(st, code, deviceId) {
  if (!/^[A-Z0-9]{5,24}$/.test(code)) return { retcode: -2003, message: '', data: null };
  const w = await ensureRedeemWindow();
  const body = { t: Math.floor(Date.now() / 1000), lang: redeemLang(), game_biz: 'nap_global', uid: Number(st.uid), region: st.region, cdkey: code, platform: '4', device_uuid: deviceId };
  const js = `fetch(${JSON.stringify(REDEEM_API)}, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: ${JSON.stringify(JSON.stringify(body))} })
    .then((r) => r.json()).catch((e) => ({ retcode: -1, message: String(e) }))`;
  const r = await w.webContents.executeJavaScript(js, false);
  return { retcode: typeof r?.retcode === 'number' ? r.retcode : -1, message: String(r?.message || '').slice(0, 200), data: r?.data && typeof r.data === 'object' ? r.data : null };
}
/** True when this session is signed in on the redemption page (checks that its cookie exists, never reads it). */
async function redeemSignedIn() {
  try {
    const list = await session.fromPartition(PARTITION).cookies.get({ url: 'https://public-operation-nap.hoyoverse.com/', name: 'cookie_token_v2' });
    return list.length > 0;
  } catch { return false; }
}
/** Shows the official redemption page so the person can sign in. Resolves once the window closes. */
function openRedeemPage(parent, onSignedIn) {
  return new Promise((resolve) => {
    closeRedeemWindow(); // the hidden copy reloads with the new sign-in next time
    const w = new BrowserWindow({ parent, width: 1100, height: 820, title: tr(LANG, 'codes.loginTitle'), autoHideMenuBar: true, backgroundColor: '#111', webPreferences: webPrefs() });
    w.webContents.setWindowOpenHandler(() => ({ action: 'allow', overrideBrowserWindowOptions: { parent: w, autoHideMenuBar: true, webPreferences: webPrefs() } }));
    w.loadURL(`${REDEEM_PAGE}?lang=${redeemLang()}`);
    let done = false;
    const was = redeemSignedIn();
    const poll = setInterval(async () => {
      if (done || !(await redeemSignedIn()) || (await was)) return;
      done = true; clearInterval(poll);
      onSignedIn?.();
      setTimeout(() => { if (!w.isDestroyed()) w.close(); }, 1500);
    }, 3000);
    w.on('closed', async () => { clearInterval(poll); resolve(await redeemSignedIn()); });
  });
}

/** Turns on "Real-Time Notes" for ZZZ in the Battle Chronicle. Only called when the person presses the button for it. */
async function enableNotes() {
  return api('POST', '/changeDataSwitch', { switch_id: 3, is_public: true, game_id: 8 }, { base: CARD_API, headers: recordHeaders() });
}

/** Opens the official Battle Chronicle page in the signed-in HoYoLAB session. */
function openRecordPage(parent) {
  const w = new BrowserWindow({ parent, width: 1200, height: 820, title: 'HoYoLAB', autoHideMenuBar: true, backgroundColor: '#111', webPreferences: webPrefs() });
  w.webContents.setWindowOpenHandler(() => ({ action: 'allow', overrideBrowserWindowOptions: { parent: w, autoHideMenuBar: true, webPreferences: webPrefs() } }));
  w.loadURL(`${RECORD_URL}?lang=${hoyoLang()}`);
}

/** Write cookies to disk now (Chromium only does it every ~30 s, so a quick quit could lose the login). */
async function flush() {
  try { await session.fromPartition(PARTITION).cookies.flushStore(); } catch { /* noop */ }
}

async function logout() {
  closeApiWindow();
  const ses = session.fromPartition(PARTITION);
  await ses.clearStorageData();
  await ses.clearCache();
}

module.exports = { appFilesOk, gachaIndex, gachaCurrent, gachaHistory, openGachaPage, redeemCode, redeemSignedIn, openRedeemPage, closeRedeemWindow, status, openLogin, fetchAll, calc, icons, notes, enableNotes, openRecordPage, shiyu, assault, guideDetail, checkinInfo, checkinClaim, openCheckinPage, flush, logout, closeApiWindow, setLang, toolUrl };
