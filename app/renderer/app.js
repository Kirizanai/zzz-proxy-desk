'use strict';
/* ZZZ - Proxy Desk — renderer. Vanilla JS; talks to the main process through window.zzz. */

const $ = (s, el = document) => el.querySelector(s);
const h = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = (p) => (!p ? '' : (window.__assetOverrides && window.__assetOverrides[p]) || '../data/' + encodeURI(p).replace(/#/g, '%23'));
const SLOTS = ['Drive1', 'Drive2', 'Drive3', 'Drive4', 'Drive5', 'Drive6'];
const slotN = (s) => s.replace('Drive', '');

// Stat display names; filled from the language table (official in-game names in Spanish).
const STAT_CODES = ['HP', 'HP%', 'ATK', 'ATK%', 'DEF', 'DEF%', 'CRIT_Rate', 'CRIT_DMG', 'Anomaly_Proficiency', 'Anomaly_Mastery', 'PEN', 'PEN_Ratio', 'Element_DMG', 'Impact', 'Energy_Regen', 'Sheer_Force'];
const STAT = {};
const STAT_SHORT = {};
// Stat labels the scoring engine writes into its advice, mapped to stat codes.
const ENGINE_STAT = { HP: 'HP', ATK: 'ATK', DEF: 'DEF', Impact: 'Impact', 'Anomaly Mastery': 'Anomaly_Mastery', 'CRIT Rate': 'CRIT_Rate', 'CRIT DMG': 'CRIT_DMG', 'Anomaly Proficiency': 'Anomaly_Proficiency', PEN: 'PEN', 'PEN Ratio': 'PEN_Ratio', 'Energy Regen': 'Energy_Regen' };
const engStat = (label) => STAT[ENGINE_STAT[label]] || label;
const PCT = new Set(['HP%', 'ATK%', 'DEF%', 'CRIT_Rate', 'CRIT_DMG', 'PEN_Ratio', 'Element_DMG', 'Impact', 'Energy_Regen', 'Anomaly_Mastery']);
const ELEMENT_ES = { Ice: 'Hielo', Fire: 'Fuego', Electric: 'Eléctrico', Ether: 'Etéreo', Physical: 'Físico', Frost: 'Escarcha', Wind: 'Viento', Auric_Ink: 'Tinta áurea', 'Auric Ink': 'Tinta áurea', HonedEdge: 'Filo', Lumen: 'Lumen' };
const ELEMENT_EN = { Auric_Ink: 'Auric Ink', HonedEdge: 'Honed Edge' };
const ROLE_ES = { Attack: 'Ataque', Stun: 'Aturdimiento', Anomaly: 'Anomalía', Support: 'Apoyo', Defense: 'Defensa', Rupture: 'Ruptura' };
const elementName = (e) => (window.__lang === 'en' ? ELEMENT_EN[e] : ELEMENT_ES[e]) || e;
const roleName = (r) => (window.__lang === 'en' ? r : ROLE_ES[r]) || r;
const BKEYS = [
  ['discQualityScore', 'DISC_QUALITY', 'bk.quality', '#ffb020'],
  ['statEfficiencyScore', 'STAT_EFFICIENCY', 'bk.eff', '#4cd6e0'],
  ['breakpointScore', 'BREAKPOINT', 'bk.bp', '#b48cff'],
  ['damageScore', 'DAMAGE_OUTPUT', 'bk.dmg', '#ff7aa8'],
];
const loc = () => t('lang.locale');
const orJoin = (arr) => arr.join(t('or'));
const BP_LABEL = { hp: ['HP', ''], atk: ['ATK', ''], def: ['DEF', ''], impact: ['Impact', ''], anomalyMastery: ['Anomaly_Mastery', ''], critRate: ['CRIT_Rate', '%'], critDmg: ['CRIT_DMG', '%'], anomalyProficiency: ['Anomaly_Proficiency', ''], pen: ['PEN', ''], penRatio: ['PEN_Ratio', '%'], energyRegen: ['Energy_Regen', ''] };

const S = {
  agents: [], agentsById: new Map(), wEngines: [], wById: new Map(), sets: [], setIcons: {}, locale: null, C: null,
  builds: new Map(), selected: null, view: 'empty', store: {},
  cap: { agentId: '', wEngineId: '', ref: 1, ms: 0, discs: {}, active: false, busy: false, status: {}, fresh: null, result: null, log: [] },
};

// ------------------------------------------------------------ helpers
function gradeStyle(rating) {
  const c = rating?.color || '#808080';
  const dark = ['D', 'E', 'F', 'INCOMPLETE'].includes(rating?.grade);
  return { style: `--g:${c}`, cls: dark ? 'grade dark' : 'grade' };
}
const gradeLabel = (g) => (g === 'INCOMPLETE' ? t('grade.incomplete') : g);
// Rank medals: one shape per tier family (hexagon X/S+/S, shield A+/A, plate B/C, tag D/E/F), colours in CSS.
const MEDAL_CLS = { X: 'x', 'S+': 'sp', S: 's', 'A+': 'ap', A: 'a', B: 'b', C: 'c', D: 'd', E: 'e', F: 'f' };
function medal(grade, size = 'sm') {
  const k = MEDAL_CLS[grade];
  if (!k) return '';
  return `<span class="medal md-${k} ${h(size)}" role="img" aria-label="${h(t('grade.rank', grade))}"><i aria-hidden="true">${h(grade)}</i></span>`;
}
// Build cards lean towards the mouse, with a holographic shine by rank: rainbow for X, gold for S+ and S.
const holoCls = (g) => (g === 'X' ? 'holo holo-x' : g === 'S+' || g === 'S' ? 'holo holo-s' : 'holo');
document.addEventListener('pointermove', (e) => {
  const c = e.target.closest?.('.hb-card'); if (!c || e.pointerType === 'touch' || lessMotion()) return;
  const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  c.style.setProperty('--ry', `${((x - 0.5) * 14).toFixed(2)}deg`); c.style.setProperty('--rx', `${((0.5 - y) * 12).toFixed(2)}deg`);
  c.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); c.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
}, { passive: true });
document.addEventListener('pointerout', (e) => { const c = e.target.closest?.('.hb-card'); if (c && !c.contains(e.relatedTarget)) ['--rx', '--ry'].forEach((k) => c.style.setProperty(k, '0deg')); }, { passive: true });
function chip(rating, short = true) {
  if (!rating) return '';
  if (MEDAL_CLS[rating.grade]) return medal(rating.grade, short ? 'sm' : 'md');
  const { style, cls } = gradeStyle(rating);
  return `<span class="${cls}" style="${h(style)}">${h(short ? rating.grade === 'INCOMPLETE' ? '—' : rating.grade : gradeLabel(rating.grade))}</span>`;
}
function fmt(type, v) {
  if (v == null || isNaN(v)) return '—';
  const n = Math.round(v * 10) / 10;
  return PCT.has(type) ? `${n}%` : `${Math.round(v)}`;
}
function ago(iso) {
  if (!iso) return '';
  const s = Math.round((Date.now() - new Date(iso)) / 1000);
  if (s < 60) return t('ago.now');
  if (s < 3600) return t('ago.min', Math.round(s / 60));
  if (s < 86400) return t('ago.h', Math.round(s / 3600));
  return new Date(iso).toLocaleDateString(loc());
}
// Same as ago(), but reads well after a verb ("leído el 20/12/2026").
const agoOn = (iso) => (iso && Date.now() - new Date(iso) >= 86400e3 ? t('ago.on', ago(iso)) : ago(iso));
// Broken game images (missing art) are hidden; inline onerror handlers are not allowed by the page's CSP.
document.addEventListener('error', (e) => { if (e.target instanceof HTMLImageElement) e.target.style.visibility = 'hidden'; }, true);

// ------------------------------------------------------------ agent art framing
// Agent pictures are full-body art on a transparent background, each drawn differently (empty space,
// weapons, wings, umbrellas). The head is found in the picture's own transparency, so the Builds cards and
// the round or square faces are framed on the head for every agent, new ones included. A few pictures where
// a prop fools that search carry a measured head, used only while the picture keeps the same shape.
const ART_HEADS = { // file name -> [width / height, head centre x, head top y] (fractions of the picture)
  Ben: [0.7566, 0.32, 0.07], Koleda: [0.8598, 0.50, 0.02], PanYinhu: [0.7043, 0.48, 0], Lucia: [0.5434, 0.38, 0.06],
  Velina: [0.8021, 0.52, 0.03], Yuzuha: [0.518, 0.56, 0.17], Vivian: [0.5478, 0.56, 0.19], Zhao: [0.9525, 0.34, 0.13],
};
const ART_RE = /\/images\/agents\/(?:thumbs\/)?([^/?#]+)\.(?:webp|png)(?:[?#].*)?$/i;
// Numbers that count up to their value (skipped when the system asks for less motion). The final
// number is in the element from the start, so screenshots, tests and screen readers always see it.
const lessMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('no-motion');
function countUp(el, to, ms = 700, delay = 0, fmtEnd = null) {
  const end = Number(to); if (!el || !Number.isFinite(end) || end <= 0 || lessMotion()) return;
  const dec = (String(to).split('.')[1] || '').length;
  const fmt = (v) => (fmtEnd ? fmtEnd(dec ? Number(v.toFixed(dec)) : Math.round(v)) : v.toFixed(dec));
  const final = el.textContent; el.dataset.final = final;
  el.textContent = fmt(0);
  const t0 = performance.now() + delay;
  const step = (now) => {
    if (!el.isConnected) return;
    if (el.closest('.still')) { el.textContent = final; return; }
    const k = Math.min(1, Math.max(0, (now - t0) / ms)); const e = 1 - (1 - k) ** 3;
    el.textContent = k >= 1 ? final : fmt(end * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const ART_FACES = '.portrait, .agent-row img, .team img, .fa img, .ch-agent img, .plan-agent img, .sg-ic, .sgt-face, .hl-face, .yr-m, .yr-f, .yr-ext-face, .hh-art:not(.full), .nsx:not(.full) .nsx-art';
const artFrames = new Map(); // src -> { x, t, b, ar } | null, or the promise while it is measured
// Faces need object-view-box (Chromium 104+). An older Android WebView keeps the previous framing.
const ART_VIEW_BOX = typeof CSS !== 'undefined' && CSS.supports?.('object-view-box', 'inset(0% 0% 0% 0%)');
/** Head of a full-body picture: x = centre of the head, t = top of the head, b = lowest drawn row (fractions). */
function artHead(im) {
  const w = im.naturalWidth, h = im.naturalHeight;
  if (!w || !h) return null;
  const SW = 120, SH = Math.max(1, Math.round((h * SW) / w));
  const c = document.createElement('canvas'); c.width = SW; c.height = SH;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, 0, 0, SW, SH);
  const px = g.getImageData(0, 0, SW, SH).data; // throws on a picture the page may not read: left as it was
  const m = new Uint8Array(SW * SH);
  for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 3] > 64 ? 1 : 0;
  let y0 = -1, y1 = -1;
  for (let y = 0; y < SH; y++) if (m.subarray(y * SW, y * SW + SW).includes(1)) { if (y0 < 0) y0 = y; y1 = y; }
  if (y0 < 0) return null;
  const hf = y1 - y0 + 1;
  // Body axis: the column band with the most drawing in it.
  const col = new Float64Array(SW);
  for (let y = y0; y <= y1; y++) for (let x = 0; x < SW; x++) col[x] += m[y * SW + x];
  const k = Math.max(3, Math.round(hf * 0.1));
  let axis = 0, best = -1;
  for (let x = 0; x < SW; x++) {
    let s = 0;
    for (let j = x - Math.floor(k / 2), n = 0; n < k; j++, n++) if (j >= 0 && j < SW) s += col[j];
    if (s > best) { best = s; axis = x; }
  }
  // Head top: first rows where the strip around the axis is at least half drawn (thin spikes, weapon tips
  // and hair strands are skipped).
  const half = Math.max(2, Math.round(hf * 0.07));
  const lo = Math.max(0, axis - half), hi = Math.min(SW, axis + half + 1);
  const fill = (y) => { let n = 0; for (let x = lo; x < hi; x++) n += m[y * SW + x]; return n / (hi - lo); };
  const need = Math.max(2, Math.round(hf * 0.02));
  let top = y0;
  scan: for (let y = y0; y < y1 - need; y++) {
    for (let j = 0; j < need; j++) if (fill(y + j) < 0.5) continue scan;
    top = y; break;
  }
  // Centre of the head: centre of the drawing just under its top, near the axis.
  const r = Math.round(hf * 0.12), bl = Math.max(0, axis - r), bh = Math.min(SW, axis + r + 1);
  let sx = 0, sn = 0;
  for (let y = top; y < Math.min(SH, top + Math.max(1, r)); y++) for (let x = bl; x < bh; x++) if (m[y * SW + x]) { sx += x; sn++; }
  const ax = sn ? sx / sn : axis;
  return { x: (ax + 0.5) / SW, t: top / SH, b: (y1 + 1) / SH, ar: w / h };
}
// The packaged PC app keeps local files from reading each other (a security switch), so a picture drawn on a
// canvas cannot be read back there. Then the head comes from the table measured when the app was built
// (app-artframes.js) or, for pictures that arrived later with a data update, from a copy the app sends as data.
async function artHeadSafe(el, name) {
  const ar = el.naturalWidth && el.naturalHeight ? el.naturalWidth / el.naturalHeight : 0;
  const auto = typeof ART_AUTO !== 'undefined' ? ART_AUTO[name] : null;
  if (auto && ar && Math.abs(auto[0] - ar) < 0.005) return { ar, x: auto[1], t: auto[2], b: auto[3] };
  if (!window.zzz?.artData) return null;
  try {
    const url = await window.zzz.artData(el.src);
    if (!url) return null;
    const im = new Image();
    await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = url; });
    return artHead(im);
  } catch { return null; }
}
function artFrameOf(el) {
  const src = el.src;
  if (artFrames.has(src)) return artFrames.get(src);
  const name = decodeURIComponent(src.match(ART_RE)?.[1] || '');
  const p = (el.complete && el.naturalWidth ? Promise.resolve() : new Promise((res) => { el.addEventListener('load', res, { once: true }); el.addEventListener('error', res, { once: true }); }))
    .then(async () => {
      let f = null;
      try { f = artHead(el); } catch { f = await artHeadSafe(el, name); }
      const known = ART_HEADS[name];
      if (f && known && Math.abs(known[0] - f.ar) < 0.005) f = { ...f, x: known[1], t: known[2] };
      artFrames.set(src, f);
      return f;
    });
  artFrames.set(src, p);
  return p;
}
function applyArtFrame(el, f) {
  el.classList.remove('art-wait');
  if (!f) return;
  const body = Math.max(0.2, f.b - f.t);
  if (el.classList.contains('hb-art')) {
    // Card: the body below the head fills 1.5 card heights, the head starts 6% from the top, centred.
    el.style.setProperty('--ah', String(1.5 / body));
    el.style.setProperty('--at', String(f.t));
    el.style.setProperty('--ax', String(f.x));
    el.classList.add('art-card');
  } else {
    // Face: a square around the head and shoulders, cut out of the picture before it is fitted.
    const side = Math.min(0.3 * body, 1, f.ar); // in picture heights
    const sw = side / f.ar; // the same square in picture widths
    const top = Math.min(Math.max(0, f.t - 0.1 * side), 1 - side);
    const left = Math.min(Math.max(0, f.x - sw / 2), 1 - sw);
    const pc = (v) => `${(Math.max(0, v) * 100).toFixed(2)}%`;
    el.style.objectViewBox = `inset(${pc(top)} ${pc(1 - left - sw)} ${pc(1 - top - side)} ${pc(left)})`;
    el.classList.add('art-face');
  }
}
function frameArt(el) {
  const src = el.getAttribute('src') || '';
  el.classList.remove('art-card', 'art-face');
  el.style.removeProperty('object-view-box');
  if (!ART_RE.test(src) || !(el.classList.contains('hb-art') || (ART_VIEW_BOX && el.matches(ART_FACES)))) return;
  const f = artFrames.get(el.src);
  if (f !== undefined && !(f instanceof Promise)) { applyArtFrame(el, f); return; }
  el.classList.add('art-wait');
  artFrameOf(el).then((v) => { if (el.getAttribute('src') === src) applyArtFrame(el, v); else el.classList.remove('art-wait'); });
}
new MutationObserver((list) => {
  for (const r of list) {
    if (r.type === 'attributes') { if (r.target instanceof HTMLImageElement) frameArt(r.target); continue; }
    for (const n of r.addedNodes) {
      if (n instanceof HTMLImageElement) frameArt(n);
      else if (n instanceof Element) n.querySelectorAll('img').forEach(frameArt);
    }
  }
}).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });

