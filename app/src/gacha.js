'use strict';
/**
 * Signal Search records from HoYoLAB's official "Signal Search" tool (act.hoyolab.com/zzz/event/gacha-record).
 * Three read-only endpoints signed in with the person's HoYoLAB session: index (totals, pity, resources),
 * cur_pool_stat (current and upcoming channels with their S-Ranks) and hist_pool_stat (past versions).
 * The tool lists S-Rank signals only, each with the pull it came on.
 *
 * No Electron here: the Android app uses the same code on the data it receives from the PC.
 */

// The tool's channel ids. Pity, guarantee and counters are separate per channel.
// perS / upShare: long-run averages from the game's published rates (consolidated S rate 1.6% on agent and
// Stable channels, 2% on W-Engine and Bangboo channels; 50/50 on agents, 75/25 on W-Engines, both with a
// guarantee after a loss), used only to say whether someone is above or below average.
const CHANNELS = [
  { key: 'CHARACTER_UP', num: 2, kind: 'agent', limited: true, hard: 90, perS: 62.5, upShare: 2 / 3, upRate: 0.5 },
  { key: 'WEAPON_UP', num: 3, kind: 'wengine', limited: true, hard: 80, perS: 50, upShare: 0.8, upRate: 0.75 },
  { key: 'CHARACTER_RETURN', num: 102, kind: 'agent', limited: true, hard: 90, perS: 62.5, upShare: 2 / 3, upRate: 0.5 },
  { key: 'WEAPON_RETURN', num: 103, kind: 'wengine', limited: true, hard: 80, perS: 50, upShare: 0.8, upRate: 0.75 },
  { key: 'PERMANENT', num: 1, kind: 'stable', limited: false, hard: 90, perS: 62.5 },
  { key: 'BANGBOO', num: 5, kind: 'bangboo', limited: false, hard: 80, perS: 50 },
];
const BY_KEY = Object.fromEntries(CHANNELS.map((c) => [c.key, c]));
const BY_NUM = Object.fromEntries(CHANNELS.map((c) => [c.num, c]));
const POLY_PER_TAPE = 160;
const TICKETS = { POLYCHROME: 'polychrome', RECHARGE_MONOCHROME: 'monochrome', ENCRYPTED_MASTER_TAPE: 'encrypted', MASTER_TAPE: 'master', BOOPON: 'boopon' };
const KINDS = { ItemType_Avatar: 'agent', ItemType_Weapon: 'wengine', ItemType_Bangboo: 'bangboo' };
const MAX_RECORDS = 5000;

const num = (v) => (v == null || v === '' || !isFinite(Number(v)) ? null : Number(v));
const chKey = (t) => String(t || '').replace(/^GACHA_TYPE_/, '');
const safeIcon = (u) => (typeof u === 'string' && /^https:\/\/act-webstatic\.hoyoverse\.com\/[\w./%-]+$/.test(u) ? u : null);
const clean = (s, max = 60) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
const recKey = (r) => `${r.ch}:${r.sort}`;

function recordOf(ch, ver, r) {
  const sort = num(r?.sort); const pity = num(r?.count);
  if (!r || !r.item_id || sort == null || sort < 1) return null;
  const c = BY_KEY[ch];
  return {
    ch, ver: clean(ver, 12), id: clean(r.item_id, 12), name: clean(r.name), kind: KINDS[r.item_type] || 'other',
    rarity: clean(r.rarity || 'S', 2), up: c?.limited ? !!r.is_up : null, pity: pity && pity > 0 ? pity : null,
    time: (num(r.record_time) || 0) * 1000 || null, sort, icon: safeIcon(r.icon),
  };
}

/**
 * Normalizes one full read. raw = { index, cur: {num: data}, hist: {num: [data, …]} } (the "data" of each reply).
 * Returns { snapshot, records } where records are every S-Rank found (current and past versions).
 */
