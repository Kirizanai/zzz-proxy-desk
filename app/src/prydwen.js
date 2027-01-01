'use strict';
/**
 * Prydwen.gg build guides, shown next to the official HoYoLAB guide in "Comparar guías", with credit and a
 * link. What the app reads, and how often, is what was proposed to Prydwen in December 2026:
 *   - only two public pages: the agents list (to find each agent's page) and one agent's page;
 *   - an agent's page only when the person has the Prydwen column on and opens that agent;
 *   - each page at most once a week, never their API, 10 s between requests (their robots.txt);
 *   - what it reads stays on this computer; nothing from Prydwen ships with the app.
 * The page's HTML is parsed in the app window (DOMParser, which runs nothing and loads nothing). This module
 * fetches, and checks what the window hands back before it is kept.
 */
const HOST = 'https://www.prydwen.gg';
const INDEX_PATH = '/zenless/characters';
const WEEK_MS = 7 * 24 * 3600e3;
const MONTH_MS = 30 * 24 * 3600e3; // an agent's guide that was found is read again at most once a month
const MANUAL_MS = 3600e3;          // "Volver a leer Prydwen": one page, at most once an hour
const RETRY_MS = 24 * 3600e3;     // a page that could not be read is tried again after a day, not on every view
const GAP_MS = 10e3;              // robots.txt: Crawl-delay: 10
const TIMEOUT_MS = 30e3;
const MAX_BYTES = 6e6;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+){0,7}$/;

const indexUrl = () => HOST + INDEX_PATH;
const pageUrl = (slug) => `${HOST}${INDEX_PATH}/${slug}`;

/** One request at a time, 10 s apart, only to the two kinds of page above. */
function createFetcher({ fetchImpl, userAgent, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  let last = -Infinity;
  let queue = Promise.resolve();
  async function getText(url) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
    try {
      const res = await fetchImpl(url, { headers: { 'user-agent': userAgent, accept: 'text/html' }, signal: ctl.signal });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
      const finalUrl = res.url || url;
      if (!finalUrl.startsWith(HOST + INDEX_PATH)) throw new Error('redirected away from the agents pages');
      const text = await res.text();
      if (text.length > MAX_BYTES) throw new Error('page too large');
      return text;
    } finally { clearTimeout(timer); }
  }
  function spaced(url) {
    const run = queue.then(async () => {
      const wait = last + GAP_MS - now();
      if (wait > 0) await sleep(wait);
      try { return await getText(url); } finally { last = now(); }
    });
    queue = run.catch(() => {});
    return run;
  }
  return {
    /** ms until a new read could start (the 10 s gap after the last one), for the window's countdown. */
    waitMs: () => Math.max(0, last + GAP_MS - now()),
    index: () => spaced(indexUrl()),
    agent: (slug) => {
      if (!SLUG_RE.test(String(slug))) return Promise.reject(new Error('bad page name'));
      return spaced(pageUrl(slug));
    },
  };
}

/**
 * Whether a page may be read now. `cache` is store.prydwen; key is 'index' or an agent page name.
 * - The list of agents: once a week; a day after the last read when an agent you have is missing from it
 *   (mode 'missing'), so new agents show up soon.
 * - An agent's guide that was found: once a month. One that wasn't there yet, or failed: a day.
 * - Asked by the person (mode 'manual', the "Volver a leer Prydwen" button): once an hour.
 */
function waitFor(cache, key, mode = 'auto') {
  if (mode === 'manual') return MANUAL_MS;
  const have = key === 'index' ? !!cache?.index?.list?.length : Object.values(cache?.agents || {}).some((e) => e?.slug === key && e.data);
  if (!have) return RETRY_MS;
  if (key === 'index') return mode === 'missing' ? RETRY_MS : WEEK_MS;
  return MONTH_MS;
}
function mayFetch(cache, key, now = Date.now(), mode = 'auto') {
  const at = cache?.fetched?.[key];
  return !at || now - at >= waitFor(cache, key, mode);
}
/** ms until the person may ask again for this page (0 = now). */
function manualIn(cache, key, now = Date.now()) {
  const at = cache?.fetched?.[key];
  return at ? Math.max(0, at + MANUAL_MS - now) : 0;
}

// ---- checks on what the window parsed (it is our own code, but the text came from a web page)
const str = (v, max = 120) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const num = (v) => (Number.isFinite(Number(v)) ? Math.round(Math.min(1000, Math.max(0, Number(v))) * 100) / 100 : null);
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

function cleanIndex(v) {
  return list(v, 300).map((x) => ({ slug: str(x?.slug, 80), name: str(x?.name, 80) }))
    .filter((x) => SLUG_RE.test(x.slug) && x.name);
}

function cleanAgent(d) {
  if (!d || typeof d !== 'object') return null;
  const out = {
    engines: list(d.engines, 12).map((e) => ({ name: str(e?.name), sup: str(e?.sup, 12), pct: num(e?.pct) })).filter((e) => e.name),
    sets: list(d.sets, 8).map((s) => ({
      name: str(s?.name), pct: num(s?.pct),
      twoPc: list(s?.twoPc, 8).map((o) => ({ names: list(o?.names, 6).map((n) => str(n)).filter(Boolean), recommended: o?.recommended === true })).filter((o) => o.names.length),
    })).filter((s) => s.name),
    mains: {},
    subs: str(d.subs, 300),
    endgame: list(d.endgame, 16).map((x) => ({ stat: str(x?.stat, 60), note: str(x?.note, 120), value: str(x?.value, 60) })).filter((x) => x.stat && x.value),
    variants: Math.min(9, Math.max(1, Number(d.variants) || 1)),
  };
  for (const slot of ['Drive4', 'Drive5', 'Drive6']) out.mains[slot] = str(d.mains?.[slot], 160);
  const empty = !out.engines.length && !out.sets.length && !out.subs && !Object.values(out.mains).some(Boolean);
  return empty ? null : out;
}

module.exports = { createFetcher, mayFetch, manualIn, cleanIndex, cleanAgent, indexUrl, pageUrl, SLUG_RE, WEEK_MS, MONTH_MS, MANUAL_MS, RETRY_MS, GAP_MS };
