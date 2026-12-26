'use strict';
/**
 * Every connection the app makes, for Ajustes → "Actividad": when, which site, what for, and how it went.
 * It is read from Electron's network layer (session.webRequest) of every session the app uses, so a request cannot
 * leave the app without showing up here. Only the site (host) is kept: never the path, query strings, cookies,
 * headers or bodies, so nothing personal (UIDs, tokens) ends up in the list.
 */
const MAX = 400;              // entries kept
const MERGE_MS = 15e3;        // repeated requests to the same site for the same purpose fold into one line

// Site (and, for HoYoLAB, the kind of request) -> what it is for. Keys are shown through the window's i18n (act.p.*).
const PURPOSES = [
  [/^sg-public-api\.hoyolab\.com$/, /game_record_zzz\/api\/zzz\/note/, 'notes'],
  [/^sg-public-api\.hoyolab\.com$/, /game_record_zzz\/api\/zzz\/hadal/, 'challenges'],
  [/^sg-public-api\.hoyolab\.com$/, /nap_cultivate_tool/, 'builds'],
  [/^sg-public-api\.hoyolab\.com$/, /nap_gacha_record/, 'signals'],
  [/^sg-public-api\.hoyolab\.com$/, /luna/, 'checkin'],
  [/^sg-act-public-api\.hoyolab\.com$/, null, 'checkin'],
  [/^public-operation-nap\.hoyoverse\.com$/, /gacha/, 'signals'],
  [/^public-operation-nap\.hoyoverse\.com$/, /cdkey/, 'codes'],
  [/^zenless\.hoyoverse\.com$/, null, 'codes'],
  [/^bbs-api-os\.hoyolab\.com$/, null, 'account'],
  [/^act\.hoyolab\.com$/, null, 'hoyoPage'],
  [/(^|\.)(hoyolab|hoyoverse|mihoyo)\.com$/, /(login|account|passport|sdk)/i, 'login'],
  [/^act-webstatic\.hoyoverse\.com$/, null, 'images'],
  [/(^|\.)(hoyolab|hoyoverse)\.com$/, null, 'hoyolab'],
  [/^enka\.network$/, /^\/ui\//, 'gameImages'], // icons of agents/W-Engines the game data does not have yet
  [/^enka\.network$/, null, 'showcase'],
  [/^www\.prydwen\.gg$/, null, 'prydwen'],
  [/^api\.github\.com$/, /\/releases/, 'updates'],
  [/^(api\.github\.com|raw\.githubusercontent\.com)$/, null, 'gameData'],
  [/^(github\.com|objects\.githubusercontent\.com)$/, null, 'github'],
  [/^hoyo-codes\.seria\.moe$/, null, 'codesList'],
];

function classify(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (!/^(https?|wss?):$/.test(u.protocol)) return null; // the app's own files and devtools are not connections
  const host = u.hostname.toLowerCase();
  const hit = PURPOSES.find(([h, p]) => h.test(host) && (!p || p.test(u.pathname)));
  return { host, purpose: hit ? hit[2] : 'other' };
}

/**
 * opts: { load(): entries, save(entries), onEvent({ kind: 'start'|'end', ...entry }) }.
 * attach(session, label) hooks one session; list() returns the entries newest first; clear() empties them.
 */
function createActivity({ load = () => [], save = () => {}, onEvent = () => {}, now = Date.now } = {}) {
  let entries = (Array.isArray(load()) ? load() : []).filter((e) => e && e.host && e.t).slice(-MAX);
  const started = new Map(); // request id -> start time
  let saveTimer = null;
  // At most one write every 2 s, even while requests keep coming (a debounce would never write during a long load).
  const persist = () => { if (!saveTimer) saveTimer = setTimeout(() => { saveTimer = null; save(entries); }, 2000); };

  function finish(details, ok, status, error) {
    const c = classify(details.url);
    if (!c) return;
    const t0 = started.get(details.id); started.delete(details.id);
    const t = now();
    const last = entries[entries.length - 1];
    const res = { ok, status: status || 0, error: error || '' };
    // Same site, same purpose, same result, a moment apart: one line with a count (a page loads many files).
    if (last && last.host === c.host && last.purpose === c.purpose && last.ok === ok && last.session === details.label && t - last.t < MERGE_MS) {
      last.count = (last.count || 1) + 1; last.t = t; if (!ok) Object.assign(last, res);
    } else {
      entries.push({ t, host: c.host, purpose: c.purpose, session: details.label, method: details.method || 'GET', ms: t0 ? t - t0 : null, count: 1, ...res });
      if (entries.length > MAX) entries = entries.slice(-MAX);
    }
    persist();
    onEvent({ kind: 'end', host: c.host, purpose: c.purpose, ok });
  }

  function attach(ses, label) {
    const filter = { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] };
    ses.webRequest.onSendHeaders(filter, (d) => {
      const c = classify(d.url); if (!c) return;
      started.set(d.id, now());
      onEvent({ kind: 'start', host: c.host, purpose: c.purpose });
    });
    ses.webRequest.onCompleted(filter, (d) => finish({ ...d, label }, d.statusCode < 400, d.statusCode));
    ses.webRequest.onErrorOccurred(filter, (d) => finish({ ...d, label }, false, 0, String(d.error || '').replace(/^net::/, '')));
  }

  return {
    attach,
    list: () => entries.slice().reverse(),
    /** Per site: how many requests, the last one, and what for. */
    summary: () => {
      const by = new Map();
      for (const e of entries) {
        const k = e.host;
        const s = by.get(k) || { host: k, count: 0, last: 0, purposes: new Set(), failed: 0 };
        s.count += e.count || 1; s.last = Math.max(s.last, e.t); s.purposes.add(e.purpose); if (!e.ok) s.failed += e.count || 1;
        by.set(k, s);
      }
      return [...by.values()].map((s) => ({ ...s, purposes: [...s.purposes] })).sort((a, b) => b.last - a.last);
    },
    clear: () => { entries = []; save(entries); },
    flush: () => { clearTimeout(saveTimer); saveTimer = null; save(entries); },
  };
}

module.exports = { createActivity, classify, PURPOSES };