function normalize(raw, at = Date.now()) {
  const idx = raw?.index || {};
  const snapshot = {
    at, curVer: clean(idx.cur_ver, 12) || null,
    totals: { pulls: num(idx.total_gacha_count) || 0, s: num(idx.total_s_count) || 0 },
    tickets: {}, channels: {}, pools: [],
  };
  for (const tk of idx.cur_tickets || []) {
    const k = TICKETS[String(tk.ticket_type || '').replace(/^GACHA_TICKET_TYPE_/, '')];
    if (k) snapshot.tickets[k] = Math.max(0, num(tk.ticket_cnt) || 0);
  }
  for (const s of idx.type_stats || []) {
    const c = BY_KEY[chKey(s.gacha_type)];
    if (!c) continue;
    snapshot.channels[c.key] = {
      total: num(s.total_count) || 0, s: num(s.s_count) || 0, up: num(s.up_count) || 0,
      avg: num(s.avr_up_count) > 0 ? num(s.avr_up_count) : null, pity: num(s.next_s_cur_times) || 0, maxLeft: num(s.new_s_max_times),
      vers: (s.has_data_vers || []).map((v) => clean(v, 12)).filter(Boolean),
    };
  }
  const records = new Map();
  const addPool = (pool, fromCur) => {
    const ch = chKey(pool.gacha_type);
    if (!BY_KEY[ch]) return;
    for (const r of pool.cur_records || []) { const x = recordOf(ch, pool.version, r); if (x) records.set(recKey(x), x); }
    if (!fromCur) return;
    const state = pool.gacha_state === 'GACHA_STATE_IN_PROGRESS' ? 'live' : pool.gacha_state === 'GACHA_STATE_NOT_START' ? 'soon' : 'ended';
    const start = (num(pool.start_ts) || 0) * 1000 || null;
    let end = (num(pool.end_ts) || 0) * 1000 || null;
    if (state === 'live' && !end && num(pool.left_end_ts)) end = at + num(pool.left_end_ts) * 1000;
    const startsAt = state === 'soon' ? (start || (num(pool.left_start_ts) ? at + num(pool.left_start_ts) * 1000 : null)) : start;
    snapshot.pools.push({
      ch, ver: clean(pool.version, 12), state, start: startsAt, end,
      featured: (pool.cur_item_list || []).map((i) => ({ id: clean(i.item_id, 12), name: clean(i.name), kind: KINDS[i.item_type] || 'other', rarity: clean(i.rarity || 'S', 2), isNew: i.up_tag === 'UP_TAG_NEW', icon: safeIcon(i.icon) })).filter((i) => i.id),
    });
  };
  for (const data of Object.values(raw?.cur || {})) for (const p of data?.list || []) addPool(p, true);
  for (const list of Object.values(raw?.hist || {})) for (const data of list || []) for (const p of data?.list || []) addPool(p, false);
  return { snapshot, records: [...records.values()] };
}

/** Adds fresh records to the saved ones (nothing is ever removed). Returns { records, added }. */
function mergeRecords(saved = [], fresh = []) {
  const map = new Map(saved.map((r) => [recKey(r), r]));
  const added = [];
  for (const r of fresh) {
    const k = recKey(r);
    const old = map.get(k);
    if (!old) { map.set(k, r); added.push(r); } else map.set(k, { ...old, ...r, name: r.name || old.name, icon: r.icon || old.icon });
  }
  const records = [...map.values()].sort((a, b) => (a.ch === b.ch ? b.sort - a.sort : (b.time || 0) - (a.time || 0))).slice(0, MAX_RECORDS);
  added.sort((a, b) => (a.time || 0) - (b.time || 0));
  return { records, added };
}

/** Which versions still need their past-version list (the current version comes with cur_pool_stat). */
function missingHistory(snapshot, done = {}) {
  const out = {};
  for (const [key, ch] of Object.entries(snapshot?.channels || {})) {
    const vers = (ch.vers || []).filter((v) => v !== snapshot.curVer && !done[`${key}:${v}`]);
    if (vers.length) out[BY_KEY[key].num] = vers;
  }
  return out;
}

