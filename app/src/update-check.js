'use strict';
/**
 * "There is a new version": the PC app and the Android app ask GitHub's public API (no account, no token)
 * for the releases of the public repository, take the newest one of their own kind (pc-v… / android-v…)
 * and compare it with the version they are running. Nothing is downloaded or installed: the app only links
 * to the release page, built here from the tag (the API's own links are not used).
 * Pure functions, shared by app/src/main.js (PC) and mobile/src/apk-bridge.js (phone).
 */

const REPO = 'Kirizanai/zzz-proxy-desk';
const RELEASES_URL = `https://api.github.com/repos/${REPO}/releases?per_page=10`;
const EVERY = 6 * 3600 * 1000; // check on start and then every 6 hours
const VERSION_RE = /^\d{1,4}(\.\d{1,4}){1,3}$/;
const MAX_NOTES = 6;
const MAX_NOTE_LEN = 160;

const isVersion = (v) => typeof v === 'string' && VERSION_RE.test(v);

/** Numeric compare of dotted versions: 1.9.0 < 1.15.2. Missing parts count as 0. */
function cmpVersion(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

/** Markdown line -> plain text (the app shows it as text, never as HTML). */
function plain(s) {
  return String(s)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]+/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The "### Novedades" (or "What's new") list of a release's notes -> up to 6 short plain lines. */
// lang: 'es' reads the first "### Novedades" list (or "What's new" when there is no Spanish one, as before);
// 'en' reads only the "### What's new" list.
function parseNotes(body, lang = 'es') {
  const lines = String(body || '').split(/\r?\n/);
  const want = lang === 'en' ? /^#{1,6}\s*what'?s new\b/i : /^#{1,6}\s*(novedades|what'?s new)\b/i;
  if (lang !== 'en' && lines.some((l) => /^#{1,6}\s*novedades\b/i.test(l.trim()))) return parseNotesUnder(lines, /^#{1,6}\s*novedades\b/i);
  return parseNotesUnder(lines, want);
}
function parseNotesUnder(lines, want) {
  const out = [];
  let inside = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (/^#{1,6}\s/.test(line)) {
      if (inside) break;
      inside = want.test(line);
      continue;
    }
    if (!inside) continue;
    const m = line.match(/^[-*+]\s+(.*)$/);
    if (!m) continue;
    const text = plain(m[1]);
    if (text) out.push(text.length > MAX_NOTE_LEN ? `${text.slice(0, MAX_NOTE_LEN - 1)}…` : text);
    if (out.length >= MAX_NOTES) break;
  }
  return out;
}

/** GitHub's release list -> the newest published release of one app ('pc' | 'android'), or null. */
function pickLatest(json, kind) {
  if (!Array.isArray(json) || !['pc', 'android'].includes(kind)) return null;
  const prefix = `${kind}-v`;
  let best = null;
  for (const r of json) {
    if (!r || r.draft || r.prerelease || typeof r.tag_name !== 'string' || !r.tag_name.startsWith(prefix)) continue;
    const version = r.tag_name.slice(prefix.length);
    if (!isVersion(version)) continue;
    if (best && cmpVersion(version, best.version) <= 0) continue;
    best = {
      version,
      tag: r.tag_name,
      url: `https://github.com/${REPO}/releases/tag/${r.tag_name}`,
      notes: parseNotes(r.body),
      notesEn: parseNotes(r.body, 'en'),
      publishedAt: typeof r.published_at === 'string' ? r.published_at : null,
    };
  }
  return best;
}

/** What the app shows: is there a newer version, and did the person skip that one. */
function status({ current, latest, skip, enabled = true, checkedAt = null, error = null }) {
  const newer = !!(latest && isVersion(current) && cmpVersion(latest.version, current) > 0);
  return { current: current || null, enabled: enabled !== false, checkedAt, error, latest: latest || null, newer, skipped: newer && skip === latest.version };
}

const due = (checkedAt, now = Date.now()) => !checkedAt || now - checkedAt >= EVERY || checkedAt > now;

module.exports = { REPO, RELEASES_URL, EVERY, cmpVersion, isVersion, parseNotes, pickLatest, status, due, plain };
