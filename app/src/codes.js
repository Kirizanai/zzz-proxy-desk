'use strict';
/**
 * Redemption codes for ZZZ: the person's own codes (pasted) and, when turned on, new codes from a public
 * community list (hoyo-codes.seria.moe, the list the Hoyo Buddy bot uses). Redeeming itself goes through
 * the official redemption page (hoyolab.js redeemCode); this file only reads lists and answers.
 */

const LIST_URL = 'https://hoyo-codes.seria.moe/codes?game=nap';
const CODE_RE = /^[A-Z0-9]{5,24}$/;
const MAX_PER_RUN = 15;

/** Codes typed or pasted: split on spaces, commas, semicolons and new lines; upper case; no repeats. */
function splitInput(text) {
  const out = [];
  for (const raw of String(text || '').split(/[\s,;|/]+/)) {
    const c = raw.trim().toUpperCase();
    if (CODE_RE.test(c) && !out.includes(c)) out.push(c);
  }
  return out.slice(0, MAX_PER_RUN);
}

/** The community list: { codes: [{ code, status, rewards }] } -> [{ code, rewards }] with status OK. */
function parseList(json) {
  const list = Array.isArray(json?.codes) ? json.codes : [];
  const out = [];
  for (const x of list) {
    const c = String(x?.code || '').trim().toUpperCase();
    if (!CODE_RE.test(c) || (x.status && x.status !== 'OK') || out.some((o) => o.code === c)) continue;
    out.push({ code: c, rewards: typeof x.rewards === 'string' ? x.rewards.slice(0, 200) : '' });
  }
  return out.slice(0, 40);
}

/** Codes from the list that were never tried, or whose last try should be repeated. */
function pickNew(list, tried = {}) {
  return list.filter((x) => !tried[x.code] || RETRY.has(tried[x.code].result)).slice(0, MAX_PER_RUN);
}

// Answers of the official redemption API (same table as the genshin.py library).
const VERIFY = new Set([10035, 5003, 10041, 1034]);
const INVALID = new Set([-1065, -2001, -2003, -2004, -2006, -2014]);
/** Results worth trying again later: nothing final was decided about the code. */
const RETRY = new Set(['network', 'login', 'verify', 'cooldown', 'noaccount']);

/**
 * { retcode, message, data } -> one of:
 * ok | claimed | invalid | region | level | cooldown | login | noaccount | verify | network | other
 */
function classify(r) {
  const rc = Number(r?.retcode);
  const gt = r?.data?.gt_result || null;
  if (VERIFY.has(rc) || (gt && gt.risk_code !== 0 && gt.gt && gt.challenge && gt.success !== 0)) return 'verify';
  if (rc === 0) return 'ok';
  if (rc === -2017 || rc === -2018) return 'claimed';
  if (INVALID.has(rc)) return 'invalid';
  if (rc === -2008) return 'region';
  if (rc === -2011 || rc === -2021) return 'level';
  if (rc === -2016) return 'cooldown';
  if (rc === -1071 || rc === -100 || rc === 10001) return 'login';
  if (rc === -1073) return 'noaccount';
  if (rc === -1 || Number.isNaN(rc)) return 'network';
  return 'other';
}

/** Fetches the community list. fetchFn(url, opts) -> Response. Throws on network or format errors. */
async function fetchList(fetchFn, userAgent) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetchFn(LIST_URL, { headers: { Accept: 'application/json', 'User-Agent': userAgent }, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (text.length > 512 * 1024) throw new Error('too large');
    return parseList(JSON.parse(text));
  } finally { clearTimeout(timer); }
}

module.exports = { LIST_URL, CODE_RE, MAX_PER_RUN, splitInput, parseList, pickNew, classify, fetchList, RETRY };