/** 50/50 history of a limited channel, oldest first. */
function fiftyFifty(records) {
  let guaranteed = false; let won = 0; let lost = 0; let sure = 0;
  const marks = new Map(); // sort -> 'won' | 'lost' | 'sure'
  for (const r of [...records].sort((a, b) => a.sort - b.sort)) {
    if (guaranteed) { sure++; marks.set(r.sort, r.up ? 'sure' : 'lost'); guaranteed = !r.up; continue; }
    if (r.up) { won++; marks.set(r.sort, 'won'); } else { lost++; marks.set(r.sort, 'lost'); guaranteed = true; }
  }
  return { won, lost, sure, guaranteed, marks };
}

const round1 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 10) / 10);
function verdict(mine, expected) {
  if (mine == null || !expected) return null;
  const r = mine / expected;
  return r <= 0.92 ? 'better' : r >= 1.08 ? 'worse' : 'average';
}

// ---- savings: how many Polychromes come in per week, to say when a pull goal is reached
// Pull currency in Polychromes: loose Polychromes + 160 per Encrypted Master Tape. A pull on an exclusive channel spends
// one tape, so what came in between two reads = change in that currency + 160 × pulls made on those channels.
// Anything else the Polychromes went to (battery refills, Master Tapes) counts against it: it is net savings.
const DAY_MS = 86400e3;
const TAPE_CHANNELS = CHANNELS.filter((c) => c.limited).map((c) => c.key);
function savingsPoint(snap) {
  if (!snap || !(num(snap.at) > 0)) return null;
  const tk = snap.tickets || {};
  return { t: num(snap.at), cur: (tk.polychrome || 0) + POLY_PER_TAPE * (tk.encrypted || 0), pulls: TAPE_CHANNELS.reduce((n, k) => n + (snap.channels?.[k]?.total || 0), 0) };
}
const goodPoint = (p) => p && num(p.t) > 0 && num(p.cur) != null && num(p.pulls) != null;
function cleanSavings(list) {
  return (Array.isArray(list) ? list.slice(-400) : []).filter(goodPoint)
    .map((p) => ({ t: num(p.t), cur: Math.max(0, Math.min(1e8, num(p.cur))), pulls: Math.max(0, Math.min(1e7, num(p.pulls))) }))
    .sort((a, b) => a.t - b.t);
}
/** The list with this read added: one point per day (the latest), at most 400. */
function addSavingsPoint(list, snap) {
  const out = cleanSavings(list);
  const p = savingsPoint(snap);
  if (!p) return out;
  const last = out[out.length - 1];
  if (last && p.t < last.t) return out;
  if (last && Math.floor(last.t / DAY_MS) === Math.floor(p.t / DAY_MS)) out[out.length - 1] = p; else out.push(p);
  return out.slice(-400);
}
/** Net Polychromes saved per week over the last five weeks; null rate until the reads span a week. */
function savingsRate(list) {
  const pts = cleanSavings(list);
  if (!pts.length) return { perWeek: null, days: 0 }; // nothing kept yet: the view says it is gathering
  const last = pts[pts.length - 1];
  const base = pts.find((p) => last.t - p.t <= 35 * DAY_MS) || last;
  const days = (last.t - base.t) / DAY_MS;
  if (days < 7) return { perWeek: null, days: Math.floor(days) };
  const gain = (last.cur - base.cur) + POLY_PER_TAPE * Math.max(0, last.pulls - base.pulls);
  return { perWeek: Math.round((gain / days) * 7), days: Math.round(days), from: base.t, to: last.t };
}

/**
 * Everything the "Señales" view shows, from the saved state { snapshot, records }.
 * opts.includeMono counts Monochromes as Polychromes in the planner.
 */