function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`; t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), kind === 'err' ? 9000 : 5000);
}
const agentName = (id) => S.agentsById.get(String(id))?.name || t('agent.n', id);
const setEs = (en) => { if (window.__lang === 'en') return null; const es = S.setEs?.[en]; return es && es !== en ? es : null; };
function setLabelHTML(en) {
  if (!en || en === 'Unknown' || !S.sets.includes(en)) return `<span class="setname"><span class="es">${h(en && en !== 'Unknown' ? en : t('set.unknown'))}</span></span>`;
  const es = setEs(en);
  return `<span class="setname"><span class="es">${h(es || en)}</span>${es ? `<span class="en">${h(en)}</span>` : ''}</span>`;
}
const setText = (en) => setEs(en) || en;
// W-Engine names in the app's language (the game data has them in English; locale.json has both).
const wLoc = (w) => { if (!w) return ''; const l = S.locale?.wengines?.[String(w.id)]; return (loc() === 'en' ? l?.en : l?.es || l?.en) || w.name || ''; };
const wName = (id) => wLoc(S.wById.get(String(id)) || (id != null ? { id } : null));

function translateFeedback(m) {
  if (window.__lang === 'en') return String(m);
  return String(m)
    .replace(/^Equip a W-Engine to boost your stats$/, 'Equipa un W-Engine para subir tus stats.')
    .replace(/^No optimization data available for this agent yet$/, 'Todavía no hay datos de optimización para este agente.')
    .replace(/^W-Engine specialty does not match agent - consider switching for full bonuses$/, 'El W-Engine no es de su especialidad: no recibe todos los bonos.')
    .replace(/^Equip discs in empty slots: (.*)$/, 'Faltan discos en: $1.')
    .replace(/^CRIT Rate overcapped by ([\d.]+)% \(([\d.]+)% total\)$/, 'Probabilidad de Crítico pasada de 100 % por $1 % ($2 % en total): esos rolls se desperdician.')
    .replace(/^CRIT Rate is overcapped.*$/, 'La Probabilidad de Crítico llega al tope: no busques más.')
    .replace(/^(.+?) is (\d+)(%?) \(need (\d+)%?\) - (\d+)%? below minimum$/, (_m, s, a, u, b, c) => `${engStat(s)} está en ${a}${u}, el mínimo es ${b}${u}: faltan ${c}${u}.`)
    .replace(/^(.+?) is (\d+)(%?) \(optimal: (\d+)%?\) - (\d+)%? to go$/, (_m, s, a, u, b, c) => `${engStat(s)} está en ${a}${u}; lo ideal es ${b}${u} (faltan ${c}${u}).`)
    .replace(/Drive (\d)/g, 'disco $1');
}

// ------------------------------------------------------------ sidebar
// The agent list moved from the side to the Builds tab. Callers still call renderRoster() after the builds change;
// it marks the current section in the side list and redraws the Builds tab when that is what is open.
function renderRoster() {
  document.querySelectorAll('.tools [data-nav]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.nav === S.view || (['build', 'showcase'].includes(S.view) && b.dataset.nav === 'builds'))));
}

function renderUidStatus() {
  const st = S.store;
  $('#uidInput').value = st.uid || '';
  renderUidStatusSoft();
  $('#autoToggle').checked = !!st.autoRefresh?.enabled;
  $('#autoMinutes').value = st.autoRefresh?.minutes || 10;
}

// ------------------------------------------------------------ main: empty
function renderEmpty() {
  $('#main').innerHTML = `${window.__web ? `<div id="blUpd">${updCard()}</div>` : ''}<section class="empty">
    <h2>${h(t('empty.title'))}</h2>
    <p>${h(t(window.__apk ? 'empty.bodyApk' : 'empty.body'))}</p>
    <div class="actions">${window.__web && !window.__apk ? '' : `<button class="btn primary" data-go="hoyo">${h(t('empty.hoyo'))}</button>`}<button class="btn ${window.__web && !window.__apk ? 'primary' : ''}" data-go="uid">${h(t('empty.uid'))}</button><button class="btn" data-go="capture">${h(t('empty.capture'))}</button>${window.__apk ? `<button class="btn" data-go="xfer">${h(t('xfer.fromPc'))}</button>` : ''}</div>
  </section>`;
  bindUpd($('#blUpd'));
}

// The UID box lives in the sidebar. On a phone the sidebar is a closed drawer, so open it first;
// focusing a box that is off screen opens the keyboard with nothing visible to type into.
function focusUid() {
  const box = $('#uidInput'); if (!box) return;
  const drawer = window.matchMedia('(max-width: 820px)').matches;
  if (drawer && !document.body.classList.contains('nav-open')) $('#menuBtn')?.click();
  setTimeout(() => { box.scrollIntoView({ block: 'center' }); box.focus(); box.select?.(); }, drawer ? 230 : 0);
}

// ------------------------------------------------------------ main: build
function discCard(slot, disc, ds, upgrade, { compact = false, compareFrom = null, explain = !!compareFrom } = {}) {
  if (!disc) return `<div class="disc empty-slot"><div>${h(t('disc.n', slotN(slot)))}</div><div>${h(t('disc.empty'))}</div></div>`;
  const wanted = new Set(upgrade?.wantedSubs || []);
  const dead = new Set(upgrade?.deadSubs || []);
  const g = gradeStyle(ds?.rating);
  return `<div class="disc">${compact && ds?.rating ? `<span class="disc-medal">${chip(ds.rating)}</span>` : ''}
    <div class="disc-top">
      <div class="record" style="${h(g.style)}"><img src="${h(img(S.setIcons[disc.set]))}" alt=""><b>${slotN(slot)}</b></div>
      <div>${setLabelHTML(disc.set)}${compact ? '' : explain && ds?.breakdown ? `<button type="button" class="ds why" data-why="${slot}" title="${h(t('dx.hint'))}">${chip(ds?.rating)} <span>${h(Math.round(ds?.score ?? 0))} pts</span>${disc.level < 15 ? `<span>+${h(disc.level)}</span>` : ''}<span class="q" aria-hidden="true">?</span></button>` : `<div class="ds">${chip(ds?.rating)} <span>${h(Math.round(ds?.score ?? 0))} pts</span>${disc.level < 15 ? `<span>+${h(disc.level)}</span>` : ''}</div>`}</div>
    </div>
    <div class="main-stat"><span>${h(STAT_SHORT[disc.mainStat.type] || disc.mainStat.type)}</span><span>${h(fmt(disc.mainStat.type, disc.mainStat.value))}</span></div>
    <div class="subs">${(disc.subStats || []).map((s) => `<div class="${wanted.has(s.type) ? 'good' : dead.has(s.type) ? 'dead' : ''}"><span>${h(STAT_SHORT[s.type] || s.type)}${s.rolls > 1 ? `<span class="rolls">+${s.rolls - 1}</span>` : ''}</span><span>${h(fmt(s.type, s.value))}</span></div>`).join('')}</div>
    ${compareFrom ? `<button class="btn small ghost cmp-btn" data-compare="${h(compareFrom)}" data-slot="${slot}">${h(t('btn.compare'))}</button>` : ''}
  </div>`;
}

function officialAdvice(g) {
  if (!g) return [];
  const out = [];
  for (const m of g.mains || []) if (!m.met && m.current) out.push(`<li>${t('adv.officialMain', slotN(m.slot), h(orJoin(m.wanted.map((x) => STAT[x] || x))), h(STAT[m.current] || m.current))}</li>`);
  for (const x of g.targets || []) if (!x.met && x.current != null) { const src = PANEL_KEY[x.id] && I18N[`adv.src.${PANEL_KEY[x.id]}`]; out.push(`<li>${t('adv.officialTarget', h(x.name), h(x.current), h(x.goal), h(Math.round((x.goal - x.current) * 10) / 10), x.percent ? t('pct') : '')}${src ? ` ${h(t(`adv.src.${PANEL_KEY[x.id]}`))}` : ''}</li>`); }
  for (const st of g.sets || []) if (!st.met) out.push(`<li>${t('adv.officialSet', h(st.need), h(st.name), h(st.have))}</li>`);
  return out.slice(0, 3);
}

function adviceItems(r, guide) {
  const items = [];
  const official = officialAdvice(guide);
  const officialSlots = new Set((guide?.mains || []).filter((m) => !m.met && m.current).map((m) => m.slot));
  for (const u of r.upgrades) {
    if (!u.mainOk && officialSlots.has(u.slot)) continue; // already covered by the official line
    const ideal = orJoin(u.idealMains.map((x) => STAT[x] || x));
    const want = u.missingSubs.map((x) => STAT[x] || x).join(', '); // empty: it already has every useful substat
    if (u.missing) items.push(`<li>${t('adv.empty', slotN(u.slot), h(ideal), h(u.wantedSubs.map((x) => STAT[x] || x).join(', ')))}</li>`);
    else if (!u.mainOk) items.push(`<li>${t('adv.wrongMain', slotN(u.slot), h(STAT[u.currentMain] || u.currentMain), h(ideal))}</li>`);
    else if (!['X', 'S+', 'S'].includes(u.grade)) {
      const deadTxt = u.deadSubs.length ? t('adv.dead', h(u.deadSubs.map((x) => STAT[x] || x).join(', '))) : '';
      items.push(`<li>${want ? t('adv.replace', slotN(u.slot), h(u.grade), h(Math.round(u.score)), h(want), deadTxt, h(STAT[u.currentMain] || u.currentMain || '')) : t('adv.replaceRolls', slotN(u.slot), h(u.grade), h(Math.round(u.score)), deadTxt)}</li>`);
    }
    if (items.length >= 3) break;
  }
  items.unshift(...official);
  if (!items.length) items.push(`<li class="ok">${t('adv.nothing')}</li>`);
  return items.join('').replace(/\.\./g, '.').replace(/\.\)/g, ')');
}

// ------------------------------------------------------------ stats table: in-game screen or in combat
const STAT_ROWS = [['hp', 'HP', ''], ['atk', 'ATK', ''], ['def', 'DEF', ''], ['impact', 'Impact', ''], ['critRate', 'CRIT_Rate', '%'], ['critDmg', 'CRIT_DMG', '%'],
  ['anomalyMastery', 'Anomaly_Mastery', ''], ['anomalyProficiency', 'Anomaly_Proficiency', ''], ['penRatio', 'PEN_Ratio', '%'], ['pen', 'PEN', ''], ['energyRegen', 'Energy_Regen', ''], ['sheerForce', 'Sheer_Force', '']];
const BONUS_GROUPS = ['wengine', 'mindscape', 'passives', 'fourPiece'];
const statsView = () => ({ battle: false, wengine: true, mindscape: true, passives: true, fourPiece: true, ...(S.store.settings?.statsView || {}) });
const fmtStat = (key, unit, v) => {
  if (v == null || isNaN(v)) return '—';
  if (unit === '%') return `${Math.round(v * 10) / 10}%`;
  if (key === 'energyRegen') return `${Math.round(v * 10) / 10}`;
  return `${Math.round(v)}`;
};
function deltaText(delta) {
  return STAT_ROWS.filter(([k]) => delta?.[k]).map(([k, code, unit]) => `${delta[k] > 0 ? '+' : ''}${fmtStat(k, unit, delta[k])} ${STAT[code]}`).join(', ');
}
function bonusNote(g, part) {
  if (!part) return '';
  if (g === 'wengine' && !part.applies) return t(part.reason === 'none' ? 'sv.noW' : part.reason === 'specialty' ? 'sv.wSpec' : 'sv.wNoStats');
  if (g === 'mindscape' && !part.level) return t('sv.m0');
  if (g === 'fourPiece' && !part.applies) return t('sv.no4');
  if (g === 'passives' && !Object.keys(part.delta || {}).length) return t('sv.noPassives');
  return deltaText(part.delta) || t('sv.noneAdded');
}
function bonusLabel(g, part) {
  if (g === 'wengine') return part?.name ? t('sv.wengineN', part.name, part.refinement) : t('sv.wengine');
  if (g === 'mindscape') return t('sv.mindscapeN', part?.level ?? 0);
  if (g === 'fourPiece') return part?.sets?.length ? t('sv.fourPieceN', part.sets.map(setText).join(', ')) : t('sv.fourPiece');
  return t('sv.passives');
}
/** Values for the current view; null while combat stats with a custom mix are being calculated. */
function statValues(b, view) {
  const r = b.result;
  if (!view.battle) return r.screenStats;
  const key = `${b.agentId}|${b.updatedAt}|${BONUS_GROUPS.map((g) => (view[g] ? 1 : 0)).join('')}`;
  if (BONUS_GROUPS.every((g) => view[g]) && b.battle?.all) return b.battle.all;
  if (BONUS_GROUPS.every((g) => !view[g])) return r.screenStats;
  return S.statCache?.[key] || null;
}
function statsSection(b, { showcase = false } = {}) {
  const r = b.result;
  if (!r.screenStats) return '';
  const view = showcase ? { battle: false } : statsView();
  const vals = statValues(b, view);
  const screen = r.screenStats;
  const det = Object.fromEntries((r.composite?.breakdown?.breakpointDetails?.statDetails || []).map((d) => [d.stat, d]));
  const isRupture = r.agent?.specialty === 'Rupture';
  // Official agent-menu numbers from HoYoLAB for this exact build (screen view only)
  const off = !view.battle ? b.official?.stats : null;
  let offChecked = 0, offOk = 0;
  const offFull = b.official?.full !== false;
  const sameAs = (k, unit, a, o) => Math.abs(a - o) <= (unit === '%' ? 0.15 : k === 'energyRegen' ? 0.05 : 1.01);
  const rows = STAT_ROWS.filter(([k]) => (k !== 'sheerForce' || isRupture) && (!['pen', 'penRatio'].includes(k) || (vals?.[k] ?? screen[k]) || det[k]?.optimal || det[k]?.min)).map(([k, code, unit]) => {
    const v = vals?.[k];
    const d = det[k];
    const goal = d?.optimal || d?.min || null;
    const cls = !view.battle || !goal || v == null ? '' : v >= (d.optimal || Infinity) ? 'met' : v >= (d.min || 0) ? '' : 'miss';
    const diff = view.battle && v != null ? Math.round((v - (screen[k] ?? 0)) * 10) / 10 : 0;
    let offCell = '';
    if (off) {
      const o = off[k];
      if (o == null || v == null) offCell = '<td class="hint">—</td>';
      else if (!offFull) offCell = `<td class="hint">${h(fmtStat(k, unit, o))}</td>`; // agent below max: numbers only
      else {
        const ok = sameAs(k, unit, v, o); offChecked++; if (ok) offOk++;
        offCell = `<td class="${ok ? 'met' : 'miss'}">${h(fmtStat(k, unit, o))} <span aria-label="${h(ok ? t('sv.same') : t('sv.differs'))}">${ok ? '✓' : '✗'}</span></td>`;
      }
    }
    return `<tr><th>${h(STAT[code] || code)}</th><td class="${cls}">${v == null ? '…' : h(fmtStat(k, unit, v))}${diff ? ` <small class="delta">+${h(fmtStat(k, unit, diff))}</small>` : ''}</td>${view.battle ? `<td class="hint">${goal ? h(fmtStat(k, unit, goal)) : ''}</td>` : offCell}</tr>`;
  });
  const parts = b.battle?.parts || {};
  const chips = view.battle ? `<div class="bonus-list">${BONUS_GROUPS.map((g) => {
    const p = parts[g];
    const off = g === 'wengine' ? !p?.applies : g === 'mindscape' ? !p?.level : g === 'fourPiece' ? !p?.applies : !Object.keys(p?.delta || {}).length;
    return `<label class="bonus ${off ? 'na' : ''}"><input type="checkbox" data-bonus="${g}" ${view[g] && !off ? 'checked' : ''} ${off ? 'disabled' : ''}><span><b>${h(bonusLabel(g, p))}</b><span class="hint">${h(bonusNote(g, p))}</span></span></label>`;
  }).join('')}</div>` : '';
  return `<section class="statview" id="statView">
    <div class="sv-head"><h4>${h(t('sv.title'))}</h4>
      ${showcase ? '' : `<label class="switch"><input type="checkbox" id="battleToggle" ${view.battle ? 'checked' : ''}><span class="track" aria-hidden="true"></span>${h(t('sv.battle'))}</label>`}</div>
    ${chips}
    <table class="stats"><tr><th>${h(t('stats.stat'))}</th><td class="hint">${h(off ? t('sv.app') : t('sv.value'))}</td>${view.battle ? `<td class="hint">${h(t('stats.target'))}</td>` : off ? `<td class="hint">${h(t('sv.game'))}</td>` : ''}</tr>${rows.join('')}</table>
    ${off && offChecked ? `<p class="${offOk === offChecked ? 'ok-line' : 'warn-line'}">${h(offOk === offChecked ? t('sv.matchAll', offChecked) : t('sv.matchSome', offOk, offChecked))}</p>` : ''}
    ${off && !offFull ? `<p class="hint">${h(t('sv.notMaxed', b.official.level, b.official.core, b.official.wLevel))}</p>` : ''}
    <p class="hint">${h(view.battle ? t('sv.battleHint') : off ? t('sv.screenHintOfficial', b.official.at ? ago(b.official.at) : '') : t('sv.screenHint'))}</p>
  </section>`;
}
function bindStatsSection(agentId) {
  const box = $('#statView'); if (!box) return;
  const rerender = () => { const b = S.builds.get(agentId); if (!b) return; const el = $('#statView'); if (el) { el.outerHTML = statsSection(b); bindStatsSection(agentId); } };
  const save = (patch) => {
    S.store.settings = { ...S.store.settings, statsView: { ...statsView(), ...patch } };
    window.zzz.setSettings({ settings: { statsView: patch } });
    rerender();
  };
  $('#battleToggle')?.addEventListener('change', (e) => save({ battle: e.target.checked }));
  box.querySelectorAll('[data-bonus]').forEach((x) => x.addEventListener('change', () => save({ [x.dataset.bonus]: x.checked })));
  // custom mix of bonuses: ask the engine, then fill in
  const b = S.builds.get(agentId); const view = statsView();
  if (b && view.battle && !statValues(b, view)) {
    const key = `${b.agentId}|${b.updatedAt}|${BONUS_GROUPS.map((g) => (view[g] ? 1 : 0)).join('')}`;
    const flags = Object.fromEntries(BONUS_GROUPS.map((g) => [g, !!view[g]]));
    window.zzz.statsWith(buildInputOf(agentId), flags).then((st) => { S.statCache = { ...(S.statCache || {}), [key]: st }; if (S.view === 'build' && S.selected === agentId) rerender(); }).catch(() => {});
  }
}

function hero(r, { share = false } = {}) {
  const c = r.composite;
  const inc = c.rating.grade === 'INCOMPLETE';
  const isGrad = /gradient/.test(c.rating.color);
  return `<div class="stamp ${inc ? 'incomplete' : ''}" style="--gt:${h(isGrad ? '#fff' : c.rating.color)}">
    <div class="num" ${inc || share ? '' : `data-count="${h(c.score)}"`}>${inc ? h(t('hero.missing')) : h(c.score)}</div>
    ${inc ? '' : MEDAL_CLS[c.rating.grade] ? `<div class="tier-medal">${medal(c.rating.grade, share ? 'lg' : 'xl')}</div>` : `<div class="tier"><span class="${isGrad ? 'stamp-g' : ''}" style="${isGrad ? `--g:${h(c.rating.color)}` : ''}">${h(gradeLabel(c.rating.grade))}</span></div>`}
  </div>`;
}

function renderBuild(agentId, showcase = null) {
  const b = showcase?.build || S.builds.get(agentId);
  if (!b) return renderEmpty();
  if (!b.result) {
    if (showcase) { toast(t('build.cantScore', b.error), 'warn'); return renderBuilds(); }
    $('#main').innerHTML = `<p class="notice">${h(t('build.cantScore', b.error))}</p>`;
    return;
  }
  const r = b.result;
  const a = r.agent;
  const c = r.composite;
  const bd = c.breakdown || {};
  const W = bd.componentWeights || S.C.BUILD_SCORE_WEIGHTS;
  const up = Object.fromEntries(r.upgrades.map((u) => [u.slot, u]));
  const types = r.availableBuildTypes || [];
  const bar = BKEYS.map(([k, wk, , col]) => `<span style="width:${Math.max(0, (bd[k] || 0) * W[wk])}%;background:${col}"></span>`).join('');
  const legend = BKEYS.filter(([, wk]) => W[wk] > 0).map(([k, wk, lab, col]) => `<div><span class="k"><i style="background:${col}"></i>${h(t('bk.weight', t(lab), Math.round(W[wk] * 100)))}</span><span class="v">${bd[k] != null ? h(bd[k]) : '—'}<small>/100</small></span></div>`).join('');
  const notes = (r.feedback || []).filter((f) => f.category !== 'disc').map((f) => `<li>${h(translateFeedback(f.message))}</li>`).join('');
  const share = window.__apk || (!window.__web && !showcase)
    ? `<button class="btn" id="shareBtn" ${!window.__apk && c.rating.grade === 'INCOMPLETE' ? 'disabled' : ''}>${h(t('build.share'))}</button>` : '';

  const nb = showcase ? { i: -1 } : blNeighbours(agentId);
  $('#main').innerHTML = `
  <nav class="bnav" aria-label="${h(t('bl.nav'))}">
    <button type="button" class="btn small ghost" id="bBack">‹ ${h(t('bl.title'))}</button>
    ${nb.i >= 0 ? `<span class="hint">${h(t('bl.pos', nb.i + 1, nb.n))}</span>` : ''}
    ${!showcase && b.updatedAt ? `<span class="hint">${h(t(`src.${['enka', 'hoyolab', 'uid'].includes(b.source) ? b.source : 'ocr'}`))} · ${h(b.source === 'uid' ? t('sc.changedAgo', agoOn(b.updatedAt)) : ago(b.updatedAt))}</span>` : ''}
    ${showcase ? `<span class="hint">${h(showcase.kind === 'pc' ? t('xfer.pcBuilds') : `${t('uid.showcase')} · UID ${showcase.uid}${showcase.at ? ` · ${t('sc.read', agoOn(showcase.at))}` : ''}`)}</span>` : `<span class="bnav-arrows"><button type="button" class="btn small" id="bPrev" ${nb.prev ? '' : 'disabled'} aria-label="${h(t('bl.prev'))}${nb.prev ? `: ${h(nb.prev.name)}` : ''}">‹ ${h(nb.prev?.name || '')}</button>
    <button type="button" class="btn small" id="bNext" ${nb.next ? '' : 'disabled'} aria-label="${h(t('bl.next'))}${nb.next ? `: ${h(nb.next.name)}` : ''}">${h(nb.next?.name || '')} ›</button></span>`}
  </nav>
  ${!showcase && b.source === 'uid' && b.inShowcase === false ? `<p class="hint sc-note">${h(t('sc.outMine', agoOn(b.updatedAt)))}</p>` : ''}
  ${showcase?.kind === 'enka' || (!showcase && (b.source === 'enka' || (b.source === 'uid' && b.inShowcase !== false))) ? `<p class="hint sc-note">${h(t(showcase ? 'sc.note' : 'sc.noteOwn'))}${showcase ? ` <button type="button" class="btn small ghost" id="scReload">${h(t('sc.reload'))}</button>` : ''}</p>` : ''}
  <section class="hero">
    <img class="portrait" src="${h(img(a.icon))}" alt="">
    <div>
      <h2>${h(a.name)}</h2>
      <div class="meta">
        <span>${h(elementName(a.element))}, ${h(roleName(a.specialty))}</span>
        <span>W-Engine <strong>${h(r.wEngine ? wLoc(r.wEngine) : t('build.none'))}</strong>${r.wEngine ? ` R${h(r.wEngineRefinement)}` : ''}</span>
        <span>Mindscape <strong>M${h(r.mindscapeLevel)}</strong></span>
        ${!showcase && types.length > 1 ? `<label>${h(t('build.profile'))} <select id="ptype">${types.map((x) => `<option value="${h(x)}" ${x === r.buildType ? 'selected' : ''}>${h(profileName(x))}</option>`).join('')}</select></label>` : `<span>${h(t('build.profile'))} <strong>${h(profileName(r.buildType) || '—')}</strong></span>`}
        <button type="button" class="link-btn prof-help" id="profHelp">${h(t('ph.open'))}</button>
        ${types.length > 1 || ROLE_PROFILES.includes(r.buildType) || r.provisional ? `<span class="hint prof-alt" id="profAlt">${h(profileWhyText(r))}</span>` : ''}
      </div>
      ${!showcase || share ? `<div class="toolbar">
        ${share}
        ${showcase ? '' : `<button class="btn" id="editBtn">${h(t('build.edit'))}</button>
        <button class="btn ghost" id="delBtn">${h(t('build.remove'))}</button>`}
      </div>` : ''}
    </div>
    ${hero(r)}
  </section>
  ${c.rating.grade === 'INCOMPLETE'
    ? `<p class="notice">${h(c.breakdown?.message?.startsWith('Incomplete build - ') && /\d\/6/.test(c.breakdown.message) ? t('build.missingDiscs', c.breakdown.message.match(/(\d)\/6/)[1]) : t('build.invalidDisc'))}</p>`
    : `<section class="breakdown"><div class="bar" role="img" aria-label="${h(t('build.barAria'))}">${bar}</div><div class="legend">${legend}</div></section>`}
  <section class="cols">
    <div>
      <h3 class="section-title">${h(t('build.discs'))}</h3><p class="hint" style="margin:-6px 0 10px">${h(t('dx.hint'))}</p>
      <div class="discs" id="buildDiscs">${SLOTS.map((s) => discCard(s, r.discs?.[s], r.discScores?.[s], up[s], { compareFrom: showcase ? null : agentId, explain: true })).join('')}</div>
    </div>
    <div>
      <h3 class="section-title">${h(t('build.whatToChange'))}</h3>
      <ul class="advice">${adviceItems(r, b.guide)}</ul>
      ${statsSection(b, { showcase: !!showcase })}
      ${notes ? `<ul class="notes">${notes}</ul>` : ''}
    </div>
  </section>
  ${showcase ? (showcase.kind === 'pc' ? compareSection(b, agentId) : vsSection(agentId)) : historySection(b) + guideSection(b) + compareSection(b, agentId)}`;

  $('#calcBtn')?.addEventListener('click', () => runCalc(agentId));
  // Your own builds, and on the phone the ones brought from the PC; never another player's showcase.
  if (!showcase || showcase.kind === 'pc') wireCompare(agentId, b);
  else {
    vsLoad(agentId, b, showcase.player?.name || '');
    // Read that player's showcase again, and stay on this agent.
    $('#scReload')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = t('side.reading');
      try {
        const r = await window.zzz.fetchEnka(showcase.uid);
        if (r.stale || !r.showcase) return;
        S.showcase = r.showcase; renderUidStatus();
        const fresh = await window.zzz.showcaseBuild(showcase.uid, agentId);
        if (!fresh) { toast(t('sc.gone'), 'warn'); S.view = 'builds'; renderRoster(); render(); return; }
        const changed = r.changes.some((c) => c.agentId === agentId);
        S.showcaseDetail = { ...S.showcaseDetail, build: fresh, at: r.showcase.fetchedAt, player: r.showcase.player || S.showcaseDetail.player };
        toast(t(changed ? 'sc.changed' : 'sc.same'));
        render();
      } catch (err) { toast(cleanErr(err), 'err'); if (btn.isConnected) { btn.disabled = false; btn.textContent = t('sc.reload'); } }
    });
  }
  $('#buildDiscs').addEventListener('click', (e) => {
    const el = e.target.closest('[data-compare]'); if (el) return openCompare(el.dataset.compare, el.dataset.slot);
    const w = e.target.closest('[data-why]'); if (w) openWhy(agentId, w.dataset.why, w, b);
  });
  $('#bBack').addEventListener('click', () => { S.view = showcase?.from || 'builds'; renderRoster(); render(); });
  $('#shareBtn')?.addEventListener('click', (e) => openShare(agentId, b, showcase, e.currentTarget));
  $('#profHelp')?.addEventListener('click', (e) => openProfileHelp(r, e.currentTarget));
  // Read-only builds: the other scores; a PC build on the phone can still switch profile (kept on the phone).
  if (showcase) { renderProfileAlt(b, agentId, window.__apk && S.showcaseDetail?.kind === 'pc' && window.zzz.setPcPref ? 'pc' : false); return; }
  bindHistoryChart();
  bindStatsSection(agentId);
  renderProfileAlt(b, agentId, !showcase);
  $('#ptype')?.addEventListener('change', async (e) => {
    const s = await window.zzz.setPref(agentId, e.target.value);
    if (s) { S.builds.set(agentId, s); renderBuild(agentId); renderRoster(); }
  });
  $('#bPrev')?.addEventListener('click', () => goBuild(-1));
  $('#bNext')?.addEventListener('click', () => goBuild(1));
  $('#editBtn').addEventListener('click', () => editInCapture(agentId));
  $('#delBtn').addEventListener('click', async () => {
    await window.zzz.deleteBuild(agentId); S.builds.delete(agentId);
    S.selected = null; S.view = 'empty'; renderRoster(); render();
  });
}


// ------------------------------------------------------------ your build next to another player's (UID showcase)
// Both builds are scored by the same engine for the same agent, so the numbers compare directly.
async function ownBuildOf(agentId) {
  const mine = S.builds.get(agentId);
  if (mine?.result) return mine;
  if (window.__apk && (S.pcBuilds || []).some((x) => x.agentId === agentId)) { try { return await window.zzz.pcBuild(agentId); } catch { return null; } }
  return null;
}
// Same disc: same set, main stat and substats (with their rolls); only a different one is worth trying.
const discSig = (d) => (d ? JSON.stringify([d.set, d.mainStat?.type, d.level, (d.subStats || []).map((x) => `${x.type}:${x.rolls || 1}`).sort()]) : '');
const sameDisc = (x, y) => !!x && !!y && discSig(x) === discSig(y);
const vsSection = (agentId) => `<section class="guide vs" id="vsBox" data-agent="${h(agentId)}"></section>`;
function vsInner(mine, theirs, who, agentId) {
  const a = mine.result, b = theirs.result;
  const name = who || t('vs.them');
  const d1 = (x, y) => (x == null || y == null ? null : Math.round((x - y) * 10) / 10);
  // Who is ahead, in words: "tú +950" or "<name> +1606"; equal shows "=".
  const lead = (d, f = (n) => String(n)) => (d == null ? '—' : d === 0 ? '=' : `${d > 0 ? t('vs.you').toLowerCase() : name} +${f(Math.abs(d))}`);
  const tone = (d) => (d == null || d === 0 ? '' : d > 0 ? 'met' : 'miss');
  const row = (label, mineHtml, theirsHtml, diffHtml, cls = '') => `<tr><th scope="row">${label}</th><td data-src="${h(t('vs.you'))}">${mineHtml}</td><td data-src="${h(name)}">${theirsHtml}</td><td data-src="${h(t('vs.diff'))}" class="${cls}">${diffHtml}</td></tr>`;
  const sc = (r) => (r.composite?.rating?.grade === 'INCOMPLETE' ? null : r.composite?.score);
  const scoreCell = (r) => `<span class="vs-score">${chip(r.composite?.rating)} <b>${h(sc(r) == null ? '—' : Math.round(sc(r)))}</b></span>`;
  const ds = d1(sc(a), sc(b));
  const wCell = (r) => (r.wEngine ? `<span class="vs-w">${wIcon(r.wEngine.id) ? `<img class="gc-ic" src="${h(img(wIcon(r.wEngine.id)))}" alt="">` : ''}<span>${h(wLoc(r.wEngine))} <span class="hint">R${h(r.wEngineRefinement)}</span></span></span>` : `<span class="hint">${h(t('build.none'))}</span>`);
  const canTry = S.builds.has(agentId);
  const discCell = (r, slot, theirsSide) => {
    const d = r.discs?.[slot];
    if (!d) return `<span class="hint">${h(t('disc.empty'))}</span>`;
    const q = r.discScores?.[slot];
    const same = theirsSide && sameDisc(a.discs?.[slot], d);
    return `<div class="vs-disc"><img class="gc-ic" src="${h(img(S.setIcons[d.set]))}" alt=""><div><div>${h(setText(d.set))}</div><div class="hint">${h(STAT_SHORT[d.mainStat.type] || d.mainStat.type)} ${h(fmt(d.mainStat.type, d.mainStat.value))}</div></div><span class="vs-score">${chip(q?.rating)} <b>${h(Math.round(q?.score ?? 0))}</b></span></div>${theirsSide && canTry && !same ? `<button type="button" class="btn small ghost" data-vs-try="${slot}" aria-label="${h(t('vs.tryAria', slotN(slot)))}">${h(t('vs.try'))}</button>` : ''}`;
  };
  const rows = [row(h(t('vs.score')), scoreCell(a), scoreCell(b), h(lead(ds)), tone(ds)), row('W-Engine', wCell(a), wCell(b), '')];
  for (const slot of SLOTS) {
    const da = a.discs?.[slot] ? a.discScores?.[slot]?.score ?? 0 : null, db = b.discs?.[slot] ? b.discScores?.[slot]?.score ?? 0 : null;
    const d = d1(da, db);
    rows.push(row(h(t('disc.n', slotN(slot))), discCell(a, slot, false), discCell(b, slot, true), h(lead(d == null ? null : Math.round(d))), tone(d)));
  }
  // Stats: their own compact table, one line per stat; the higher number stands out.
  const sa = a.screenStats || {}, sb = b.screenStats || {};
  const isRupture = a.agent?.specialty === 'Rupture';
  const statRows = [];
  for (const [k, code, unit] of STAT_ROWS) {
    if ((k === 'sheerForce' && !isRupture) || (!sa[k] && !sb[k])) continue;
    const d = d1(sa[k], sb[k]);
    statRows.push(`<tr><th scope="row">${h(STAT_SHORT[code] || STAT[code] || code)}</th><td class="${d > 0 ? 'hi' : ''}">${h(fmtStat(k, unit, sa[k]))}</td><td class="${d < 0 ? 'hi' : ''}">${h(fmtStat(k, unit, sb[k]))}</td><td class="lead">${h(lead(d, (n) => fmtStat(k, unit, n)))}</td></tr>`);
  }
  const stats = statRows.length ? `<h4 class="vs-sub">${h(t('vs.stats'))}</h4><div class="gc-wrap"><table class="vs-stats"><thead><tr><td></td><th scope="col">${h(t('vs.you'))}</th><th scope="col">${h(name)}</th><th scope="col">${h(t('vs.more'))}</th></tr></thead><tbody>${statRows.join('')}</tbody></table></div>` : '';
  return `<div class="guide-head"><h3 class="section-title">${h(who ? t('vs.title', who) : t('vs.titleAnon'))}</h3></div>
    <div class="gc-wrap"><table class="gc-table vs-table"><thead><tr><td class="gc-corner"></td><th scope="col">${h(t('vs.you'))}</th><th scope="col">${h(name)}</th><th scope="col">${h(t('vs.diff'))}</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></div>
    ${stats}
    <p class="hint gc-foot">${h(t('vs.hint'))}</p>`;
}
async function vsLoad(agentId, theirs, who) {
  const box = $('#vsBox');
  if (!box || !theirs?.result) return;
  const mine = await ownBuildOf(agentId);
  if (!box.isConnected) return;
  if (!mine?.result) { box.innerHTML = `<p class="hint">${h(t('vs.none'))}</p>`; return; }
  box.innerHTML = vsInner(mine, theirs, who, agentId);
  box.addEventListener('click', (e) => {
    const slot = e.target.closest('[data-vs-try]')?.dataset.vsTry;
    const disc = slot && theirs.result.discs?.[slot];
    if (!disc) return;
    // Their disc as candidate B in "Comparar", against your disc in the same slot, for this agent.
    S.cmp = { ownerId: agentId, slot, forId: agentId, cands: [{ disc: { ...structuredClone(disc), uid: `vs-${Date.now()}` }, warnings: [t('vs.fromThem', who || t('vs.them'))] }, null], next: 0, out: null };
    S.view = 'compare'; renderRoster(); render(); window.scrollTo(0, 0);
  });
}

// ------------------------------------------------------------ official HoYoLAB guide
// Profile names: the game data's CRIT / Anomaly stay as they are; the app's own Support profile is "Apoyo".
const ROLE_PROFILES = ['Support', 'Defense'];
// Profile names follow the app language: Crítico/Anomalía/Apoyo/Defensa in Spanish, CRIT/Anomaly/Support/Defense in English.
const PROF_KEY = { CRIT: 'prof.crit', Anomaly: 'prof.anomaly', Support: 'prof.support', Defense: 'prof.defense', Plan: 'prof.plan' };
const profileName = (x) => (PROF_KEY[x] ? t(PROF_KEY[x]) : x || '');
/** Why this profile: picked by you, the agent's role (with or without its HoYoLAB plan), or your discs. */
function profileWhyText(r) {
  const why = profileWhyBase(r);
  // New agents: the game data does not have them (or their weights) yet; the score is a first estimate.
  if (r?.provisional && r.provisionalPlan != null && r.buildType !== 'Plan') return `${t('prof.provPlan', r.provisionalPlan)} ${why}`.trim();
  return r?.provisional ? `${t(r.provisional === 'data' ? 'prof.provData' : 'prof.provProfile', profileName(r.buildType))} ${why}`.trim() : why;
}
function profileWhyBase(r) {
  if (r.profileWhy === 'picked' && r.buildType === 'Plan') return r.plan?.name ? t('prof.whyPlanNamed', r.plan.name) : t('prof.whyPlan');
  if (r.profileWhy === 'picked') return t('prof.whyPicked');
  if (r.profileWhy === 'role') {
    const p = profileName(r.buildType), plan = r.rolePlan;
    if (r.roleGuided) return plan?.name ? t('prof.whyRolePlan', p, plan.name) : t('prof.whyRoleGuide', p);
    if (plan && !plan.used) return t('prof.whyRolePlanSkipped', p, plan.name);
    return t('prof.whyRoleGeneral', p);
  }
  if (r.profileWhy === 'discs') return t('prof.whyDiscs');
  return '';
}
/** The same build scored with the agent's other profiles, in one line; on your own builds a tap switches to it. */
async function renderProfileAlt(b, agentId, own) {
  const el = $('#profAlt'); const r = b.result;
  if (!el || !r) return;
  const others = (r.availableBuildTypes || []).filter((x) => x !== r.buildType);
  if (!others.length) return;
  const input = { agentId: r.agent.id, level: r.level, mindscapeLevel: r.mindscapeLevel, wEngineId: r.wEngine?.id || null, wEngineRefinement: r.wEngineRefinement, discs: { ...(r.discs || {}) } };
  const parts = [];
  for (const x of others) {
    try {
      const e = await window.zzz.evaluate({ ...input, preferredBuildType: x });
      if (e.composite?.rating?.grade === 'INCOMPLETE') continue;
      parts.push(own ? `<button type="button" class="prof-pill" data-prof="${h(x)}">${h(profileName(x))} <b>${h(e.composite.score)}</b> ${chip(e.composite.rating)}</button>` : `<span class="prof-pill">${h(profileName(x))} <b>${h(e.composite.score)}</b> ${chip(e.composite.rating)}</span>`);
    } catch { /* skip */ }
  }
  if (!el.isConnected || !parts.length) return;
  const why = profileWhyText(r);
  el.innerHTML = `${why ? `<span class="prof-why">${h(why)}</span>` : ''}<span class="prof-others"><span class="prof-others-lab">${h(t('prof.others'))}</span>${parts.join('')}</span>`;
  el.querySelectorAll('[data-prof]').forEach((btn) => btn.addEventListener('click', async () => {
    btn.disabled = true;
    // A build from the PC on the phone: the choice is kept on the phone.
    if (own === 'pc') {
      const nb = await window.zzz.setPcPref?.(agentId, btn.dataset.prof);
      if (nb && S.showcaseDetail?.kind === 'pc') { S.showcaseDetail = { ...S.showcaseDetail, build: nb }; S.pcBuilds = await window.zzz.pcBuildsList?.() || S.pcBuilds; render(); }
      return;
    }
    const s2 = await window.zzz.setPref(agentId, btn.dataset.prof);
    if (s2) { S.builds.set(agentId, s2); renderBuild(agentId); renderRoster(); }
  }));
}
// "¿Cómo se calcula?": how each profile scores, with this agent's own discs 4–6 for the profile in use.
const PH_PROFILES = ['CRIT', 'Anomaly', 'Support', 'Defense', 'Plan'];
function openProfileHelp(r, opener, start) {
  let cur = start || (PH_PROFILES.includes(r?.buildType) ? r.buildType : 'CRIT');
  let modal = $('#phModal');
  if (!modal) { modal = document.createElement('div'); modal.id = 'phModal'; modal.className = 'modal'; document.body.appendChild(modal); }
  const W = (x) => (ROLE_PROFILES.includes(x) || x === 'Plan' ? { d: 75, e: 15, b: 10, x: 0 } : { d: 75, e: 15, b: 5, x: 5 });
  const statList = (arr) => arr.map((x) => STAT[x] || x).join(', ');
  const mine = () => {
    if (!r || r.buildType !== cur || !r.upgrades?.length) return '';
    const rows = ['Drive4', 'Drive5', 'Drive6'].map((slot) => {
      const u = r.upgrades.find((x) => x.slot === slot);
      return u ? `<tr><th>${h(t('ph.disc', slotN(slot)))}</th><td>${h(orJoin(u.idealMains.map((x) => STAT[x] || x)))}</td><td>${h(statList(u.wantedSubs) || '—')}</td></tr>` : '';
    }).join('');
    return `<div class="ph-mine"><h4>${h(t('ph.mineTitle', r.agent?.name || '', profileName(cur)))}</h4>
      <table class="stats ph-table"><tr><td></td><td class="hint">${h(t('ph.main'))}</td><td class="hint">${h(t('ph.subs'))}</td></tr>${rows}</table>
      <p class="hint">${h(t('ph.mineNote'))}</p></div>`;
  };
  const draw = () => {
    const w = W(cur);
    modal.innerHTML = `<div class="modal-inner why-inner ph-inner" role="dialog" aria-modal="true" aria-labelledby="phTitle">
      <h3 id="phTitle">${h(t('ph.title'))}</h3>
      <p>${h(t('ph.intro'))}</p>
      <div class="ph-tabs" role="tablist">${PH_PROFILES.map((x) => `<button type="button" role="tab" class="ph-tab ${x === cur ? 'on' : ''}" aria-selected="${x === cur}" data-ph="${x}">${h(t('ph.name.' + x))}</button>`).join('')}</div>
      <div class="ph-body">
        <p class="ph-who"><b>${h(t('ph.who'))}</b> ${h(t('ph.who.' + cur))}</p>
        <p><b>${h(t('ph.how'))}</b> ${h(t('ph.how.' + cur))}</p>
        <div class="ph-weights" aria-label="${h(t('ph.weights'))}">
          <span><i class="c1"></i>${h(t('ph.w.d'))} <b>${w.d} %</b></span><span><i class="c2"></i>${h(t('ph.w.e'))} <b>${w.e} %</b></span>
          <span><i class="c3"></i>${h(t('ph.w.b'))} <b>${w.b} %</b></span><span><i class="c4"></i>${h(t('ph.w.x'))} <b>${w.x} %</b></span>
        </div>
        <table class="stats ph-table">
          <tr><th>${h(t('ph.subsGood'))}</th><td>${h(t('ph.subs.' + cur))}</td></tr>
          <tr><th>${h(t('ph.subsBad'))}</th><td>${h(t('ph.bad.' + cur))}</td></tr>
          <tr><th>${h(t('ph.disc', 4))}</th><td>${h(t('ph.d4.' + cur))}</td></tr>
          <tr><th>${h(t('ph.disc', 5))}</th><td>${h(t('ph.d5.' + cur))}</td></tr>
          <tr><th>${h(t('ph.disc', 6))}</th><td>${h(t('ph.d6.' + cur))}</td></tr>
          <tr><th>${h(t('ph.w.x'))}</th><td>${h(t('ph.dmg.' + cur))}</td></tr>
          <tr><th>${h(t('ph.w.b'))}</th><td>${h(t('ph.bp.' + cur))}</td></tr>
        </table>
        ${cur === 'Plan' ? `<div class="ph-mine"><h4>${h(t('ph.cmp.title'))}</h4><table class="stats ph-table ph-cmp">
          <tr><td></td><td class="hint">${h(t('ph.cmp.normal'))}</td><td class="hint">${h(t('ph.name.Plan'))}</td></tr>
          ${['src', 'who', 'when', 'use'].map((k) => `<tr><th>${h(t('ph.cmp.' + k))}</th><td>${h(t('ph.cmp.' + k + 'N'))}</td><td>${h(t('ph.cmp.' + k + 'P'))}</td></tr>`).join('')}
        </table></div>` : ''}
        ${mine()}
      </div>
      <details class="ph-common"><summary>${h(t('ph.commonTitle'))}</summary>
        <ul><li>${h(t('ph.c.disc'))}</li><li>${h(t('ph.c.eff'))}</li><li>${h(t('ph.c.bp'))}</li><li>${h(t('ph.c.pick'))}</li><li>${h(t('ph.c.agent'))}</li><li>${h(t('ph.c.advice'))}</li><li>${h(t('ph.c.prov'))}</li><li>${h(t('ph.c.names'))}</li></ul>
      </details>
      <div class="modal-actions"><button class="btn" id="phClose">${h(t('dx.close'))}</button></div></div>`;
    modal.querySelectorAll('[data-ph]').forEach((b) => b.addEventListener('click', () => { cur = b.dataset.ph; draw(); modal.querySelector(`[data-ph="${cur}"]`)?.focus({ preventScroll: true }); }));
    $('#phClose').addEventListener('click', close);
  };
  const close = () => { modal.hidden = true; opener?.focus?.(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  modal.hidden = false;
  draw();
  document.addEventListener('keydown', esc);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); }, { once: true });
  modal.querySelector('.ph-tab.on')?.focus({ preventScroll: true });
  modal.querySelector('.ph-inner').scrollTop = 0;
}
// Where a stat of the official guide's targets comes from (HoYoLAB panel ids), so its advice says main stat or substat.
const PANEL_KEY = { 1: 'hp', 2: 'atk', 3: 'def', 4: 'impact', 5: 'critRate', 6: 'critDmg', 7: 'anomalyMastery', 8: 'anomalyProficiency', 9: 'penRatio', 11: 'energyRegen', 232: 'pen' };
const iconOk = () => `<span class="ic ok" aria-label="${h(t('guide.ok'))}">✓</span>`;
const iconNo = () => `<span class="ic no" aria-label="${h(t('guide.no'))}">✗</span>`;
function guideSection(b) {
  const g = b.guide;
  if (!g) {
    return S.store.hoyolab?.connected ? '' : `<section class="guide"><div class="guide-head"><h3 class="section-title">${h(t('guide.title'))}</h3></div>
      <p class="hint">${h(t('guide.connect'))}</p></section>`;
  }
  const r = b.result;
  const targets = (g.targets || []).map((x) => {
    const pct = x.goal ? Math.min(100, Math.round((x.current / x.goal) * 100)) : 0;
    const u = x.percent ? t('pct') : '';
    return `<div class="target"><div class="lab"><b>${h(x.name)}</b><span>${h(x.current ?? '—')}${u} / ${h(x.goal)}${u}</span></div><div class="meter ${x.met ? 'ok' : ''}"><span style="width:${pct}%"></span></div></div>`;
  }).join('') || `<p class="hint">${h(t('guide.noTargets'))}</p>`;
  const sets = (g.sets || []).map((s) => `<li>${s.met ? iconOk() : iconNo()}<span>${h(s.name)}</span><span class="r">${h(s.have)}/${h(s.need)}</span></li>`).join('');
  const mains = (g.mains || []).map((m) => `<li>${m.met ? iconOk() : iconNo()}<span>${h(t('disc.n', slotN(m.slot)))}: ${h(orJoin(m.wanted.map((x) => STAT[x] || x)) || '—')}</span><span class="r">${h(STAT[m.current] || m.current || t('disc.empty'))}</span></li>`).join('');
  const have = new Set(Object.values(r.discs || {}).flatMap((d) => d.subStats.map((x) => x.type)));
  const subs = (g.subs || []).map((x) => `<span class="pill ${have.has(x.type) ? 'have' : ''}">${h(STAT[x.type] || x.name)}</span>`).join('');
  const myW = r.wEngine;
  const weapons = (g.weapons || []).map((w) => `<li>${w.equipped ? iconOk() : `<span class="ic">${w.rank}</span>`}<span>${h(w.name)}</span><span class="r">${h(w.equipped ? t('guide.equipped') : w.rank === 1 ? t('guide.best') : t('guide.alt'))}</span></li>`).join('')
    + (myW && !(g.weapons || []).some((w) => w.equipped) ? `<li>${iconNo()}<span>${h(t('guide.youHave', wLoc(myW)))}</span><span class="r">${h(t('guide.offList'))}</span></li>` : '');
  const skills = (g.skills || []).map((x) => `<li>${x.met ? iconOk() : iconNo()}<span>${h(x.name)}</span><span class="r">${h(x.current ?? '—')} → ${h(x.wanted ?? '—')}</span></li>`).join('');
  const team = (g.team || []).map((m) => {
    const a = S.agentsById.get(m.id);
    const src = a?.icon ? img(a.icon) : S.store.icons?.avatar?.[m.id] || '';
    return `<div class="m"><img src="${h(src)}" alt=""><div><div>${h(m.name)}</div>${m.alternates.length ? `<div class="alt">${h(t('guide.orAlt', m.alternates.map((x) => x.name).join(', ')))}</div>` : ''}</div></div>`;
  }).join('');
  return `<section class="guide">
    <div class="guide-head"><h3 class="section-title">${h(t('guide.title'))}</h3><span class="hint">${g.planName ? h(t('guide.plan', g.planName)) : ''}${h(t('guide.noBuffs'))}</span></div>
    <div class="guide-grid">
      <div class="gcard"><h4>${h(t('guide.targets'))}</h4>${targets}</div>
      <div class="gcard"><h4>${h(t('guide.discPlan'))}</h4><ul class="checks">${sets}${mains}</ul>${subs ? `<div><div class="hint" style="margin-bottom:6px">${h(t('guide.prioSubs'))}</div><div class="pills">${subs}</div></div>` : ''}</div>
      <div class="gcard"><h4>${h(t('guide.weapons'))}</h4><ul class="checks">${weapons || `<li class="hint">${h(t('guide.noRec'))}</li>`}</ul></div>
      <div class="gcard"><h4>${h(t('guide.team'))}</h4><div class="team">${team || `<p class="hint">${h(t('guide.noTeam'))}</p>`}</div>${g.bangboo?.length ? `<div class="bangboo"><div class="hint">${h(t('guide.bangboo'))}</div><div class="bb-list">${g.bangboo.map((bb) => { const o = typeof bb === 'string' ? { name: bb } : bb; const src = bangbooIcon(o); return `<div class="bb">${src ? `<img src="${h(src)}" alt="">` : '<span class="bb-ph"></span>'}<span>${h(o.name)}</span></div>`; }).join('')}</div></div>` : ''}</div>
      <div class="gcard"><h4>${h(t('guide.skills'))}</h4><ul class="checks">${skills}</ul></div>
      <div class="gcard" id="matsBox"><h4>${h(t('guide.mats'))}</h4><p class="hint">${h(t('guide.matsHint'))}</p><div><button class="btn small" id="calcBtn">${h(t('guide.calc'))}</button></div></div>
    </div>
  </section>`;
}

// ------------------------------------------------------------ "Comparar guías": official guide vs Prydwen
// Columns the person picks (settings.guides). Prydwen.gg agreed to this use (December 2026): its page is read only
// while its column is on, at most once a week per page (main process, prydwen.js), and parsed here with DOMParser,
// which runs no script and loads nothing. Only names, stat priorities and targets are shown, always credited.
const PRY_TXT = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const pryNorm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const pryTokens = (s) => new Set(pryNorm(s).split(' ').filter(Boolean));
const ownText = (el) => PRY_TXT([...(el?.childNodes || [])].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' '));

/** Agents list page -> [{slug, name}]. */
function prydwenParseIndex(html) {
  const d = new DOMParser().parseFromString(String(html || ''), 'text/html');
  const seen = new Map();
  for (const a of d.querySelectorAll('a[href*="/zenless/characters/"]')) {
    const slug = (a.getAttribute('href') || '').split(/[?#]/)[0].split('/').filter(Boolean).pop() || '';
    const name = PRY_TXT(a.querySelector('img')?.getAttribute('alt') || a.textContent);
    if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug !== 'characters' && name && !seen.has(slug)) seen.set(slug, { slug, name });
  }
  return [...seen.values()];
}

/** One agent's page -> { engines, sets, mains, subs, endgame, variants } or null when it has no build section. */
function prydwenParseAgent(html) {
  const d = new DOMParser().parseFromString(String(html || ''), 'text/html');
  const roots = [...d.querySelectorAll('div.build-tips')].filter((el) => el.querySelector(':scope > div.content-header'));
  const root = roots[0];
  if (!root) return null;
  const parts = {}; let cur = null;
  for (const el of root.children) {
    if (el.classList.contains('content-header')) { cur = pryNorm(el.textContent); parts[cur] = []; } else if (cur) parts[cur].push(el);
  }
  const part = (re) => parts[Object.keys(parts).find((k) => re.test(k))] || [];
  const items = (els) => els.flatMap((el) => (el.matches('.single-item') ? [el] : [...el.querySelectorAll('.single-item')]));
  const pct = (el) => { const m = /([\d.]+)\s*%/.exec(PRY_TXT(el.querySelector('.percentage')?.textContent)); return m ? Number(m[1]) : null; };
  const engines = items(part(/w engine/)).map((it) => ({
    name: PRY_TXT(it.querySelector('.zzz-set-name')?.textContent),
    sup: PRY_TXT(it.querySelector('.cone-super')?.textContent).replace(/[()\s]/g, ''),
    pct: pct(it),
  })).filter((e) => e.name);
  const sets = items(part(/disk drives? sets/)).map((it) => {
    let info = it.nextElementSibling;
    while (info && !info.classList.contains('information') && !info.classList.contains('single-item')) info = info.nextElementSibling;
    const twoPc = info?.classList.contains('information') ? [...info.querySelectorAll('ul.small-sets > li')].map((li) => ({
      names: [...li.querySelectorAll('.zzz-set-min p')].map((p) => PRY_TXT(p.textContent)).filter(Boolean),
      recommended: /recommended/i.test(ownText(li)),
    })).filter((o) => o.names.length) : [];
    return { name: ownText(it.querySelector('.zzz-weapon-name')) || PRY_TXT(it.querySelector('.zzz-weapon-name')?.textContent).replace(/\(\s*\d\s*-?\s*PC\s*\)/i, '').trim(), pct: pct(it), twoPc };
  }).filter((s) => s.name);
  const mains = {};
  for (const box of part(/disk drives? stats/).flatMap((el) => [...el.querySelectorAll('.main-stats .box')])) {
    const n = /(\d)/.exec(PRY_TXT(box.querySelector('strong')?.textContent))?.[1];
    if (['4', '5', '6'].includes(n)) mains[`Drive${n}`] = PRY_TXT(box.querySelector('.list-stats')?.textContent);
  }
  const subsEl = part(/disk drives? stats/).map((el) => el.querySelector('.sub-stats')).find(Boolean);
  const subs = PRY_TXT(subsEl?.textContent).replace(/^substats\s*:\s*/i, '');
  const endgame = part(/endgame/).flatMap((el) => [...el.querySelectorAll('li')]).map((li) => {
    const p = li.querySelector('p') || li;
    const value = PRY_TXT(p.querySelector('b, strong')?.textContent);
    const text = PRY_TXT([...p.childNodes].filter((n) => !(n.nodeType === 1 && /^(B|STRONG)$/.test(n.tagName))).map((n) => n.textContent).join(' '));
    const i = text.indexOf(':');
    return { stat: PRY_TXT(i >= 0 ? text.slice(0, i) : text), note: PRY_TXT(i >= 0 ? text.slice(i + 1) : ''), value };
  }).filter((x) => x.stat && x.value);
  if (!engines.length && !sets.length && !subs && !Object.keys(mains).length) return null;
  return { engines, sets, mains, subs, endgame, variants: roots.length };
}

/** Agent ID -> Prydwen page name, by English name: exact names first, then the closest of the pages left. */
function prydwenMatch(list) {
  const agents = Object.entries(S.locale?.agents || {}).map(([id, n]) => ({ id, toks: pryTokens(n?.en) })).filter((a) => a.toks.size);
  const pages = (list || []).map((p) => ({ slug: p.slug, name: pryTokens(p.name), slugT: pryTokens(p.slug.replace(/-/g, ' ')) }));
  for (const p of pages) p.all = new Set([...p.name, ...p.slugT]);
  const same = (A, B) => A.size === B.size && [...A].every((x) => B.has(x));
  const out = new Map(); const used = new Set();
  for (const a of agents) {
    const p = pages.find((q) => !used.has(q.slug) && (same(a.toks, q.name) || same(a.toks, q.slugT)));
    if (p) { out.set(a.id, p.slug); used.add(p.slug); }
  }
  for (const a of agents) {
    if (out.has(a.id)) continue;
    let best = null, bestJ = 0;
    for (const p of pages) {
      if (used.has(p.slug)) continue;
      const inter = [...a.toks].filter((x) => p.all.has(x)).length;
      const j = inter / (a.toks.size + p.all.size - inter);
      if (j > bestJ) { bestJ = j; best = p; }
    }
    if (best && bestJ >= 0.5) { out.set(a.id, best.slug); used.add(best.slug); }
  }
  return out;
}

// English names on Prydwen -> names in the app's language (W-Engines, disc sets), and stat words.
function pryLocName(sec, en) {
  const key = pryNorm(en);
  const hit = Object.values(S.locale?.[sec] || {}).find((x) => pryNorm(x?.en) === key);
  return hit ? (loc() === 'en' ? hit.en : hit.es || hit.en) : en;
}
const PRY_ELEMENTS = ['Physical', 'Fire', 'Ice', 'Electric', 'Ether', 'Frost', 'Wind', 'Auric Ink', 'Honed Edge', 'Lumen'];
const PRY_STATS = [
  ['Anomaly Proficiency', 'Anomaly_Proficiency'], ['Anomaly Mastery%', 'Anomaly_Mastery'], ['Anomaly Mastery', 'Anomaly_Mastery'],
  ['Energy Regen%', 'Energy_Regen'], ['Energy Regen', 'Energy_Regen'], ['PEN Ratio%', 'PEN_Ratio'], ['PEN Ratio', 'PEN_Ratio'],
  ['CRIT Rate%', 'CRIT_Rate'], ['CRIT Rate', 'CRIT_Rate'], ['CRIT DMG%', 'CRIT_DMG'], ['CRIT DMG', 'CRIT_DMG'],
  ['Sheer Force', 'Sheer_Force'], ['Impact%', 'Impact'], ['Impact', 'Impact'],
  ['Flat ATK', 'ATK'], ['Flat HP', 'HP'], ['Flat DEF', 'DEF'],
  ['ATK%', 'ATK%'], ['HP%', 'HP%'], ['DEF%', 'DEF%'], ['ATK', 'ATK'], ['HP', 'HP'], ['DEF', 'DEF'], ['PEN', 'PEN'],
];
const PRY_STAT_RE = new RegExp(`\\b(?:(${PRY_ELEMENTS.join('|')}) DMG%?|${PRY_STATS.map(([w]) => w).join('|').replace(/ /g, '\\s+')})`, 'gi');
/** "CRIT Rate% >= ATK%" -> the same priority with the app's stat names (Spanish UI) or as written (English UI). */
function pryStats(text) {
  const s = PRY_TXT(text);
  if (!s || loc() === 'en') return s;
  return s.replace(PRY_STAT_RE, (m, el) => {
    if (el) return `${STAT_SHORT.Element_DMG || STAT.Element_DMG || 'DMG'} (${elementName(el.replace(/\s+/g, '_').replace('Honed_Edge', 'HonedEdge'))})`;
    const hit = PRY_STATS.find(([w]) => w.toLowerCase() === m.replace(/\s+/g, ' ').toLowerCase());
    return hit ? (STAT_SHORT[hit[1]] || STAT[hit[1]] || m) : m;
  }).replace(/\buntil\b/gi, 'hasta').replace(/\band\b/gi, 'y');
}

S.gc = {}; // agentId -> { entry, url, busy, loading, none, error }
const gcPrefs = () => ({ official: true, prydwen: false, ...(S.store.settings?.guides || {}) });
const pryAvailable = () => typeof window.zzz?.prydwenGet === 'function';
const GC_ROWS = [['engines', 'gc.engines'], ['sets4', 'gc.sets4'], ['sets2', 'gc.sets2'], ['Drive4', 'gc.d4'], ['Drive5', 'gc.d5'], ['Drive6', 'gc.d6'], ['subs', 'gc.subs'], ['targets', 'gc.targets']];
// Rows show the app's own pictures (W-Engine and disc set icons from the game data), never Prydwen's.
const pryWId = (en) => { const k = pryNorm(en); const e = Object.entries(S.locale?.wengines || {}).find(([, x]) => pryNorm(x?.en) === k); return e ? e[0] : null; };
const wIcon = (id) => (id == null ? '' : (S.wById?.get(String(id)) || S.wById?.get(Number(id)))?.icon || '');
function gcItem({ rank, icon, name, tag, have, both, why }) {
  const inner = `${rank ? `<span class="gc-rank">${h(rank)}</span>` : ''}${icon ? `<img class="gc-ic" src="${h(img(icon))}" alt="">` : '<span class="gc-ic ph" aria-hidden="true"></span>'}<span class="gc-name">${h(name)}${tag ? ` <span class="hint">${h(tag)}</span>` : ''}</span>`;
  // "Por qué se recomienda": the picture and name open the reasons below, like a spoiler.
  const body = why ? `<button type="button" class="gc-whybtn" data-gc-why="${h(why)}" aria-expanded="false" title="${h(t('why.title'))}">${inner}</button>` : inner;
  return `<li class="gc-item${both ? ' both' : ''}">${body}${have ? iconOk() : ''}${both ? `<span class="vh">${h(t('gc.both'))}</span>` : ''}</li>`;
}
const setIdOf = (en) => { const k = pryNorm(en); const e = Object.entries(S.locale?.suits || {}).find(([, x]) => pryNorm(x?.en) === k); return e ? e[0] : null; };
const whyKey = (kind, id) => (id ? `${kind}:${id}` : '');

// ------------------------------------------------------------ "Por qué se recomienda"
// What the W-Engine or set does (the app's Spanish summary, or the game's English text until one exists) and
// why it suits this agent: role and element, the stats its profile wants, the conditions of its effect, which
// guides recommend it, and the score this build would get with that W-Engine.
S.why = {};
async function gcWhyHTML(key, b, agentId) {
  const [kind, id] = key.split(':');
  if (!(key in S.why)) S.why[key] = await window.zzz.whyInfo?.(kind, id).catch(() => null) || null;
  const info = S.why[key];
  if (!info) return `<p class="hint">${h(t('why.none'))}</p>`;
  const r = b?.result || {};
  const a = r.agent || S.agentsById.get(String(agentId)) || {};
  const agent = a.name || '';
  const wanted = new Set((r.upgrades || []).flatMap((u) => [...(u.idealMains || []), ...(u.wantedSubs || [])]));
  const prof = r.buildType ? profileName(r.buildType) : '';
  const lines = [];
  const add = (text) => lines.push(h(text)); // plain text
  const addH = (html) => lines.push(html); // already escaped
  // English: the game's own text. Spanish: the app's summary, or the English text until the next version has one.
  const effect = (es, en) => (window.__lang === 'en' ? (en ? h(en) : h(t('why.noText'))) : es ? h(es) : en ? `${h(en)} <span class="hint">${h(t('why.enOnly'))}</span>` : h(t('why.noText')));
  if (kind === 'w') {
    if (info.type && a.specialty) add(info.type === a.specialty ? t('why.wType', roleName(info.type), agent) : t('why.wTypeOther', roleName(info.type), agent, roleName(a.specialty)));
    if (info.stat) add(t('why.stat', STAT[info.stat] || info.stat) + (wanted.has(info.stat) && prof ? t('why.statWanted', prof) : '.'));
    addH(`${h(t('why.effect'))} ${effect(info.es, info.en)}`);
  } else {
    addH(`<b>${h(t('why.p2'))}</b> ${effect(info.es?.[2], info.en?.[2])}`);
    addH(`<b>${h(t('why.p4'))}</b> ${effect(info.es?.[4], info.en?.[4])}`);
    if (info.elem && a.element) add(info.elem === a.element ? t('why.p2Elem', elementName(info.elem)) : t('why.p2ElemOther', elementName(info.elem), agent, elementName(a.element)));
    else if (info.stat && wanted.has(info.stat) && prof) add(t('why.p2Wanted', STAT[info.stat] || info.stat, prof));
  }
  for (const c of info.conds || []) {
    if (c.kind === 'role' && a.specialty) add(c.role === a.specialty ? t('why.condRoleOk', roleName(c.role), agent) : t('why.condRoleNo', roleName(c.role), agent, roleName(a.specialty)));
    if (c.kind === 'elem' && a.element) add(c.elem === a.element ? t('why.condElemOk', elementName(c.elem), agent) : t('why.condElemNo', elementName(c.elem), agent, elementName(a.element)));
    if (c.kind === 'stat' && r.stats && c.key in r.stats) {
      const have = Math.round(Number(r.stats[c.key]) * 10) / 10;
      add(t(have >= c.min ? 'why.condStatOk' : 'why.condStatNo', STAT[c.stat] || c.stat, `${c.min}${c.pct ? ' %' : ''}`, `${have}${c.pct ? ' %' : ''}`));
    }
  }
  // Which guides recommend it (whatever columns are ticked).
  const data = S.gc[String(agentId)]?.entry?.data;
  const keys = gcKeys(b, data);
  const en = kind === 's' ? S.locale?.suits?.[id]?.en : null;
  const inOff = kind === 'w' ? keys.official?.w.has(String(id)) : en && keys.official?.s.has(pryNorm(en));
  const inPry = kind === 'w' ? keys.prydwen?.w.has(String(id)) : en && keys.prydwen?.s.has(pryNorm(en));
  if (inOff && inPry) add(t('why.both')); else if (inOff) add(t('why.onlyOff')); else if (inPry) add(t('why.onlyPry'));
  // This build with it.
  if (kind === 'w' && r.composite) {
    if (String(r.wEngine?.id || '') === String(id)) add(t('why.equipped'));
    else {
      const s = await window.zzz.whyScore?.(agentId, id).catch(() => null);
      const now = r.composite.rating?.grade === 'INCOMPLETE' ? null : `${r.composite.rating.grade} (${r.composite.score})`;
      if (s && s.grade !== 'INCOMPLETE' && now) add(t('why.score', `${s.grade} (${s.score})`, now));
    }
  }
  if (kind === 's' && r.discs) {
    const n = Object.values(r.discs).filter((d) => d && pryNorm(d.set) === pryNorm(en || '')).length;
    if (n) add(t('why.pieces', n));
  }
  return `<ul class="why-list">${lines.map((x) => `<li>${x}</li>`).join('')}</ul>`;
}
// Open reasons survive a redraw of the table (a sync, a data update, the Prydwen column arriving).
S.whyOpen = { agentId: null, open: [] }; // [{ key, i }]: i = position of that button in the table
const whyPos = (btn) => [...(btn.closest('#gcBox')?.querySelectorAll('[data-gc-why]') || [])].indexOf(btn);
function gcRestoreWhy(agentId) {
  if (S.whyOpen.agentId !== agentId) { S.whyOpen = { agentId, open: [] }; return; }
  const btns = [...document.querySelectorAll('#gcBox [data-gc-why]')];
  for (const o of S.whyOpen.open) { const b = btns[o.i]?.dataset.gcWhy === o.key ? btns[o.i] : btns.find((x) => x.dataset.gcWhy === o.key); if (b && b.getAttribute('aria-expanded') !== 'true') void gcToggleWhy(b, agentId, true); }
}
async function gcToggleWhy(btn, agentId, restoring = false) {
  const li = btn.closest('.gc-item');
  const open = li.querySelector('.gc-why');
  if (S.whyOpen.agentId !== agentId) S.whyOpen = { agentId, open: [] };
  const key = btn.dataset.gcWhy, i = whyPos(btn);
  if (open) { open.remove(); btn.setAttribute('aria-expanded', 'false'); S.whyOpen.open = S.whyOpen.open.filter((o) => !(o.key === key && o.i === i)); return; }
  if (!restoring) S.whyOpen.open.push({ key, i });
  const box = document.createElement('div');
  box.className = 'gc-why'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', t('why.title'));
  box.innerHTML = `<p class="hint">${h(t('why.loading'))}</p>`;
  li.appendChild(box); btn.setAttribute('aria-expanded', 'true');
  const b = S.gcBuild?.agentId === agentId ? S.gcBuild.b : null;
  try { box.innerHTML = `<b class="why-title">${h(t('why.title'))}</b>${await gcWhyHTML(btn.dataset.gcWhy, b, agentId)}`; } catch (e) { box.innerHTML = `<p class="hint">${h(t('why.none'))}</p>`; console.error('why', e); }
}
const gcItems = (arr) => (arr.length ? `<ul class="gc-items">${arr.join('')}</ul>` : '');
// Stat priorities as chips with the operators between them (≥, >, =, "o").
const GC_OPS = { '>=': '≥', '≥': '≥', '>': '>', '=': '=', '/': 'or', ',': '' };
function gcChips(text) {
  const parts = String(text || '').split(/\s*(>=|≥|>|=|\/|,)\s*/).filter((x) => x !== '');
  const op = (x) => (GC_OPS[x] === 'or' ? t('or').trim() : GC_OPS[x]);
  return parts.length ? `<div class="gc-chips">${parts.map((x) => (x in GC_OPS ? (op(x) ? `<span class="gc-op">${h(op(x))}</span>` : '') : `<span class="pill">${h(x)}</span>`)).join('')}</div>` : '';
}
const gcChipList = (arr, op = '') => (arr.length ? `<div class="gc-chips">${arr.map((x, i) => `${i && op ? `<span class="gc-op">${h(op)}</span>` : ''}<span class="pill${x.have ? ' have' : ''}">${h(x.text ?? x)}</span>`).join('')}</div>` : '');

// The official guide: the PC's own (HoYoLAB), or on the phone the copy that came from the PC.
const gcGuide = (b) => b.guide || b.pcGuide || null;
// What each guide recommends, as keys, to tag the W-Engines and sets that both recommend.
function gcKeys(b, data) {
  const g = gcGuide(b);
  return {
    official: g ? { w: new Set((g.weapons || []).map((w) => String(w.id))), s: new Set((g.sets || []).map((x) => pryNorm(x.set))) } : null,
    prydwen: data ? { w: new Set(data.engines.map((e) => pryWId(e.name)).filter(Boolean)), s: new Set([...data.sets.map((x) => pryNorm(x.name)), ...(data.sets[0]?.twoPc || []).flatMap((o) => o.names.map(pryNorm))]) } : null,
  };
}

function gcOfficialCells(b, other) {
  const g = gcGuide(b);
  if (!g) return null;
  const mainOf = (slot) => { const m = (g.mains || []).find((x) => x.slot === slot); return m ? gcChipList(m.wanted.map((x) => STAT[x] || x), t('or').trim()) : ''; };
  const set = (x, i) => gcItem({ rank: i + 1, icon: S.setIcons?.[x.set], name: x.name, have: x.met, both: other?.s.has(pryNorm(x.set)), why: whyKey('s', setIdOf(x.set)) });
  return {
    engines: gcItems((g.weapons || []).map((w, i) => gcItem({ rank: w.rank || i + 1, icon: wIcon(w.id), name: w.name, have: w.equipped, both: other?.w.has(String(w.id)), why: whyKey('w', w.id) }))),
    sets4: gcItems((g.sets || []).filter((x) => x.need >= 4).map(set)),
    sets2: gcItems((g.sets || []).filter((x) => x.need < 4).map(set)),
    Drive4: mainOf('Drive4'), Drive5: mainOf('Drive5'), Drive6: mainOf('Drive6'),
    subs: gcChipList((g.subs || []).map((x) => STAT[x.type] || x.name)),
    targets: gcChipList((g.targets || []).map((x) => ({ text: `${x.name} ${x.goal}${x.percent ? '%' : ''}`, have: x.met }))),
  };
}

function gcPrydwenCells(b, data, other) {
  const r = b.result || {};
  const myW = String(r.wEngine?.id || '');
  const pieces = {};
  for (const d of Object.values(r.discs || {})) if (d?.set) pieces[pryNorm(d.set)] = (pieces[pryNorm(d.set)] || 0) + 1;
  const setIcon = (en) => S.setIcons?.[Object.keys(S.setIcons || {}).find((k) => pryNorm(k) === pryNorm(en))] || '';
  const two = data.sets[0]?.twoPc || [];
  return {
    engines: gcItems(data.engines.slice(0, 6).map((e, i) => { const id = pryWId(e.name); return gcItem({ rank: i + 1, icon: wIcon(id), name: pryLocName('wengines', e.name), tag: e.sup ? `(${e.sup})` : '', have: id && id === myW, both: id && other?.w.has(id), why: whyKey('w', id) }); })),
    sets4: gcItems(data.sets.slice(0, 5).map((x, i) => gcItem({ rank: i + 1, icon: setIcon(x.name), name: pryLocName('suits', x.name), have: (pieces[pryNorm(x.name)] || 0) >= 4, both: other?.s.has(pryNorm(x.name)), why: whyKey('s', setIdOf(x.name)) }))),
    sets2: gcItems(two.slice(0, 6).map((o, i) => gcItem({ rank: i + 1, icon: setIcon(o.names[0]), name: o.names.map((n) => pryLocName('suits', n)).join(' / '), tag: o.recommended ? `(${t('gc.recommended')})` : '', have: o.names.some((n) => (pieces[pryNorm(n)] || 0) >= 2), both: o.names.some((n) => other?.s.has(pryNorm(n))), why: whyKey('s', setIdOf(o.names[0])) }))),
    Drive4: gcChips(pryStats(data.mains.Drive4)), Drive5: gcChips(pryStats(data.mains.Drive5)), Drive6: gcChips(pryStats(data.mains.Drive6)),
    subs: gcChips(pryStats(data.subs)),
    targets: gcChipList(data.endgame.map((x) => `${pryStats(x.stat)} ${x.value}`)),
  };
}

const gcLoadingText = (st) => { const sec = Math.ceil(((st.until || 0) - Date.now()) / 1000); return sec > 0 ? t('gc.loadingIn', sec) : t('gc.loading'); };
/** Counts down the wait for Prydwen's turn in the column header, once a second, while it is reading. */
function gcTick(agentId) {
  const st = S.gc[String(agentId)];
  if (!st) return;
  clearInterval(st.timer);
  const upd = () => {
    const el = document.querySelector(`#gcBox[data-agent="${String(agentId)}"] .gc-note.pry`);
    if (el && st.loading) el.textContent = gcLoadingText(st);
    if (!st.loading) clearInterval(st.timer);
  };
  upd();
  st.timer = setInterval(upd, 1000);
}