function analyze(state, { now = Date.now(), includeMono = false } = {}) {
  const snap = state?.snapshot;
  if (!snap) return null;
  const all = state.records || [];
  const tk = snap.tickets || {};
  const poly = (tk.polychrome || 0) + (includeMono ? tk.monochrome || 0 : 0);
  const tapes = tk.encrypted || 0;
  const have = tapes + Math.floor(poly / POLY_PER_TAPE);
  const savings = savingsRate(state.savings);
  const channels = [];
  for (const c of CHANNELS) {
    const st = snap.channels?.[c.key];
    const pools = (snap.pools || []).filter((p) => p.ch === c.key && p.state !== 'ended')
      .map((p) => {
        const gotIds = p.state === 'live' ? p.featured.filter((f) => all.some((r) => r.ch === c.key && r.id === f.id && r.time && (!p.start || r.time >= p.start) && (!p.end || r.time <= p.end))).map((f) => f.id) : [];
        return { ...p, endsIn: p.end ? Math.max(0, p.end - now) : null, startsIn: p.start && p.state === 'soon' ? Math.max(0, p.start - now) : null, gotIds, got: gotIds.length > 0 };
      });
    if (!st && !pools.length) continue;
    const recs = all.filter((r) => r.ch === c.key).sort((a, b) => b.sort - a.sort);
    if (!(st?.total) && !recs.length && !pools.some((p) => p.state === 'live')) continue;
    const ff = c.limited ? fiftyFifty(recs) : null;
    const complete = st ? recs.length >= st.s : true;
    const spent = recs.length ? recs[0].sort : null; // pulls up to the last S
    const perS = recs.length && complete ? round1(spent / recs.length) : st?.s ? round1((st.total - (st.pity || 0)) / st.s) : null;
    const lastUp = c.limited ? recs.find((r) => r.up) : null;
    const ups = c.limited ? (st?.up ?? recs.filter((r) => r.up).length) : null;
    const perUp = c.limited ? (st?.avg ?? (lastUp && ups ? round1(lastUp.sort / ups) : null)) : null;
    const played = ff ? ff.won + ff.lost : 0;
    const ch = {
      key: c.key, kind: c.kind, limited: c.limited, hard: c.hard,
      total: st?.total || 0, s: st?.s ?? recs.length, up: ups, pity: st?.pity || 0,
      maxLeft: st?.maxLeft ?? Math.max(0, c.hard - (st?.pity || 0)),
      records: recs, complete, pools,
      luck: {
        perS, perSExpected: c.perS, sVerdict: verdict(perS, c.perS),
        perUp, perUpExpected: c.limited ? round1(c.perS / c.upShare) : null, upVerdict: c.limited ? verdict(perUp, c.perS / c.upShare) : null,
        won: ff?.won ?? null, lost: ff?.lost ?? null, sure: ff?.sure ?? null,
        winRate: played ? Math.round((ff.won / played) * 100) : null, winExpected: c.limited ? Math.round(c.upRate * 100) : null,
        best: recs.length ? Math.min(...recs.map((r) => r.pity || Infinity)) : null,
        worst: recs.length ? Math.max(...recs.map((r) => r.pity || 0)) : null,
      },
      guaranteed: c.limited ? (recs.length ? ff.guaranteed : null) : null,
      marks: ff ? Object.fromEntries(ff.marks) : {},
    };
    if (c.limited) {
      const toS = ch.maxLeft;
      const toUp = toS + (ch.guaranteed ? 0 : c.hard);
      const short = Math.max(0, toUp - have);
      ch.plan = { have, tapes, poly, toS, toUp, enoughS: have >= toS, enoughUp: have >= toUp, short, shortS: Math.max(0, toS - have),
        polyNeeded: Math.max(0, short * POLY_PER_TAPE - (poly % POLY_PER_TAPE)), polyNeededS: Math.max(0, Math.max(0, toS - have) * POLY_PER_TAPE - (poly % POLY_PER_TAPE)) };
      // At the saving rate, when each goal is reached (null: not saving, or no rate yet).
      const eta = (need) => (need <= 0 ? now : savings?.perWeek > 0 ? now + Math.ceil(need / (savings.perWeek / 7)) * DAY_MS : null);
      ch.plan.etaS = ch.plan.enoughS ? null : eta(ch.plan.polyNeededS);
      ch.plan.etaUp = ch.plan.enoughUp ? null : eta(ch.plan.polyNeeded);
    }
    channels.push(ch);
  }
  const latest = [...all].sort((a, b) => (b.time || 0) - (a.time || 0) || b.sort - a.sort).slice(0, 12);
  return { at: snap.at, curVer: snap.curVer, totals: snap.totals, tickets: { ...tk }, includeMono, channels, latest, savings };
}

/** Rows for a CSV/JSON export, oldest first per channel. */
function exportRows(state) {
  return [...(state?.records || [])].sort((a, b) => (a.ch === b.ch ? a.sort - b.sort : CHANNELS.findIndex((c) => c.key === a.ch) - CHANNELS.findIndex((c) => c.key === b.ch)))
    .map((r) => ({ channel: r.ch, version: r.ver, date: r.time ? new Date(r.time).toISOString() : '', id: r.id, name: r.name, kind: r.kind, pity: r.pity, featured: r.up, pullNumber: r.sort }));
}
function toCSV(rows, headers) {
  const esc = (v) => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s; };
  const keys = Object.keys(headers);
  return [keys.map((k) => esc(headers[k])).join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\r\n') + '\r\n';
}

/** Strict check of data that came from elsewhere (the PC transfer): keeps only well-formed fields. */
function sanitizeState(x) {
  if (!x || typeof x !== 'object' || !x.snapshot || typeof x.snapshot !== 'object') return null;
  const s = x.snapshot;
  const n0 = (v) => Math.max(0, Math.min(1e7, num(v) || 0));
  const snapshot = {
    at: num(s.at) > 0 ? num(s.at) : Date.now(), curVer: s.curVer ? clean(s.curVer, 12) : null,
    totals: { pulls: n0(s.totals?.pulls), s: n0(s.totals?.s) }, tickets: {}, channels: {}, pools: [],
  };
  for (const k of Object.values(TICKETS)) if (s.tickets && k in s.tickets) snapshot.tickets[k] = n0(s.tickets[k]);
  for (const c of CHANNELS) {
    const v = s.channels?.[c.key];
    if (!v || typeof v !== 'object') continue;
    snapshot.channels[c.key] = { total: n0(v.total), s: n0(v.s), up: n0(v.up), avg: num(v.avg) == null ? null : n0(v.avg), pity: Math.min(c.hard, n0(v.pity)), maxLeft: Math.min(c.hard, n0(v.maxLeft ?? c.hard)), vers: Array.isArray(v.vers) ? v.vers.slice(0, 60).map((y) => clean(y, 12)) : [] };
  }
  for (const p of Array.isArray(s.pools) ? s.pools.slice(0, 40) : []) {
    if (!BY_KEY[p?.ch] || !['live', 'soon', 'ended'].includes(p.state)) continue;
    snapshot.pools.push({ ch: p.ch, ver: clean(p.ver, 12), state: p.state, start: num(p.start) || null, end: num(p.end) || null,
      featured: (Array.isArray(p.featured) ? p.featured.slice(0, 8) : []).map((f) => ({ id: clean(f?.id, 12), name: clean(f?.name), kind: ['agent', 'wengine', 'bangboo'].includes(f?.kind) ? f.kind : 'other', rarity: clean(f?.rarity || 'S', 2), isNew: !!f?.isNew, icon: safeIcon(f?.icon) })).filter((f) => f.id) });
  }
  const records = [];
  for (const r of Array.isArray(x.records) ? x.records.slice(0, MAX_RECORDS) : []) {
    if (!BY_KEY[r?.ch] || !(num(r.sort) >= 1) || !r.id) continue;
    records.push({ ch: r.ch, ver: clean(r.ver, 12), id: clean(r.id, 12), name: clean(r.name), kind: ['agent', 'wengine', 'bangboo'].includes(r.kind) ? r.kind : 'other', rarity: clean(r.rarity || 'S', 2),
      up: BY_KEY[r.ch].limited ? !!r.up : null, pity: num(r.pity) > 0 ? Math.min(100, num(r.pity)) : null, time: num(r.time) || null, sort: num(r.sort), icon: safeIcon(r.icon) });
  }
  return { snapshot, records, savings: cleanSavings(x.savings) };
}

module.exports = { CHANNELS, BY_KEY, BY_NUM, POLY_PER_TAPE, normalize, mergeRecords, missingHistory, fiftyFifty, analyze, exportRows, toCSV, sanitizeState, recKey, savingsPoint, addSavingsPoint, savingsRate };