function gcInner(b, agentId) {
  const p = gcPrefs();
  const pry = pryAvailable();
  const st = S.gc[agentId] || {};
  const cols = [];
  const keys = p.official && p.prydwen && pry ? gcKeys(b, st.entry?.data) : {};
  if (p.official) {
    const cells = gcOfficialCells(b, keys.prydwen);
    cols.push({ head: h(t('gc.official')), note: cells ? '' : h(b.officialNote || t(window.__apk ? 'gc.officialApk' : S.store.hoyolab?.connected ? 'gc.noOfficial' : 'gc.connect')), cells: cells || {} });
  }
  if (p.prydwen && pry) {
    const data = st.entry?.data;
    const loading = !st.error && (st.loading || (st.busy && !data));
    const note = st.error ? h(t('gc.error', st.error)) : loading ? h(gcLoadingText(st)) : st.none || (st.entry && !data) ? h(t('gc.none')) : '';
    cols.push({ head: 'Prydwen', note, noteCls: loading ? 'pry' : '', cells: data ? gcPrydwenCells(b, data, keys.official) : {} });
  }
  // A guide with nothing to show (no official guide for this agent, Prydwen has none) does not take a column:
  // its note goes above the table, and the guides that do have something get the width.
  const empty = (c) => !Object.values(c.cells).some(Boolean) && !c.noteCls;
  const shown = cols.some((c) => !empty(c)) ? cols.filter((c) => !empty(c)) : [];
  const colNotes = cols.filter((c) => !shown.includes(c) && c.note).map((c) => `<p class="hint gc-note gc-colnote"><b>${c.head}:</b> ${c.note}</p>`).join('');
  const toggles = `<div class="gc-src" role="group" aria-label="${h(t('gc.sources'))}">
    <label class="check"><input type="checkbox" data-gsrc="official" ${p.official ? 'checked' : ''}> ${h(t('gc.official'))}</label>
    ${pry ? `<label class="check"><input type="checkbox" data-gsrc="prydwen" ${p.prydwen ? 'checked' : ''}> Prydwen</label>` : ''}</div>`;
  const table = !cols.length ? `<p class="hint">${h(t('gc.pick'))}</p>` : !shown.length ? colNotes : `${colNotes}<div class="gc-wrap"><table class="gc-table" style="--gc-cols:${shown.length}">
    <thead><tr><td class="gc-corner"></td>${shown.map((c) => `<th scope="col">${c.head}${c.note ? `<div class="hint gc-note ${c.noteCls || ''}" ${c.noteCls ? 'aria-live="polite"' : ''}>${c.note}</div>` : ''}</th>`).join('')}</tr></thead>
    <tbody>${GC_ROWS.map(([k, label]) => `<tr><th scope="row">${h(t(label))}</th>${shown.map((c) => `<td data-src="${c.head}">${c.cells[k] || '<span class="hint">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const entry = st.entry;
  const waitMin = Math.ceil(Math.max(0, (st.manualAt || 0) - Date.now()) / 60000);
  const reread = p.prydwen && pry && !st.busy ? (waitMin > 0 ? `<span class="hint gc-reread-wait">${h(t('gc.rereadWait', waitMin))}</span>` : `<button type="button" class="btn small" data-gc-reread>${h(t('gc.reread'))}</button>`) : '';
  const source = p.prydwen && pry ? `<div class="gc-foot-row"><p class="hint gc-foot">${h(t('gc.credit'))} <a href="#" data-gc-open>${h(t('gc.openPage'))}</a>.${entry?.at ? ` ${h(t(entry.data ? 'gc.readOn' : 'gc.readOnNone', new Date(entry.at).toLocaleDateString(loc())))}` : ''}${entry?.data?.variants > 1 ? ` ${h(t('gc.variants'))}` : ''}</p>${reread}</div>` : '';
  const legend = keys.official && keys.prydwen ? `<p class="hint gc-legend"><span class="gc-swatch" aria-hidden="true"></span>${h(t('gc.bothLegend'))}</p>` : '';
  const whyHint = shown.length ? `<p class="hint gc-whyhint">${h(t('why.hint'))}</p>` : '';
  return `<div class="guide-head"><h3 class="section-title">${h(t('gc.title'))}</h3>${toggles}</div>${whyHint}${table}${legend}${source}`;
}

function compareSection(b, agentId) {
  if (!gcGuide(b) && !pryAvailable()) return '';
  return `<section class="guide gcompare" id="gcBox" data-agent="${h(agentId)}">${gcInner(b, agentId)}</section>`;
}

function gcRefresh(agentId) {
  const box = $('#gcBox');
  if (!box || box.dataset.agent !== String(agentId) || !S.gcBuild || S.gcBuild.agentId !== agentId) return;
  box.innerHTML = gcInner(S.gcBuild.b, agentId);
  gcRestoreWhy(agentId);
}

function wireCompare(agentId, b) {
  S.gcBuild = { agentId, b };
  const box = $('#gcBox');
  if (!box) return;
  gcRestoreWhy(agentId);
  box.addEventListener('change', (e) => {
    const k = e.target.closest('[data-gsrc]')?.dataset.gsrc;
    if (!k) return;
    const patch = { [k]: e.target.checked };
    S.store.settings = { ...S.store.settings, guides: { ...gcPrefs(), ...patch } };
    window.zzz.setSettings({ settings: { guides: patch } });
    gcRefresh(agentId);
    if (k === 'prydwen' && e.target.checked) gcLoad(agentId);
  });
  box.addEventListener('click', (e) => {
    const why = e.target.closest('[data-gc-why]');
    if (why) { void gcToggleWhy(why, agentId); return; }
    if (e.target.closest('[data-gc-reread]')) { void gcLoad(agentId, { manual: true }); return; }
    if (!e.target.closest('[data-gc-open]')) return;
    e.preventDefault();
    const url = S.gc[agentId]?.url;
    if (url) window.zzz.openExternal(url);
  });
  gcLoad(agentId);
}

// manual: the "Volver a leer Prydwen" button (one page, at most once an hour; see prydwen.js).
async function gcLoad(agentId, { manual = false } = {}) {
  if (!gcPrefs().prydwen || !pryAvailable()) return;
  const id = String(agentId);
  const st = S.gc[id] = S.gc[id] || {};
  if (st.busy) return;
  st.busy = true; st.error = ''; st.none = false;
  try {
    const got = await window.zzz.prydwenGet(id);
    st.entry = got.entry; st.url = got.url; st.manualAt = Date.now() + (got.manualIn || 0);
    gcRefresh(agentId);
    if (manual && got.manualIn > 0) return;
    if (manual && got.entry) {
      // Just this agent's page again.
      st.url = `https://www.prydwen.gg/zenless/characters/${got.entry.slug}`;
      st.until = Date.now(); st.loading = true; gcRefresh(agentId); gcTick(agentId);
      const res = await window.zzz.prydwenFetch({ slug: got.entry.slug, mode: 'manual' });
      if (res?.html) { const data = prydwenParseAgent(res.html); const saved = await window.zzz.prydwenSave({ agentId: id, slug: got.entry.slug, data, none: !data }); st.entry = saved.entry; }
      st.manualAt = Date.now() + 3600e3;
      return;
    }
    if (got.entry && !got.entryDue) return;
    let list = got.index?.list || [];
    const waitFor = async (steps) => {
      try { const w = await window.zzz.prydwenWait(); st.until = Date.now() + (w?.ms || 0) + (steps - 1) * (w?.gap || 10000); } catch { st.until = 0; }
    };
    if (got.indexDue) {
      await waitFor(2);
      st.loading = true; gcRefresh(agentId); gcTick(agentId);
      const res = await window.zzz.prydwenFetch({ index: true });
      if (res?.html) { const parsed = prydwenParseIndex(res.html); const saved = await window.zzz.prydwenSave({ index: parsed }); list = saved.index?.list || parsed; }
    }
    let slug = prydwenMatch(list).get(id) || got.entry?.slug;
    if (!slug && !got.indexDue) {
      // Not in Prydwen's list: a new agent. The list is read again a day after the last read (or now, when
      // asked with the button), not a week.
      await waitFor(2);
      st.loading = true; gcRefresh(agentId); gcTick(agentId);
      const res = await window.zzz.prydwenFetch({ index: true, mode: manual ? 'manual' : 'missing' });
      if (res?.html) { const parsed = prydwenParseIndex(res.html); const saved = await window.zzz.prydwenSave({ index: parsed }); list = saved.index?.list || parsed; slug = prydwenMatch(list).get(id); }
      if (manual) st.manualAt = Date.now() + 3600e3;
    }
    if (!slug) { st.none = true; return; }
    st.url = `https://www.prydwen.gg/zenless/characters/${slug}`;
    await waitFor(1);
    st.loading = true; gcRefresh(agentId); gcTick(agentId);
    const res = await window.zzz.prydwenFetch({ slug });
    if (res?.html) {
      const data = prydwenParseAgent(res.html);
      const saved = await window.zzz.prydwenSave({ agentId: id, slug, data, none: !data });
      st.entry = saved.entry;
    }
  } catch (e) {
    st.error = cleanErr(e);
  } finally {
    st.busy = false; st.loading = false; st.until = 0;
    clearInterval(st.timer);
    gcRefresh(agentId);
  }
}

function bangbooIcon(o) {
  const id = o.id || S.bangboo?.byName?.[o.name];
  if (!id) return null;
  if (S.store.icons?.buddy?.[id]) return S.store.icons.buddy[id];
  const hash = S.bangboo?.icons?.[id];
  return hash ? `${S.bangboo.prefix}${hash}.png` : null;
}

async function runCalc(agentId) {
  const box = $('#matsBox'); const btn = $('#calcBtn');
  if (btn) { btn.disabled = true; btn.textContent = t('guide.calcBusy'); }
  try {
    const { rows, coinId } = await window.zzz.hoyoCalc(agentId);
    const missing = rows.filter((r) => r.missing > 0);
    const fmtN = (n) => Number(n).toLocaleString(loc());
    box.innerHTML = `<h4>${h(t('guide.mats'))}</h4>${!rows.length ? `<p class="hint">${h(t('guide.allDone'))}</p>` : `
      <p class="hint">${h(missing.length ? t('guide.missingN', missing.length) : t('guide.haveAll'))}${h(t('guide.delay'))}</p>
      <table class="mats"><tr><th>${h(t('mats.material'))}</th><th style="text-align:right">${h(t('mats.need'))}</th><th style="text-align:right">${h(t('mats.have'))}</th><th style="text-align:right">${h(t('mats.missing'))}</th></tr>
      ${rows.map((r) => `<tr><td>${r.icon ? `<img src="${h(r.icon)}" alt="">` : ''}<span>${h(r.name)}</span></td><td>${fmtN(r.need)}</td><td>${fmtN(r.have)}</td><td class="${r.missing ? 'miss' : 'ok'}">${r.missing ? fmtN(r.missing) : '✓'}</td></tr>`).join('')}</table>`}
      <div><button class="btn small ghost" id="calcBtn">${h(t('mats.recalc'))}</button></div>`;
    $('#calcBtn').addEventListener('click', () => runCalc(agentId));
  } catch (e) {
    toast(cleanErr(e), 'err');
    if (btn) { btn.disabled = false; btn.textContent = t('guide.calc'); }
  }
}

function cleanErr(e) { return String(e?.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); }
