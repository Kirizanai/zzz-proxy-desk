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
// Broken game images (missing art) are hidden; inline onerror handlers are not allowed by the page's CSP.
document.addEventListener('error', (e) => { if (e.target instanceof HTMLImageElement) e.target.style.visibility = 'hidden'; }, true);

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
const wName = (id) => S.wById.get(String(id))?.name || '';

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
  document.querySelectorAll('.tools [data-nav]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.nav === S.view || (S.view === 'build' && b.dataset.nav === 'builds'))));
}

function renderUidStatus() {
  const st = S.store;
  $('#uidInput').value = st.uid || '';
  $('#uidStatus').textContent = st.lastFetch
    ? `${st.player?.name ? t('side.player', st.player.name, st.player.level) : ''}${t('side.lastScan', ago(st.lastFetch))}`
    : t('side.uidHint');
  $('#autoToggle').checked = !!st.autoRefresh?.enabled;
  $('#autoMinutes').value = st.autoRefresh?.minutes || 10;
}

// ------------------------------------------------------------ main: empty
function renderEmpty() {
  $('#main').innerHTML = `${window.__web ? `<div id="blUpd">${updCard()}</div>` : ''}<section class="empty">
    <h2>${h(t('empty.title'))}</h2>
    <p>${h(t(window.__apk ? 'empty.bodyApk' : 'empty.body'))}</p>
    <div class="actions">${window.__web ? '' : `<button class="btn primary" data-go="hoyo">${h(t('empty.hoyo'))}</button>`}<button class="btn ${window.__web ? 'primary' : ''}" data-go="uid">${h(t('empty.uid'))}</button><button class="btn" data-go="capture">${h(t('empty.capture'))}</button>${window.__apk ? `<button class="btn" data-go="xfer">${h(t('xfer.fromPc'))}</button>` : ''}</div>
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
function discCard(slot, disc, ds, upgrade, { compact = false, compareFrom = null } = {}) {
  if (!disc) return `<div class="disc empty-slot"><div>${h(t('disc.n', slotN(slot)))}</div><div>${h(t('disc.empty'))}</div></div>`;
  const wanted = new Set(upgrade?.wantedSubs || []);
  const dead = new Set(upgrade?.deadSubs || []);
  const g = gradeStyle(ds?.rating);
  return `<div class="disc">${compact && ds?.rating ? `<span class="disc-medal">${chip(ds.rating)}</span>` : ''}
    <div class="disc-top">
      <div class="record" style="${h(g.style)}"><img src="${h(img(S.setIcons[disc.set]))}" alt=""><b>${slotN(slot)}</b></div>
      <div>${setLabelHTML(disc.set)}${compact ? '' : compareFrom && ds?.breakdown ? `<button type="button" class="ds why" data-why="${slot}" title="${h(t('dx.hint'))}">${chip(ds?.rating)} <span>${h(Math.round(ds?.score ?? 0))} pts</span>${disc.level < 15 ? `<span>+${h(disc.level)}</span>` : ''}<span class="q" aria-hidden="true">?</span></button>` : `<div class="ds">${chip(ds?.rating)} <span>${h(Math.round(ds?.score ?? 0))} pts</span>${disc.level < 15 ? `<span>+${h(disc.level)}</span>` : ''}</div>`}</div>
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
  for (const x of g.targets || []) if (!x.met && x.current != null) out.push(`<li>${t('adv.officialTarget', h(x.name), h(x.current), h(x.goal), h(Math.round((x.goal - x.current) * 10) / 10), x.percent ? t('pct') : '')}</li>`);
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
    const want = (u.missingSubs.length ? u.missingSubs : u.wantedSubs).map((x) => STAT[x] || x).join(', ');
    if (u.missing) items.push(`<li>${t('adv.empty', slotN(u.slot), h(ideal), h(u.wantedSubs.map((x) => STAT[x] || x).join(', ')))}</li>`);
    else if (!u.mainOk) items.push(`<li>${t('adv.wrongMain', slotN(u.slot), h(STAT[u.currentMain] || u.currentMain), h(ideal))}</li>`);
    else if (!['X', 'S+', 'S'].includes(u.grade)) {
      const deadTxt = u.deadSubs.length ? t('adv.dead', h(u.deadSubs.map((x) => STAT[x] || x).join(', '))) : '';
      items.push(`<li>${t('adv.replace', slotN(u.slot), h(u.grade), h(Math.round(u.score)), h(want || t('adv.betterSubs')), deadTxt)}</li>`);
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
function statsSection(b) {
  const r = b.result;
  if (!r.screenStats) return '';
  const view = statsView();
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
      <label class="switch"><input type="checkbox" id="battleToggle" ${view.battle ? 'checked' : ''}><span class="track" aria-hidden="true"></span>${h(t('sv.battle'))}</label></div>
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
    <div class="num">${inc ? h(t('hero.missing')) : h(c.score)}</div>
    ${inc ? '' : MEDAL_CLS[c.rating.grade] ? `<div class="tier-medal">${medal(c.rating.grade, share ? 'lg' : 'xl')}</div>` : `<div class="tier"><span class="${isGrad ? 'stamp-g' : ''}" style="${isGrad ? `--g:${h(c.rating.color)}` : ''}">${h(gradeLabel(c.rating.grade))}</span></div>`}
  </div>`;
}

function renderBuild(agentId) {
  const b = S.builds.get(agentId);
  if (!b) return renderEmpty();
  if (!b.result) { $('#main').innerHTML = `<p class="notice">${h(t('build.cantScore', b.error))}</p>`; return; }
  const r = b.result;
  const a = r.agent;
  const c = r.composite;
  const bd = c.breakdown || {};
  const W = bd.componentWeights || S.C.BUILD_SCORE_WEIGHTS;
  const up = Object.fromEntries(r.upgrades.map((u) => [u.slot, u]));
  const types = r.availableBuildTypes || [];
  const bar = BKEYS.map(([k, wk, , col]) => `<span style="width:${Math.max(0, (bd[k] || 0) * W[wk])}%;background:${col}"></span>`).join('');
  const legend = BKEYS.map(([k, wk, lab, col]) => `<div><span class="k"><i style="background:${col}"></i>${h(t('bk.weight', t(lab), Math.round(W[wk] * 100)))}</span><span class="v">${bd[k] != null ? h(bd[k]) : '—'}<small>/100</small></span></div>`).join('');
  const notes = (r.feedback || []).filter((f) => f.category !== 'disc').map((f) => `<li>${h(translateFeedback(f.message))}</li>`).join('');

  const nb = blNeighbours(agentId);
  $('#main').innerHTML = `
  <nav class="bnav" aria-label="${h(t('bl.nav'))}">
    <button type="button" class="btn small ghost" id="bBack">‹ ${h(t('bl.title'))}</button>
    ${nb.i >= 0 ? `<span class="hint">${h(t('bl.pos', nb.i + 1, nb.n))}</span>` : ''}
    <span class="bnav-arrows"><button type="button" class="btn small" id="bPrev" ${nb.prev ? '' : 'disabled'} aria-label="${h(t('bl.prev'))}${nb.prev ? `: ${h(nb.prev.name)}` : ''}">‹ ${h(nb.prev?.name || '')}</button>
    <button type="button" class="btn small" id="bNext" ${nb.next ? '' : 'disabled'} aria-label="${h(t('bl.next'))}${nb.next ? `: ${h(nb.next.name)}` : ''}">${h(nb.next?.name || '')} ›</button></span>
  </nav>
  <section class="hero">
    <img class="portrait" src="${h(img(a.icon))}" alt="">
    <div>
      <h2>${h(a.name)}</h2>
      <div class="meta">
        <span>${h(elementName(a.element))}, ${h(roleName(a.specialty))}</span>
        <span>W-Engine <strong>${h(r.wEngine?.name || t('build.none'))}</strong>${r.wEngine ? ` R${h(r.wEngineRefinement)}` : ''}</span>
        <span>Mindscape <strong>M${h(r.mindscapeLevel)}</strong></span>
        ${types.length > 1 ? `<label>${h(t('build.profile'))} <select id="ptype">${types.map((x) => `<option ${x === r.buildType ? 'selected' : ''}>${h(x)}</option>`).join('')}</select></label>` : `<span>${h(t('build.profile'))} <strong>${h(r.buildType || '—')}</strong></span>`}
      </div>
      <div class="toolbar">
        ${window.__web ? '' : `<button class="btn" id="shareBtn" ${c.rating.grade === 'INCOMPLETE' ? 'disabled' : ''}>${h(t('build.share'))}</button>`}
        <button class="btn" id="editBtn">${h(t('build.edit'))}</button>
        <button class="btn ghost" id="delBtn">${h(t('build.remove'))}</button>
      </div>
    </div>
    ${hero(r)}
  </section>
  ${c.rating.grade === 'INCOMPLETE'
    ? `<p class="notice">${h(c.breakdown?.message?.startsWith('Incomplete build - ') && /\d\/6/.test(c.breakdown.message) ? t('build.missingDiscs', c.breakdown.message.match(/(\d)\/6/)[1]) : t('build.invalidDisc'))}</p>`
    : `<section class="breakdown"><div class="bar" role="img" aria-label="${h(t('build.barAria'))}">${bar}</div><div class="legend">${legend}</div></section>`}
  <section class="cols">
    <div>
      <h3 class="section-title">${h(t('build.discs'))}</h3><p class="hint" style="margin:-6px 0 10px">${h(t('dx.hint'))}</p>
      <div class="discs" id="buildDiscs">${SLOTS.map((s) => discCard(s, r.discs?.[s], r.discScores?.[s], up[s], { compareFrom: agentId })).join('')}</div>
    </div>
    <div>
      <h3 class="section-title">${h(t('build.whatToChange'))}</h3>
      <ul class="advice">${adviceItems(r, b.guide)}</ul>
      ${statsSection(b)}
      ${notes ? `<ul class="notes">${notes}</ul>` : ''}
    </div>
  </section>
  ${historySection(b)}
  ${guideSection(b)}`;

  $('#calcBtn')?.addEventListener('click', () => runCalc(agentId));
  $('#buildDiscs').addEventListener('click', (e) => {
    const el = e.target.closest('[data-compare]'); if (el) return openCompare(el.dataset.compare, el.dataset.slot);
    const w = e.target.closest('[data-why]'); if (w) openWhy(agentId, w.dataset.why, w);
  });
  bindHistoryChart();
  bindStatsSection(agentId);
  $('#ptype')?.addEventListener('change', async (e) => {
    const s = await window.zzz.setPref(agentId, e.target.value);
    if (s) { S.builds.set(agentId, s); renderBuild(agentId); renderRoster(); }
  });
  $('#shareBtn')?.addEventListener('click', () => openShare(agentId));
  $('#bBack')?.addEventListener('click', () => { S.view = 'builds'; renderRoster(); render(); });
  $('#bPrev')?.addEventListener('click', () => goBuild(-1));
  $('#bNext')?.addEventListener('click', () => goBuild(1));
  $('#editBtn').addEventListener('click', () => editInCapture(agentId));
  $('#delBtn').addEventListener('click', async () => {
    await window.zzz.deleteBuild(agentId); S.builds.delete(agentId);
    S.selected = null; S.view = 'empty'; renderRoster(); render();
  });
}


// ------------------------------------------------------------ official HoYoLAB guide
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
    + (myW && !(g.weapons || []).some((w) => w.equipped) ? `<li>${iconNo()}<span>${h(t('guide.youHave', myW.name))}</span><span class="r">${h(t('guide.offList'))}</span></li>` : '');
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

// ------------------------------------------------------------ HoYoLAB sidebar
function renderHoyo() {
  const st = S.store.hoyolab || {};
  const el = $('#hoyoBox');
  if (S.hoyoBusy) {
    el.innerHTML = `<h2>HoYoLAB</h2><p class="hint">${h(S.hoyoBusy)}</p>`;
    return;
  }
  if (!st.connected) {
    el.innerHTML = `<h2>HoYoLAB</h2><p class="hint">${h(t('hoyo.intro'))}</p>
      ${st.lastError ? `<p class="err">${h(st.lastError.msg)}</p>` : ''}
      ${window.__web ? `<p class="hint">${h(t('web.hoyoOnPc'))}</p>` : `<div class="row"><button class="btn primary" id="hoyoLogin">${h(t('hoyo.connect'))}</button></div>`}`;
    $('#hoyoLogin')?.addEventListener('click', hoyoLogin);
    return;
  }
  el.innerHTML = `<h2>HoYoLAB</h2><div><span class="who">${h(st.nickname || t('hoyo.connected'))}</span> <span class="hint">UID ${h(st.uid)}</span></div>
    <p class="hint">${h(st.lastSync ? t('hoyo.synced', ago(st.lastSync)) : t('hoyo.notSynced'))}</p>
    ${st.lastError ? `<p class="err">${h(t('hoyo.lastTry', ago(st.lastError.t), st.lastError.msg))}</p>` : ''}
    ${batteryMini()}
    <div class="row"><button class="btn primary small" id="hoyoSync">${h(t('hoyo.sync'))}</button>${window.__web ? '' : `<button class="btn ghost small" id="hoyoOut">${h(t('hoyo.disconnect'))}</button>`}</div>`;
  $('#battMini')?.addEventListener('click', () => { S.view = 'dailies'; renderRoster(); render(); });
  $('#hoyoSync').addEventListener('click', hoyoSync);
  $('#hoyoOut')?.addEventListener('click', async () => {
    await window.zzz.hoyoLogout();
    S.store.hoyolab = { connected: false };
    S.notes = { connected: false };
    toast(t('hoyo.disconnected'));
    renderHoyo(); if (S.view === 'build') render();
  });
}

async function hoyoLogin() {
  S.hoyoBusy = t('hoyo.loginBusy');
  renderHoyo();
  try {
    const st = await window.zzz.hoyoLogin();
    S.hoyoBusy = null;
    if (st.connected) { S.store.hoyolab = { ...st, connected: true }; renderHoyo(); await hoyoSync(); }
    else { renderHoyo(); if (st.reason) toast(st.reason, 'warn'); }
  } catch (e) { S.hoyoBusy = null; renderHoyo(); toast(cleanErr(e), 'err'); }
}

async function hoyoSync() {
  S.hoyoBusy = t('hoyo.reading'); renderHoyo();
  try {
    const r = await window.zzz.hoyoSync();
    S.store.hoyolab = r.status; S.store.player = { name: r.status.nickname, level: r.status.level };
    if (r.icons) S.store.icons = r.icons;
    S.hoyoBusy = null;
    await reloadBuilds();
    toast(t('hoyo.syncDone', r.synced, r.changes.length));
    if (r.unknown.length) toast(t('hoyo.unknownAgents', r.unknown.join(', ')), 'warn');
    if (!S.selected && S.builds.size) { S.selected = [...S.builds.values()].sort((a, b) => (b.result?.composite?.score ?? -1) - (a.result?.composite?.score ?? -1))[0].agentId; S.view = 'build'; }
    renderRoster(); render();
  } catch (e) {
    S.hoyoBusy = null;
    const msg = cleanErr(e);
    S.store.hoyolab = { ...S.store.hoyolab, lastError: { t: new Date().toISOString(), msg }, ...(/sesión de HoYoLAB se cerró|HoYoLAB session ended/.test(msg) ? { connected: false } : {}) };
    toast(msg, 'err');
  }
  renderHoyo();
}

/** Resolves once every picture in root has loaded or given up (after its fallback), or after ms. */
function imgsReady(root, ms = 4000) {
  const one = (i) => new Promise((res) => {
    const done = () => (i.complete && (i.naturalWidth > 0 || !i.dataset.fallback || i.dataset.fellBack === '1'));
    if (done()) return res();
    const check = () => { if (done()) { i.removeEventListener('load', check); i.removeEventListener('error', later); res(); } };
    const later = () => setTimeout(check, 0); // the fallback listener swaps the source first
    i.addEventListener('load', check); i.addEventListener('error', later);
  });
  return Promise.race([Promise.all([...root.querySelectorAll('img')].map(one)), new Promise((r) => setTimeout(r, ms))]);
}

// ------------------------------------------------------------ Builds tab
const RANK_ORDER = ['X', 'S+', 'S', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'INCOMPLETE'];
const blPrefs = () => ({ size: 'm', sort: 'score', ...(S.store.settings?.builds || {}) });
function blSetPref(patch) { S.store.settings = { ...S.store.settings, builds: { ...blPrefs(), ...patch } }; window.zzz.setSettings({ settings: { builds: patch } }); }
const blFold = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function blItems() {
  return [...S.builds.values()].map((b) => {
    const r = b.result; const a = S.agentsById.get(String(b.agentId)) || r?.agent || { name: b.agentId };
    const grade = r?.composite?.rating?.grade || 'INCOMPLETE';
    return { b, id: b.agentId, a, name: r?.agent?.name || a.name || b.agentId, grade, score: grade === 'INCOMPLETE' ? -1 : r.composite.score,
      src: ['enka', 'hoyolab'].includes(b.source) ? b.source : 'ocr', time: Date.parse(b.updatedAt) || 0 };
  });
}
/** Builds in the order and with the filters of the Builds tab (filtered = false: every build, same order). */
function blList({ filtered = true } = {}) {
  const f = S.bl || {}; const q = blFold(f.q);
  const sort = blPrefs().sort;
  let list = blItems();
  if (filtered) {
    list = list.filter((x) => (!q || blFold(x.name).includes(q))
      && (!f.el?.length || f.el.includes(x.a.element)) && (!f.sp?.length || f.sp.includes(x.a.specialty))
      && (!f.rk?.length || f.rk.includes(x.grade)) && (!f.src?.length || f.src.includes(x.src)));
  }
  const byName = (x, y) => x.name.localeCompare(y.name, loc());
  return list.sort(sort === 'name' ? byName : sort === 'recent' ? (x, y) => y.time - x.time || byName(x, y) : (x, y) => y.score - x.score || byName(x, y));
}
function blCard(x) {
  const r = x.b.result; const a = x.a;
  const inc = x.grade === 'INCOMPLETE';
  return `<button type="button" class="hb-card bl-card" data-open-agent="${h(x.id)}" style="${ELEMENT_COLOR[a.element] ? `--el:${h(ELEMENT_COLOR[a.element])}` : ''}" aria-label="${h(`${x.name}, ${inc ? t('roster.incomplete') : `${x.score} ${t('grade.rank', x.grade)}`}`)}">
    ${(r?.agent?.icon || a.icon) ? `<img class="hb-art" src="${h(img(r?.agent?.icon || a.icon))}" alt="">` : ''}
    ${a.elementIcon ? `<img class="bl-el" src="${h(img(a.elementIcon))}" alt="">` : ''}
    <span class="hb-name">${h(x.name)}</span>
    <span class="hb-score">${inc ? `<span class="bl-inc">${h(t('grade.incomplete'))}</span>` : `<b>${h(x.score)}</b>${medal(x.grade, 'md')}`}</span>
    <span class="bl-src">${h(t(`src.${x.src}`))} · ${h(ago(x.b.updatedAt))}</span>
  </button>`;
}
function blGridHTML() {
  const list = blList();
  if (!list.length) return `<div class="notice bl-none"><p>${h(t('bl.none'))}</p><div><button type="button" class="btn small" data-bl-clear>${h(t('bl.clear'))}</button></div></div>`;
  return `<div class="bl-grid size-${h(blPrefs().size)}">${list.map(blCard).join('')}</div>`;
}
function renderBuilds() {
  if (!S.builds.size) return renderEmpty();
  S.bl = { q: '', el: [], sp: [], rk: [], src: [], ...(S.bl || {}) };
  const f = S.bl; const p = blPrefs(); const items = blItems();
  const uniq = (fn) => [...new Set(items.map(fn).filter(Boolean))];
  const chipBtn = (grp, v, label, on) => `<button type="button" class="chip bl-chip ${on ? 'on' : ''}" aria-pressed="${on}" data-bl="${grp}" data-v="${h(v)}">${label}</button>`;
  const els = uniq((x) => x.a.element).sort((a2, b2) => elementName(a2).localeCompare(elementName(b2), loc()));
  const elIcon = (e) => items.find((x) => x.a.element === e)?.a.elementIcon;
  const sps = uniq((x) => x.a.specialty).sort((a2, b2) => roleName(a2).localeCompare(roleName(b2), loc()));
  const rks = RANK_ORDER.filter((g) => items.some((x) => x.grade === g));
  const srcs = ['hoyolab', 'enka', 'ocr'].filter((v) => items.some((x) => x.src === v));
  const any = f.q || f.el.length || f.sp.length || f.rk.length || f.src.length;
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(t('bl.title'))}</h2><p class="cap-steps" id="blCount"></p></div>
      <div class="seg" role="group" aria-label="${h(t('bl.size'))}">${['s', 'm', 'l'].map((k) => `<button type="button" class="btn small ${p.size === k ? 'primary' : ''}" aria-pressed="${p.size === k}" data-bl-size="${k}">${h(t(`bl.size.${k}`))}</button>`).join('')}</div></section>
    ${window.__web ? `<div id="blUpd">${updCard()}</div>` : ''}
    <div class="bl-tools">
      <div class="bl-row"><input type="search" id="blSearch" placeholder="${h(t('bl.search'))}" aria-label="${h(t('bl.search'))}" value="${h(f.q)}">
        <label class="sg-sort"><span>${h(t('sg.sortLabel'))}</span><select id="blSort">${['score', 'name', 'recent'].map((k) => `<option value="${k}" ${p.sort === k ? 'selected' : ''}>${h(t(`bl.sort.${k}`))}</option>`).join('')}</select></label>
        <button type="button" class="btn small ghost" id="blClear" data-bl-clear ${any ? '' : 'hidden'}>${h(t('bl.clear'))}</button></div>
      <details class="bl-filters" ${(S.blOpen ?? !window.matchMedia('(max-width: 820px)').matches) ? 'open' : ''}><summary>${h(t('bl.filters'))}${any ? ` <span class="cnt">${h(f.el.length + f.sp.length + f.rk.length + f.src.length + (f.q ? 1 : 0))}</span>` : ''}</summary>
      <div class="bl-groups">
        ${els.length > 1 ? `<div class="bl-group" role="group" aria-label="${h(t('bl.element'))}">${els.map((e) => chipBtn('el', e, `${elIcon(e) ? `<img src="${h(img(elIcon(e)))}" alt="">` : ''}${h(elementName(e))}`, f.el.includes(e))).join('')}</div>` : ''}
        ${sps.length > 1 ? `<div class="bl-group" role="group" aria-label="${h(t('bl.specialty'))}">${sps.map((v) => chipBtn('sp', v, h(roleName(v)), f.sp.includes(v))).join('')}</div>` : ''}
        ${rks.length > 1 ? `<div class="bl-group" role="group" aria-label="${h(t('bl.rank'))}">${rks.map((g) => chipBtn('rk', g, g === 'INCOMPLETE' ? h(t('grade.incomplete')) : medal(g, 'sm'), f.rk.includes(g))).join('')}</div>` : ''}
        ${srcs.length > 1 ? `<div class="bl-group" role="group" aria-label="${h(t('bl.origin'))}">${srcs.map((v) => chipBtn('src', v, h(t(`src.${v}`)), f.src.includes(v))).join('')}</div>` : ''}
      </div></details>
    </div>
    <div id="blGrid"></div>`;
  const grid = () => {
    $('#blGrid').innerHTML = blGridHTML();
    const n = blList().length;
    const fl = S.bl; $('#blClear').hidden = !(fl.q || fl.el.length || fl.sp.length || fl.rk.length || fl.src.length);
    $('#blCount').textContent = n === S.builds.size ? t('bl.count', n) : t('bl.countOf', n, S.builds.size);
    $('#blGrid').querySelectorAll('[data-open-agent]').forEach((b) => b.addEventListener('click', () => { S.selected = b.dataset.openAgent; S.view = 'build'; renderRoster(); render(); }));
    $('#blGrid').querySelectorAll('[data-bl-clear]').forEach((b) => b.addEventListener('click', clear));
  };
  const clear = () => { S.bl = { q: '', el: [], sp: [], rk: [], src: [] }; renderBuilds(); };
  grid();
  $('#blSearch').addEventListener('input', (e) => { S.bl.q = e.target.value; grid(); });
  $('#main').querySelector('.bl-filters')?.addEventListener('toggle', (e) => { S.blOpen = e.target.open; });
  $('#blSort').addEventListener('change', (e) => { blSetPref({ sort: e.target.value }); grid(); });
  $('#main').querySelectorAll('[data-bl-size]').forEach((b) => b.addEventListener('click', () => { blSetPref({ size: b.dataset.blSize }); renderBuilds(); }));
  $('#main').querySelectorAll('.bl-tools [data-bl-clear]').forEach((b) => b.addEventListener('click', clear));
  $('#main').querySelectorAll('[data-bl]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.bl, v = b.dataset.v; const set = new Set(S.bl[k]);
    if (set.has(v)) set.delete(v); else set.add(v);
    S.bl[k] = [...set]; renderBuilds();
    $(`[data-bl="${k}"][data-v="${CSS.escape(v)}"]`)?.focus();
  }));
  bindUpd($('#blUpd'));
}
/** Previous / next build, in the Builds tab's order (its filters if the agent is in them). */
function blNeighbours(id) {
  let list = blList(); if (!list.some((x) => x.id === id)) list = blList({ filtered: false });
  const i = list.findIndex((x) => x.id === id);
  return { i, n: list.length, prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
}
function goBuild(step) {
  if (S.view !== 'build' || !S.selected) return;
  const nb = blNeighbours(S.selected); const x = step < 0 ? nb.prev : nb.next;
  if (x) { S.selected = x.id; renderRoster(); render(); window.scrollTo(0, 0); $('#main').scrollTop = 0; $(step < 0 ? '#bPrev' : '#bNext')?.focus(); }
}

// ------------------------------------------------------------ Inicio (PC home)
function homeHero(view) {
  const ch = view?.channels.find((c) => c.key === 'CHARACTER_UP');
  const live = ch ? ch.pools.filter((p) => p.state === 'live' && p.featured.length) : [];
  const feat = live.flatMap((p) => p.featured.filter((f) => f.kind === 'agent').map((f) => ({ ...f, endsIn: p.endsIn }))).slice(0, 2);
  if (!feat.length) return homeHeroBuild();
  const arts = feat.map((f) => ({ ...bigArt(f), name: sgItem(f).name }));
  const ends = Math.min(...feat.map((f) => f.endsIn ?? Infinity));
  const w = view.channels.find((c) => c.key === 'WEAPON_UP');
  const wLive = w ? w.pools.filter((p) => p.state === 'live' && p.featured.length) : [];
  return `<section class="home-hero n${arts.length}" style="${arts[0].color ? `--el:${h(arts[0].color)}` : ''}">
    <div class="hh-arts">${arts.map((a, i) => (a.src ? `<img class="hh-art a${i} ${a.full ? 'full' : ''}" src="${h(a.src)}" alt="">` : '')).join('')}</div>
    <div class="hh-txt">
      <p class="hh-kicker"><b>${h(sgCh('CHARACTER_UP'))}</b>${Number.isFinite(ends) ? `<span>${h(t('sg.endsIn', relIn(Date.now() + ends)))}</span>` : ''}</p>
      <h2>${arts.map((a) => `<span>${h(a.name)}</span>`).join('')}</h2>
      <div class="hh-pity"><div class="sg-pity"><b>${h(ch.pity)}</b><small>/${h(ch.hard)}</small></div>${sgNext(ch)}</div>
      ${meterHTML(ch.pity, ch.hard, `pity ${pityTone(ch.pity, ch.hard)}`)}
      ${wLive.length ? `<p class="hh-w hint">${h(sgCh('WEAPON_UP'))}: ${h(wLive.flatMap((p) => p.featured.map((f) => sgItem(f).name)).join(', '))} · ${h(t('home.pity', w.pity, w.hard))}</p>` : ''}
      <div class="row-btns"><button class="btn primary" data-nav-to="signals">${h(t('home.toSignals'))}</button></div>
    </div>
  </section>`;
}
function homeHeroBuild() {
  const best = homeTopBuilds(1)[0];
  if (!best) {
    return `<section class="home-hero welcome"><div class="hh-txt">
      <p class="hh-kicker"><b>ZZZ - Proxy Desk</b></p><h2><span>${h(t('home.welcome'))}</span></h2>
      <p class="hh-lead">${h(t('home.welcomeBody'))}</p>
      <div class="row-btns"><button class="btn primary" data-go="hoyo">${h(t('empty.hoyo'))}</button><button class="btn" data-go="uid">${h(t('empty.uid'))}</button><button class="btn" data-go="capture">${h(t('empty.capture'))}</button></div>
    </div></section>`;
  }
  const r = best.result, a = S.agentsById.get(r.agent.id) || r.agent;
  return `<section class="home-hero n1" style="${ELEMENT_COLOR[a.element] ? `--el:${h(ELEMENT_COLOR[a.element])}` : ''}">
    <div class="hh-arts">${r.agent.icon ? `<img class="hh-art a0 full" src="${h(img(r.agent.icon))}" alt="">` : ''}</div>
    <div class="hh-txt">
      <p class="hh-kicker"><b>${h(t('home.bestBuild'))}</b></p>
      <h2><span>${h(r.agent.name)}</span></h2>
      <div class="hh-score"><b>${h(r.composite.score)}</b>${medal(r.composite.rating.grade, 'lg')}</div>
      <div class="row-btns"><button class="btn primary" data-open-agent="${h(r.agent.id)}">${h(t('home.openBuild'))}</button></div>
    </div>
  </section>`;
}
function homeTopBuilds(n) {
  return [...S.builds.values()].filter((b) => b.result?.composite && b.result.composite.rating?.grade !== 'INCOMPLETE')
    .sort((a, b) => b.result.composite.score - a.result.composite.score).slice(0, n);
}
function homeBattery() {
  const P = S.notes || {}; const n = P.notes;
  if (!P.connected) return `<section class="gcard home-card"><h4>${h(t('dl.battery'))}</h4><p class="hint">${h(t('home.connectHoyo'))}</p><div><button class="btn small" data-go="hoyo">${h(t('empty.hoyo'))}</button></div></section>`;
  if (!n?.battery) return `<section class="gcard home-card"><h4>${h(t('dl.battery'))}</h4><p class="hint">${h(P.lastError?.msg || t('dl.refreshing'))}</p></section>`;
  const b = n.battery, cur = batteryNow(n), full = cur >= b.max, fullAt = n.fetchedAt + b.restore * 1000;
  return `<section class="gcard home-card dl-batt ${full ? 'full' : ''}" data-nav-to="dailies" role="link" tabindex="0">
    <h4>${h(t('dl.battery'))}</h4>
    <div class="batt-num">${h(cur)}<small>/${h(b.max)}</small></div>
    ${meterHTML(cur, b.max, full ? 'full' : 'batt')}
    <p class="${full ? 'warn-txt' : 'hint'}">${h(full ? t('dl.full') : t('dl.fullAt', clock(fullAt), relIn(fullAt)))}</p></section>`;
}
function homeToday() {
  const P = S.notes || {}; const n = P.notes; const c = S.checkin || {};
  if (!P.connected || !n) return '';
  const rows = [];
  const st = (ok, txt) => `<span class="state ${ok ? 'ok' : 'todo'}">${h(txt)}</span>`;
  if (c.today) rows.push([t('ci.title'), st(c.day === c.today && c.signed, c.day === c.today && c.signed ? t('ci.claimed') : t('ci.pending'))]);
  if (n.engagement) rows.push([t('dl.engagement'), `<b>${h(n.engagement.current)}/${h(n.engagement.max)}</b>`, n.engagement.current >= n.engagement.max]);
  if (n.scratch != null) rows.push([t('dl.scratch'), st(n.scratch, n.scratch ? t('dl.done') : t('dl.pending'))]);
  if (n.video) rows.push([t('dl.video'), st(n.video !== 'open', t(`dl.video.${['done', 'closed', 'open'].includes(n.video) ? n.video : 'unknown'}`))]);
  const rd = n.weekly?.ridu; if (rd) rows.push([t('dl.ridu'), `<b>${h(rd.current)}/${h(rd.max)}</b>`, rd.current >= rd.max]);
  if (!rows.length) return '';
  return `<section class="gcard home-card home-today" data-nav-to="dailies" role="link" tabindex="0"><h4>${h(t('home.today'))}</h4>
    <ul class="dl-rows">${rows.map(([k, v, done]) => `<li class="${done ? 'done' : ''}"><span>${h(k)}</span>${v}</li>`).join('')}</ul></section>`;
}
function homeLastS(view) {
  if (!view) return '';
  const all = view.channels.flatMap((c) => c.records.map((r) => ({ ...r, mark: c.limited ? c.marks[r.sort] : null, hard: c.hard }))).filter((r) => r.time);
  const r = all.sort((a, b) => b.time - a.time)[0];
  if (!r) return '';
  const it = sgItem(r);
  const m = r.mark;
  return `<section class="gcard home-card home-last" data-nav-to="signals" role="link" tabindex="0"><h4>${h(t('home.lastS'))}</h4>
    <div class="hl-row">${sgThumb(r, 'hl-face')}<div><b class="hl-name">${h(it.name)}</b><span class="hint">${h(sgCh(r.ch))} · ${h(ago(new Date(r.time).toISOString()))}</span>
      <div class="hl-meta"><span class="hl-pity ${h(pityTone(r.pity, r.hard))}"><b>${h(r.pity ?? '?')}</b> ${h(t('home.pulls'))}</span>${m ? `<span class="sg-tag ${h(m)}">${h(m === 'won' ? `✓ ${t('nsx.won')}` : m === 'lost' ? `✕ ${t('nsx.lost')}` : `★ ${t('nsx.sure')}`)}</span>` : ''}</div></div></div></section>`;
}
function renderHome() {
  const view = S.signals?.view || null;
  const top = homeTopBuilds(4);
  const builds = top.length ? `<h3 class="section-title">${h(t('home.builds'))}</h3><div class="home-builds">${top.map((b) => {
    const r = b.result; const a = S.agentsById.get(r.agent.id) || r.agent;
    return `<button type="button" class="hb-card" data-open-agent="${h(r.agent.id)}" style="${ELEMENT_COLOR[a.element] ? `--el:${h(ELEMENT_COLOR[a.element])}` : ''}">
      ${r.agent.icon ? `<img class="hb-art" src="${h(img(r.agent.icon))}" alt="">` : ''}
      <span class="hb-name">${h(r.agent.name)}</span><span class="hb-score"><b>${h(r.composite.score)}</b>${medal(r.composite.rating.grade, 'md')}</span></button>`;
  }).join('')}</div>` : '';
  const soon = view ? sgUpcoming(view) : '';
  $('#main').innerHTML = `<div class="home">
    <div id="homeUpd">${updCard()}</div>
    ${homeHero(view)}
    <div class="home-row">${homeBattery()}${homeToday()}${homeLastS(view)}</div>
    ${builds}
    ${soon ? `<div class="home-soon">${soon}</div>` : ''}
  </div>`;
  const main = $('#main');
  main.querySelectorAll('[data-nav-to]').forEach((x) => {
    const go = () => { S.view = x.dataset.navTo; renderRoster(); render(); };
    x.addEventListener('click', (e) => { if (e.target.closest('button') && e.target.closest('button') !== x) return; go(); });
    if (x.getAttribute('role') === 'link') x.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  });
  main.querySelectorAll('[data-open-agent]').forEach((b) => b.addEventListener('click', () => { S.selected = b.dataset.openAgent; S.view = 'build'; renderRoster(); render(); }));
  bindUpd($('#homeUpd'));
}

// ------------------------------------------------------------ new version notice
// Both apps ask GitHub's public Releases for a newer version (main process on the PC, apk-bridge on the phone):
// on start and every 6 h. The notice only links to the release page; the app never downloads anything.
// PC: card at the top of Inicio (plus one Windows notification per version). Phone: card at the top of Builds.
const updShown = () => { const u = S.update; return !!(u && u.enabled && u.newer && !u.skipped && u.latest); };
function updCard() {
  if (!updShown()) return '';
  const u = S.update, L = u.latest;
  const notes = (L.notes || []).slice(0, 6);
  return `<section class="gcard upd-card" id="updCard" role="status">
    <div class="upd-head"><span class="upd-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 19V6M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      <div><h4>${h(t('upd.title', L.version))}</h4><p class="hint">${h(t('upd.have', u.current || '—'))}${L.publishedAt ? ` · ${h(t('upd.published', ago(L.publishedAt)))}` : ''}</p></div></div>
    ${notes.length ? `<div class="upd-notes"><b>${h(t('upd.whatsNew'))}</b><ul>${notes.map((n) => `<li>${h(n)}</li>`).join('')}</ul></div>` : ''}
    <div class="upd-actions"><button type="button" class="btn primary" data-upd-open>${h(t('upd.open'))}</button><button type="button" class="btn ghost" data-upd-skip>${h(t('upd.skip'))}</button></div>
    <p class="hint upd-how">${h(t(window.__apk ? 'upd.howApk' : 'upd.howPc'))}</p>
  </section>`;
}
function updStatusLine(u = S.update) {
  if (!u) return t('upd.stNever');
  if (u.newer && u.latest) return u.skipped ? t('upd.stSkipped', u.current || '—', u.latest.version) : t('upd.stNew', u.current || '—', u.latest.version);
  if (u.error) return t('upd.stError');
  if (!u.checkedAt) return t('upd.stNever');
  return t('upd.stLatest', u.current || '—', ago(new Date(u.checkedAt).toISOString()));
}
function updSettingsCard() {
  const u = S.update || {};
  const on = (S.store.settings?.updates?.check ?? u.enabled) !== false;
  return `<section class="gcard" id="updSec"><h4>${h(t('upd.card'))}</h4>
    <label class="check"><input type="checkbox" id="updToggle" ${on ? 'checked' : ''}> ${h(t('upd.toggle'))}</label>
    <p id="updLine" role="status">${h(updStatusLine(u))}</p>
    <div class="row-btns" style="justify-content:flex-start"><button type="button" class="btn" id="updNow">${h(t('upd.checkNow'))}</button>${u.newer && u.latest ? `<button type="button" class="btn ${u.skipped ? '' : 'primary'}" data-upd-open>${h(t('upd.open'))}</button>` : ''}${u.skipped ? `<button type="button" class="btn ghost" id="updUnskip">${h(t('upd.unskip'))}</button>` : ''}</div>
    <p class="hint">${h(t('upd.hint'))}</p></section>`;
}
function bindUpd(root) {
  if (!root) return;
  root.querySelectorAll('[data-upd-open]').forEach((b) => b.addEventListener('click', () => { const url = S.update?.latest?.url; if (url) window.zzz.openExternal(url); }));
  root.querySelectorAll('[data-upd-skip]').forEach((b) => b.addEventListener('click', async () => {
    const v = S.update?.latest?.version; if (!v) return;
    S.update = await window.zzz.updateSkip(v);
    S.store.settings = { ...S.store.settings, updates: { ...S.store.settings?.updates, skip: v } };
    toast(t('upd.skipped', v)); onUpdate();
  }));
  root.querySelector('#updUnskip')?.addEventListener('click', async () => {
    S.update = await window.zzz.updateSkip('');
    S.store.settings = { ...S.store.settings, updates: { ...S.store.settings?.updates, skip: '' } };
    onUpdate();
  });
  root.querySelector('#updToggle')?.addEventListener('change', async (e) => {
    S.store.settings = { ...S.store.settings, updates: { ...S.store.settings?.updates, check: e.target.checked } };
    await window.zzz.setSettings({ settings: { updates: { check: e.target.checked } } });
  });
  root.querySelector('#updNow')?.addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true; b.textContent = t('upd.checking');
    try { S.update = await window.zzz.updateCheck(); } finally { onUpdate(); }
  });
}
/** New status from the app (start, every 6 h, "Buscar ahora", skip): refresh what shows it. */
function onUpdate() {
  document.querySelectorAll('.tools [data-nav="home"], .tools [data-nav="builds"]').forEach((b) => b.classList.toggle('has-upd', updShown() && b.dataset.nav === (window.__web ? 'builds' : 'home')));
  if (S.view === 'settings') {
    const sec = $('#updSec');
    if (sec) { sec.outerHTML = updSettingsCard(); bindUpd($('#updSec')); }
    return;
  }
  const want = updShown();
  const card = $('#updCard');
  if ((S.view === 'home' && !window.__web) || (['builds', 'empty'].includes(S.view) && window.__web)) {
    if (card && !want) card.remove();
    else if (!card && want) { const host = $(window.__web ? '#blUpd' : '#homeUpd'); if (host) { host.innerHTML = updCard(); bindUpd(host); } }
    else if (card && want) { card.outerHTML = updCard(); bindUpd($('#updCard')?.parentElement); }
  }
}

// ------------------------------------------------------------ share image (build card)
// What the card shows is chosen in the dialog and remembered (settings.share). An agent can use its own picture
// from the PC instead of the app's art; it is moved by dragging and zoomed, and kept per agent (shareArt).
const SHARE_DEF = { nick: true, uid: 'hidden', profile: true, weapon: true, stats: true, discs: true, date: true };
const CARD_W = 960, CARD_H = 540;
async function openShare(agentId) {
  const b = S.builds.get(agentId); const r = b?.result;
  if (!r) return;
  const sh = { agentId, url: null, art: S.store.shareArt?.[agentId] || null, ims: null };
  S.share = sh;
  sh.url = await window.zzz.shareArtGet?.(agentId).catch(() => null) || null;
  if (!sh.url) sh.art = null;
  $('#shareModal').hidden = false;
  drawShareOpts(); await drawShareCard();
  $('#shareSave').focus();
}
const sharePrefs = () => ({ ...SHARE_DEF, ...(S.store.settings?.share || {}) });
function setSharePref(patch) { S.store.settings = { ...S.store.settings, share: { ...sharePrefs(), ...patch } }; window.zzz.setSettings({ settings: { share: patch } }); }
let artSaveT = null;
function saveShareArt() {
  const sh = S.share; if (!sh) return;
  S.store.shareArt = { ...(S.store.shareArt || {}), [sh.agentId]: sh.art };
  clearTimeout(artSaveT); artSaveT = setTimeout(() => window.zzz.setSettings({ shareArt: { [sh.agentId]: sh.art } }), 300);
}
function drawShareOpts() {
  const p = sharePrefs(); const sh = S.share; const own = !!(sh.url && sh.art?.use);
  const tog = (k) => `<button type="button" class="chip bl-chip ${p[k] ? 'on' : ''}" aria-pressed="${!!p[k]}" data-so="${k}">${h(t(`so.${k}`))}</button>`;
  $('#shareOpts').innerHTML = `<div class="so-row" role="group" aria-label="${h(t('so.show'))}"><span class="so-lab">${h(t('so.show'))}</span>
      ${['nick', 'profile', 'weapon', 'stats', 'discs', 'date'].map(tog).join('')}
      <span class="so-lab so-sub">UID</span><div class="seg" role="group" aria-label="UID">${['hidden', 'partial', 'full'].map((k) => `<button type="button" class="btn small ${p.uid === k ? 'primary' : ''}" aria-pressed="${p.uid === k}" data-so-uid="${k}">${h(t(`so.uid.${k}`))}</button>`).join('')}</div></div>
    <div class="so-row" role="group" aria-label="${h(t('so.picture'))}"><span class="so-lab">${h(t('so.picture'))}</span>
      <div class="seg" role="group" aria-label="${h(t('so.picture'))}"><button type="button" class="btn small ${own ? '' : 'primary'}" aria-pressed="${!own}" data-so-art="app">${h(t('so.appArt'))}</button><button type="button" class="btn small ${own ? 'primary' : ''}" aria-pressed="${own}" data-so-art="own">${h(t('so.ownArt'))}</button></div>
      <button type="button" class="btn small" id="soPick">${h(sh.url ? t('so.change') : t('so.upload'))}</button>
      ${own ? `<label class="so-zoom"><span>${h(t('so.zoom'))}</span><input type="range" id="soZoom" min="1" max="4" step="0.05" value="${h(sh.art.z)}"></label>
        <button type="button" class="btn small ghost" id="soReset">${h(t('so.reset'))}</button><span class="hint">${h(t('so.drag'))}</span>` : ''}
      ${sh.url ? `<button type="button" class="btn small ghost" id="soRemove">${h(t('so.remove'))}</button>` : ''}</div>`;
  const box = $('#shareOpts');
  box.querySelectorAll('[data-so]').forEach((x) => x.addEventListener('click', () => { const k = x.dataset.so; setSharePref({ [k]: !sharePrefs()[k] }); drawShareOpts(); drawShareCard(); box.querySelector(`[data-so="${k}"]`)?.focus(); }));
  box.querySelectorAll('[data-so-uid]').forEach((x) => x.addEventListener('click', () => { setSharePref({ uid: x.dataset.soUid }); drawShareOpts(); drawShareCard(); }));
  box.querySelectorAll('[data-so-art]').forEach((x) => x.addEventListener('click', async () => {
    if (x.dataset.soArt === 'own' && !sh.url) return pickShareArt();
    sh.art = { x: 0.5, y: 0.3, z: 1, ...(sh.art || {}), use: x.dataset.soArt === 'own' }; saveShareArt(); drawShareOpts(); drawShareCard();
  }));
  $('#soPick').addEventListener('click', pickShareArt);
  $('#soZoom')?.addEventListener('input', (e) => { sh.art.z = Number(e.target.value); placeShareArt(); saveShareArt(); });
  $('#soReset')?.addEventListener('click', () => { sh.art = { ...sh.art, x: 0.5, y: 0.3, z: 1 }; saveShareArt(); drawShareOpts(); placeShareArt(); });
  $('#soRemove')?.addEventListener('click', async () => { await window.zzz.shareArtClear(sh.agentId); sh.url = null; sh.art = null; S.store.shareArt = { ...(S.store.shareArt || {}), [sh.agentId]: null }; window.zzz.setSettings({ shareArt: { [sh.agentId]: null } }); drawShareOpts(); drawShareCard(); });
}
async function pickShareArt() {
  const sh = S.share;
  try {
    const url = await window.zzz.shareArtPick(sh.agentId);
    if (!url) return;
    sh.url = url; sh.art = { use: true, x: 0.5, y: 0.3, z: 1 }; saveShareArt(); drawShareOpts(); await drawShareCard();
  } catch (e) { toast(cleanErr(e), 'warn'); }
}
/** Puts the own picture so it always covers the card: zoom 1 = just covers it, x/y = where the extra goes. */
function placeShareArt() {
  const sh = S.share; const im = $('#shareCard .sc-custom img'); if (!im || !im.naturalWidth || !sh.art) return;
  const base = Math.max(CARD_W / im.naturalWidth, CARD_H / im.naturalHeight);
  const w = im.naturalWidth * base * sh.art.z, hgt = im.naturalHeight * base * sh.art.z;
  im.style.width = `${w}px`; im.style.height = `${hgt}px`;
  im.style.left = `${-(w - CARD_W) * sh.art.x}px`; im.style.top = `${-(hgt - CARD_H) * sh.art.y}px`;
  sh.ims = { w, h: hgt };
}
async function drawShareCard() {
  const sh = S.share; const b = S.builds.get(sh.agentId); const r = b.result;
  const p = sharePrefs(); const own = !!(sh.url && sh.art?.use);
  const st = statValues(b, statsView()) || r.screenStats || r.stats;
  const up = Object.fromEntries(r.upgrades.map((u) => [u.slot, u]));
  const statline = [[STAT.ATK, st.atk], [STAT.HP, st.hp], [STAT.DEF, st.def], [t('share.crit'), `${Math.round(st.critRate * 10) / 10}% / ${Math.round(st.critDmg * 10) / 10}%`], [t('share.ap'), st.anomalyProficiency], [STAT.PEN_Ratio, `${Math.round(st.penRatio * 10) / 10}%`]]
    .map(([k, v]) => `<span>${k}<b>${h(typeof v === 'number' ? Math.round(v) : v)}</b></span>`).join('');
  const a = S.agentsById.get(String(r.agent.id)) || r.agent;
  const nick = S.store.player?.name || S.store.hoyolab?.nickname || '';
  const uid = S.store.hoyolab?.uid || S.store.uid || '';
  const uidText = p.uid === 'full' ? uid : p.uid === 'partial' ? maskUid(uid) : '';
  const card = $('#shareCard');
  card.className = `share-card v2${own ? ' custom' : ''}${p.discs ? '' : ' no-discs'}`;
  card.style.setProperty('--el', ELEMENT_COLOR[a.element] || '#ffb800');
  const kick = [p.nick && nick ? `<b>${h(nick)}</b>` : '', uidText ? `<span>UID ${h(uidText)}</span>` : '', p.profile && r.buildType ? `<span>${h(t('build.profile'))} ${h(r.buildType)}</span>` : ''].filter(Boolean).join('');
  card.innerHTML = `${own ? `<div class="sc-custom"><img src="${h(sh.url)}" alt="" draggable="false"></div>` : `<div class="sc-glow"></div><div class="sc-band"></div>
    ${r.agent.icon ? `<img class="sc-art" src="${h(img(r.agent.icon))}" alt="">` : ''}`}
    <div class="sc-id">
      ${kick ? `<p class="sc-kick">${kick}</p>` : ''}
      <h3>${h(r.agent.name)}</h3>
      <p class="sc-sub">${a.elementIcon ? `<img src="${h(img(a.elementIcon))}" alt="">` : ''}${a.element ? `<span>${h(elementName(a.element))}${a.specialty ? `, ${h(roleName(a.specialty))}` : ''}</span>` : ''}</p>
      ${p.weapon ? `<p class="sc-sub"><span>${h(r.wEngine?.name || t('share.noW'))}${r.wEngine ? ` <b>R${h(r.wEngineRefinement)}</b>` : ''}</span><span>Mindscape <b>M${h(r.mindscapeLevel)}</b></span></p>` : ''}
    </div>
    <div class="sc-right">
      <div class="sc-score">${hero(r, { share: true })}</div>
      ${p.stats ? `<div class="statline">${statline}</div>` : ''}
      ${p.discs ? `<div class="mini">${SLOTS.map((s2) => discCard(s2, r.discs?.[s2], r.discScores?.[s2], up[s2], { compact: true })).join('')}</div>` : ''}
    </div>
    <div class="foot"><span>ZZZ - Proxy Desk</span><span>${p.date ? h(new Date().toLocaleDateString(loc())) : ''}</span></div>`;
  S.shareName = `${r.agent.name}-${r.composite.score}`;
  const im = card.querySelector('.sc-custom img');
  if (im) {
    if (!im.complete) await new Promise((res) => { im.onload = res; im.onerror = res; });
    placeShareArt();
    let drag = null;
    card.onpointerdown = (e) => { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY }; card.setPointerCapture(e.pointerId); card.classList.add('dragging'); };
    card.onpointermove = (e) => {
      if (!drag || !sh.ims) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
      const ox = sh.ims.w - CARD_W, oy = sh.ims.h - CARD_H;
      if (ox > 0) sh.art.x = Math.min(1, Math.max(0, sh.art.x - dx / ox));
      if (oy > 0) sh.art.y = Math.min(1, Math.max(0, sh.art.y - dy / oy));
      placeShareArt();
    };
    card.onpointerup = card.onpointercancel = () => { if (drag) { drag = null; card.classList.remove('dragging'); saveShareArt(); } };
    card.onwheel = (e) => { e.preventDefault(); sh.art.z = Math.min(4, Math.max(1, Math.round((sh.art.z - Math.sign(e.deltaY) * 0.1) * 100) / 100)); placeShareArt(); saveShareArt(); const zr = $('#soZoom'); if (zr) zr.value = sh.art.z; };
  } else { card.onpointerdown = card.onpointermove = card.onpointerup = card.onpointercancel = card.onwheel = null; }
  await imgsReady(card);
  await document.fonts.ready;
}
async function shareShot() {
  await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  const rect = $('#shareCard').getBoundingClientRect();
  return window.zzz.shareCapture({ x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) });
}

// ------------------------------------------------------------ capture mode
function capInput() {
  const discs = {};
  for (const s of SLOTS) if (S.cap.discs[s]?.disc) discs[s] = S.cap.discs[s].disc;
  return { agentId: S.cap.agentId, wEngineId: S.cap.wEngineId || null, wEngineRefinement: Number(S.cap.ref) || 1, mindscapeLevel: Number(S.cap.ms) || 0, level: 60, discs };
}
let draftTimer = null;
function persistDraft() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    const d = { agentId: S.cap.agentId, wEngineId: S.cap.wEngineId, ref: S.cap.ref, ms: S.cap.ms, discs: Object.fromEntries(Object.entries(S.cap.discs).map(([k, v]) => [k, { disc: v.disc, warnings: v.warnings }])) };
    window.zzz.setSettings({ capturesDraft: d });
  }, 400);
}
async function recomputeCapture() {
  persistDraft();
  if (!S.cap.agentId || !Object.keys(capInput().discs).length) { S.cap.result = null; renderCapScore(); return; }
  try { S.cap.result = await window.zzz.evaluate(capInput()); } catch (e) { S.cap.result = { error: e.message }; }
  renderCapScore();
}

function agentOptions(sel) {
  return `<option value="">${h(t('cap.pickAgent'))}</option>` + S.agents.map((a) => `<option value="${h(a.id)}" ${a.id === sel ? 'selected' : ''}>${h(a.name)}</option>`).join('');
}
function wOptions(agentId, sel) {
  const a = S.agentsById.get(agentId);
  const mine = S.wEngines.filter((w) => a && w.specialty === a.specialty);
  const rest = S.wEngines.filter((w) => !a || w.specialty !== a.specialty);
  const o = (w) => `<option value="${h(w.id)}" ${w.id === sel ? 'selected' : ''}>${h(w.name)} (${h(w.rarity)})</option>`;
  return `<option value="">${h(t('cap.noW'))}</option>` + (mine.length ? `<optgroup label="${h(t('cap.ownSpec'))}">${mine.map(o).join('')}</optgroup>` : '') + `<optgroup label="${h(t('cap.others'))}">${rest.map(o).join('')}</optgroup>`;
}

const SUB_TYPES = ['HP', 'HP%', 'ATK', 'ATK%', 'DEF', 'DEF%', 'CRIT_Rate', 'CRIT_DMG', 'Anomaly_Proficiency', 'PEN'];
function warnList(ws) {
  return ws?.length ? `<div class="warn">${ws.map((w) => `<span>${h(String(w).replace(/\b(CRIT_Rate|CRIT_DMG|Anomaly_Proficiency|Anomaly_Mastery|PEN_Ratio|Element_DMG|Energy_Regen)\b/g, (m) => STAT[m] || m))}</span>`).join('')}</div>` : '';
}
/** Set, main and 4 substat rows for a disc; edits are applied with applyDiscEdit(). */
function discFields(d, slot) {
  const mains = S.C.MAIN_STAT_BY_SLOT[slot];
  const subs = [...d.subStats];
  while (subs.length < 4) subs.push({ type: '', rolls: 1, value: 0 });
  const icon = S.setIcons[d.set];
  return `<button type="button" class="set-pick" data-setpick aria-haspopup="listbox" aria-expanded="false" aria-label="${h(t('cap.setAria', setText(d.set)))}">${icon ? `<img src="${h(img(icon))}" alt="">` : '<span class="ph"></span>'}${setLabelHTML(d.set)}<span class="chev">▼</span></button>
    <select data-f="main" aria-label="${h(t('cap.mainAria'))}">${mains.map((m) => `<option value="${h(m)}" ${m === d.mainStat.type ? 'selected' : ''}>${h(t('cap.main', STAT_SHORT[m] || m))}</option>`).join('')}</select>
    ${subs.slice(0, 4).map((x, i) => `<div class="sub-row">
      <select data-f="sub" data-i="${i}" aria-label="${h(t('cap.subAria', i + 1))}"><option value="">—</option>${SUB_TYPES.map((st) => { const taken = st !== x.type && (st === d.mainStat.type || subs.some((o, j) => j !== i && o.type === st)); return `<option value="${st}" ${st === x.type ? 'selected' : ''} ${taken ? 'disabled' : ''}>${h(STAT_SHORT[st])}</option>`; }).join('')}</select>
      <select data-f="rolls" data-i="${i}" aria-label="${h(t('cap.rollsAria', i + 1))}" title="${h(t('cap.rollsTitle'))}">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${n === (x.rolls || 1) ? 'selected' : ''}>+${n - 1}</option>`).join('')}</select>
      <span class="val">${x.type ? h(fmt(x.type, x.value)) : ''}</span></div>`).join('')}`;
}
function applyDiscEdit(d, slot, target) {
  const f = target.dataset.f; const i = Number(target.dataset.i);
  if (f === 'set') d.set = target.value;
  if (f === 'main') d.mainStat = { type: target.value, value: mainValue(slot, target.value) };
  if (f === 'sub' || f === 'rolls') {
    const row = target.closest('.sub-row');
    const type = row.querySelector('[data-f=sub]').value;
    const rolls = Math.max(1, Math.min(6, Number(row.querySelector('[data-f=rolls]').value) || 1));
    const subs = [...d.subStats];
    while (subs.length < 4) subs.push(null);
    subs[i] = type ? { type, rolls, value: Math.round(S.C.SUBSTAT_ROLL_VALUES[type] * rolls * 10) / 10 } : null;
    d.subStats = subs.filter(Boolean);
  }
  d.uid = `edit-${slot}-${Date.now()}`;
}

/** Image grid to choose a disc set. onPick(name) receives the engine (English) set name. */
function openSetPicker(anchor, current, onPick) {
  closeSetPicker();
  const pop = document.createElement('div');
  pop.className = 'set-pop'; pop.id = 'setPop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', t('cap.pickSet'));
  pop.innerHTML = `<input id="setSearch" placeholder="${h(t('cap.searchSet'))}" autocomplete="off"><div class="set-grid" role="listbox"></div>`;
  document.body.appendChild(pop);
  anchor.setAttribute('aria-expanded', 'true');
  const grid = pop.querySelector('.set-grid');
  const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const draw = (q) => {
    const list = S.sets.filter((n) => !q || norm(n).includes(norm(q)) || norm(S.setEs?.[n]).includes(norm(q)));
    list.sort((a, b) => setText(a).localeCompare(setText(b), loc()));
    grid.innerHTML = list.map((n) => `<button type="button" class="set-opt" role="option" aria-selected="${n === current}" data-name="${h(n)}"><img src="${h(img(S.setIcons[n]))}" alt="">${setLabelHTML(n)}</button>`).join('') || `<p class="hint">${h(t('cap.noSetMatch'))}</p>`;
  };
  draw('');
  const r = anchor.getBoundingClientRect();
  const w = pop.offsetWidth, hgt = pop.offsetHeight;
  pop.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.left))}px`;
  pop.style.top = `${r.bottom + hgt + 8 > window.innerHeight ? Math.max(8, r.top - hgt - 6) : r.bottom + 6}px`;
  const search = pop.querySelector('#setSearch');
  search.focus();
  search.addEventListener('input', () => draw(search.value));
  search.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const first = grid.querySelector('.set-opt'); if (first) { onPick(first.dataset.name); closeSetPicker(); } } });
  grid.addEventListener('click', (e) => { const o = e.target.closest('.set-opt'); if (!o) return; onPick(o.dataset.name); closeSetPicker(); });
  S.setPickerAnchor = anchor;
  setTimeout(() => document.addEventListener('pointerdown', outsidePicker), 0);
}
function outsidePicker(e) { if (!e.target.closest('#setPop') && !e.target.closest('[data-setpick]')) closeSetPicker(); }
function closeSetPicker() {
  document.getElementById('setPop')?.remove();
  document.removeEventListener('pointerdown', outsidePicker);
  S.setPickerAnchor?.setAttribute('aria-expanded', 'false');
  S.setPickerAnchor = null;
}

function slotCard(slot) {
  const e = S.cap.discs[slot];
  if (!e?.disc) {
    return `<div class="slot waiting" data-slot="${slot}"><div class="n">${slotN(slot)}</div><div>${h(t('cap.waiting', slotN(slot)))}</div><button class="btn small ghost" data-manual="${slot}">${h(t('cap.manual'))}</button></div>`;
  }
  return `<div class="slot ${S.cap.fresh === slot ? 'fresh' : ''}" data-slot="${slot}">
    <div class="slot-head"><span class="n">${h(t('disc.n', slotN(slot)))}</span><button class="btn small ghost" data-clear="${slot}" aria-label="${h(t('cap.clearAria', slotN(slot)))}">${h(t('cap.clear'))}</button></div>
    ${e.thumb ? `<img class="thumb" src="${h(e.thumb)}" alt="${h(t('cap.shotAlt', slotN(slot)))}">` : ''}
    ${discFields(e.disc, slot)}
    ${warnList(e.warnings)}
  </div>`;
}

function renderCapScore() {
  const el = $('#capScore');
  if (!el) return;
  const r = S.cap.result;
  const n = Object.keys(capInput().discs).length;
  if (!S.cap.agentId) { el.innerHTML = `<span class="grow">${h(t('cap.needAgent'))}</span>`; return; }
  if (!r || r.error) { el.innerHTML = `<span class="grow">${h(r?.error || t('cap.nOf6', n))}</span>`; return; }
  const c = r.composite;
  const inc = c.rating.grade === 'INCOMPLETE';
  el.innerHTML = `<span class="num">${inc ? `${n}/6` : h(c.score)}</span>${inc ? '' : chip(c.rating, false)}
    <span class="grow">${h(inc ? (n < 6 ? t('cap.missing') : t('cap.invalid')) : t('cap.review', r.buildType))}</span>
    <button class="btn primary" id="capSave" ${n ? '' : 'disabled'}>${h(t('cap.save'))}</button>`;
  $('#capSave')?.addEventListener('click', saveCapture);
}

function renderCapture() {
  const st = S.cap.status || {};
  $('#main').innerHTML = `
  <section class="cap-head">
    <div>
      <h2>${h(t('cap.title'))}</h2>
      <p class="cap-steps">${h(window.__apk ? t('apk.capSteps') : window.__web ? t('web.capSteps') : t('cap.steps', S.store.hotkeyActive || ''))}</p>
      ${window.__apk ? `<p class="cap-steps">${h(t('apk.hoyoTip'))}</p>` : ''}
    </div>
    <button class="btn ghost" id="capReset">${h(t('cap.reset'))}</button>
  </section>
  ${window.__web ? `<div class="listen web-upload"><button class="btn primary" id="capOpen">${h(t(window.__apk ? 'apk.pick' : 'web.upload'))}</button><span class="hint">${h(t(window.__apk ? 'apk.pickHint' : 'web.uploadHint'))}</span></div>` : `<div class="listen">
    <span class="dot ${st.active ? 'on' : ''}"></span>
    <strong>${h(st.active ? t('cap.listening') : t('cap.paused'))}</strong>
    <label class="check"><input type="checkbox" id="capClip" ${S.store.capture?.clipboard ? 'checked' : ''}> ${h(t('cap.clipboard'))}</label>
    <label class="check"><input type="checkbox" id="capFolder" ${S.store.capture?.folder ? 'checked' : ''}> ${h(t('cap.folder'))}</label>
    <span class="path" title="${h(S.store.capture?.folderPath)}">${h(S.store.capture?.folderPath)}</span>
    <button class="btn small" id="capPick">${h(t('cap.changeFolder'))}</button>
    <span style="flex:1"></span>
    <button class="btn small" id="capOpen">${h(t('cap.openImages'))}</button>
    <button class="btn small ${st.active ? '' : 'primary'}" id="capToggle">${h(st.active ? t('cap.pause') : t('cap.listen'))}</button>
  </div>
  ${hotkeyBar()}`}
  <p class="hint" id="capLog" style="margin-top:8px">${h(S.cap.busy ? t('cap.readingShot') : S.cap.log[0] || t('cap.dragHint'))}</p>
  <div class="cap-config">
    <label>${h(t('cap.agent'))}<select id="capAgent">${agentOptions(S.cap.agentId)}</select></label>
    <label>W-Engine<select id="capW">${wOptions(S.cap.agentId, S.cap.wEngineId)}</select></label>
    <label>${h(t('cap.refine'))}<select id="capRef">${[1, 2, 3, 4, 5].map((n) => `<option ${n == S.cap.ref ? 'selected' : ''} value="${n}">R${n}</option>`).join('')}</select></label>
    <label>Mindscape<select id="capMs">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<option ${n == S.cap.ms ? 'selected' : ''} value="${n}">M${n}</option>`).join('')}</select></label>
  </div>
  <div class="cap-grid" id="capGrid">${SLOTS.map(slotCard).join('')}</div>
  <div class="cap-score" id="capScore"></div>
  <div class="drop-hint">${h(t('cap.drop'))}</div>`;
  renderCapScore();
  bindCapture();
  bindHotkeyBar();
}

function rerenderSlot(slot) {
  const old = $(`.slot[data-slot="${slot}"]`);
  if (!old) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = slotCard(slot);
  old.replaceWith(tmp.firstElementChild);
}

function bindCapture() {
  $('#capOpen').addEventListener('click', () => window.zzz.openFiles());
  if (!window.__web) {
    $('#capToggle').addEventListener('click', async () => { if (S.cap.status?.active) await window.zzz.captureStop(); else await window.zzz.captureStart(); });
    $('#capPick').addEventListener('click', async () => { const p = await window.zzz.pickFolder(); if (p) { S.store.capture.folderPath = p; renderCapture(); } });
    $('#capClip').addEventListener('change', (e) => { S.store.capture.clipboard = e.target.checked; window.zzz.setSettings({ capture: { clipboard: e.target.checked } }); });
    $('#capFolder').addEventListener('change', (e) => { S.store.capture.folder = e.target.checked; window.zzz.setSettings({ capture: { folder: e.target.checked } }); });
  }
  $('#capReset').addEventListener('click', () => { S.cap = { ...S.cap, agentId: '', wEngineId: '', ref: 1, ms: 0, discs: {}, result: null, fresh: null, agentLocked: false }; renderCapture(); recomputeCapture(); });
  $('#capAgent').addEventListener('change', (e) => { S.cap.wEngineId = ''; setCapAgent(e.target.value, true); renderCapture(); recomputeCapture(); });
  $('#capW').addEventListener('change', (e) => { S.cap.wEngineId = e.target.value; recomputeCapture(); });
  $('#capRef').addEventListener('change', (e) => { S.cap.ref = Number(e.target.value); recomputeCapture(); });
  $('#capMs').addEventListener('change', (e) => { S.cap.ms = Number(e.target.value); recomputeCapture(); });

  const grid = $('#capGrid');
  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('button'); if (!btn) return;
    if (btn.hasAttribute('data-setpick')) {
      const slot = btn.closest('.slot').dataset.slot; const d = S.cap.discs[slot]?.disc; if (!d) return;
      openSetPicker(btn, d.set, (name) => { applyDiscEdit(d, slot, { dataset: { f: 'set' }, value: name }); S.cap.discs[slot].warnings = []; rerenderSlot(slot); recomputeCapture(); });
      return;
    }
    if (btn.dataset.clear) { delete S.cap.discs[btn.dataset.clear]; rerenderSlot(btn.dataset.clear); recomputeCapture(); }
    if (btn.dataset.manual) {
      const slot = btn.dataset.manual;
      const main = S.C.MAIN_STAT_BY_SLOT[slot][0];
      S.cap.discs[slot] = { disc: newDisc(slot, S.sets[0], main), warnings: [] };
      rerenderSlot(slot); recomputeCapture();
    }
  });
  grid.addEventListener('change', (e) => {
    const card = e.target.closest('.slot'); if (!card) return;
    const slot = card.dataset.slot; const d = S.cap.discs[slot]?.disc; if (!d) return;
    applyDiscEdit(d, slot, e.target);
    S.cap.discs[slot].warnings = [];
    rerenderSlot(slot); recomputeCapture();
  });
}

function mainValue(slot, type) {
  if (S.C.FIXED_MAIN[slot]) return S.C.FIXED_MAIN[slot].value;
  return S.C.DISC_MAIN_STAT_MAX[slot]?.[type] ?? 0;
}
function newDisc(slot, set, main) {
  return { uid: `man-${slot}-${Date.now()}`, slot, set, rarity: 'S', level: 15, mainStat: { type: main, value: mainValue(slot, main) }, subStats: [], lock: false };
}
function setCapAgent(id, locked = false) {
  S.cap.agentId = id || '';
  if (locked) S.cap.agentLocked = !!id;
  const prev = S.builds.get(S.cap.agentId)?.result;
  if (prev && !S.cap.wEngineId) { S.cap.wEngineId = prev.wEngine?.id || ''; S.cap.ref = prev.wEngineRefinement || 1; S.cap.ms = prev.mindscapeLevel || 0; }
}

/** A capture names an agent: take it, or start it after saving a complete one. False when it clashes. */
async function adoptCapAgent(agentId) {
  if (!agentId || agentId === S.cap.agentId) return true;
  const before = Object.keys(capInput().discs).length;
  if (!S.cap.agentId || before === 0) { setCapAgent(agentId); return true; }
  if (before === 6) {
    // Previous agent is complete: keep it and start the new one.
    const prevId = S.cap.agentId;
    const saved = await window.zzz.saveBuild(capInput(), 'ocr');
    S.builds.set(prevId, saved); renderRoster();
    toast(t('cap.savedSwitch', agentName(prevId), agentName(agentId)));
    S.cap = { ...S.cap, agentId: '', wEngineId: '', ref: 1, ms: 0, discs: {}, result: null, agentLocked: false };
    setCapAgent(agentId);
    return true;
  }
  toast(t('cap.otherAgent', agentName(agentId), agentName(S.cap.agentId)), 'warn');
  return false;
}

async function onCaptureResult(r) {
  S.cap.busy = false;
  if (S.view === 'compare') return onCompareCapture(r);
  if (r.ok && r.kind === 'agent') {
    // HoYoLAB page with the agent's name (and W-Engine) but no disc in view.
    if (await adoptCapAgent(r.agentId) && r.wEngineId && S.cap.agentId === r.agentId && S.cap.wEngineId !== r.wEngineId) {
      const prev = S.builds.get(r.agentId)?.result;
      S.cap.wEngineId = r.wEngineId;
      S.cap.ref = prev?.wEngine?.id === r.wEngineId ? prev.wEngineRefinement || 1 : 1;
    }
    const w = r.wEngineId ? S.wEngines.find((x) => String(x.id) === String(r.wEngineId)) : null;
    const msg = `${originLabel(r.origin)}${t('cap.agentRead', agentName(r.agentId), w?.name || '')}`;
    S.cap.log.unshift(msg);
    if (S.view !== 'capture') toast(msg);
    if (S.view === 'capture') renderCapture();
    return recomputeCapture();
  }
  if (!r.ok) {
    const msg = `${originLabel(r.origin)}${r.error}${r.savedTo ? t('cap.savedShot') : ''}`;
    S.cap.log.unshift(msg); toast(msg, 'warn');
  } else if (r.partial && (S.cap.discs[r.slot]?.disc?.subStats?.length || 0) > r.disc.subStats.length) {
    // A card cut off at the edge of the picture: keep the complete read of that disc.
    S.cap.log.unshift(t('cap.keptFull', slotN(r.slot)));
  } else {
    if (r.agentId && r.agentId !== S.cap.agentId) await adoptCapAgent(r.agentId);
    const replaced = !!S.cap.discs[r.slot]?.disc;
    S.cap.discs[r.slot] = { disc: r.disc, warnings: r.warnings, thumb: r.thumb, origin: r.origin };
    S.cap.fresh = r.slot;
    const msg = t('cap.readMsg', slotN(r.slot), replaced, setText(r.disc.set), (r.ms / 1000).toFixed(1), r.warnings.length) + (r.partial ? t('cap.partial') : '');
    S.cap.log.unshift(msg);
    // Several discs from one picture: one notice for the whole picture.
    if (S.view !== 'capture' && (!r.group || r.group.i === r.group.n - 1)) toast(r.group ? t('cap.readMany', r.group.n) : msg);
  }
  if (S.view === 'capture') renderCapture();
  recomputeCapture();
}

async function saveCapture() {
  const input = capInput();
  if (!input.agentId) return toast(t('cap.pickAgentFirst'), 'warn');
  const s = await window.zzz.saveBuild(input, 'ocr');
  S.builds.set(input.agentId, s);
  toast(t('cap.savedBuild', agentName(input.agentId)));
  S.selected = input.agentId; S.view = 'build';
  renderRoster(); render();
}

function editInCapture(agentId) {
  const r = S.builds.get(agentId)?.result;
  if (!r) return;
  S.cap = { ...S.cap, agentId, agentLocked: true, wEngineId: r.wEngine?.id || '', ref: r.wEngineRefinement, ms: r.mindscapeLevel, discs: {}, fresh: null };
  for (const s of SLOTS) if (r.discs?.[s]) S.cap.discs[s] = { disc: structuredClone(r.discs[s]), warnings: [] };
  S.view = 'capture'; renderRoster(); render(); recomputeCapture();
}


// ------------------------------------------------------------ progress history (one series, crosshair tooltip)
const LINE = '#8aa800'; // lime step validated for the #1b1b1b panel (L in band, ≥3:1)
function historySection(b) {
  const hist = (b.history || []).filter((x) => x.score != null);
  if (hist.length < 2) {
    return `<section class="history"><h3 class="section-title">${h(t('hist.short'))}</h3><p class="hint">${h(t('hist.empty', hist.length ? t('hist.today', hist[0].score, new Date(hist[0].t).toLocaleDateString(loc())) : ''))}</p></section>`;
  }
  const W = 820, H = 200, L = 40, R = 44, T = 14, B = 26;
  const ts = hist.map((x) => +new Date(x.t));
  const t0 = Math.min(...ts), t1 = Math.max(...ts);
  const vs = hist.map((x) => x.score);
  let y0 = Math.floor((Math.min(...vs) - 4) / 10) * 10, y1 = Math.ceil((Math.max(...vs) + 4) / 10) * 10;
  y0 = Math.max(0, y0); if (y1 - y0 < 20) y1 = y0 + 20;
  const X = (tm) => (t1 === t0 ? (L + W - R) / 2 : L + ((tm - t0) / (t1 - t0)) * (W - L - R));
  const Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const ticks = [y0, Math.round((y0 + y1) / 2), y1];
  const pts = hist.map((x, i) => ({ x: X(ts[i]), y: Y(x.score), ...x }));
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');
  const last = pts[pts.length - 1];
  const dfmt = (tm) => new Date(tm).toLocaleDateString(loc(), { day: 'numeric', month: 'short' });
  S.histPts = pts;
  return `<section class="history">
    <h3 class="section-title">${h(t('hist.title'))}</h3>
    <div class="chart" id="histChart">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${h(t('hist.aria', hist[0].score, last.score))}">
        ${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L - 8}" y="${Y(v) + 4}" class="ax" text-anchor="end">${v}</text>`).join('')}
        <text x="${L}" y="${H - 6}" class="ax">${h(dfmt(t0))}</text><text x="${W - R}" y="${H - 6}" class="ax" text-anchor="end">${h(dfmt(t1))}</text>
        ${(() => { const i = pts.findIndex((p, k) => k && (p.calc || 1) !== (pts[k - 1].calc || 1)); if (i < 1) return ''; const x = ((pts[i - 1].x + pts[i].x) / 2).toFixed(1); return `<line x1="${x}" x2="${x}" y1="${T}" y2="${H - B}" class="calcmark"/><text x="${x}" y="${T - 4}" class="ax" text-anchor="middle">${h(t('hist.newCalc'))}</text>`; })()}
        <path d="${path}" fill="none" stroke="${LINE}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        ${pts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4" fill="${LINE}" stroke="var(--panel)" stroke-width="2"/>`).join('')}
        <text x="${last.x + 8}" y="${last.y + 4}" class="lbl">${h(last.score)}</text>
        <line id="histX" class="xhair" y1="${T}" y2="${H - B}" x1="0" x2="0" visibility="hidden"/>
        <rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent" id="histHit"/>
      </svg>
      <div class="tip" id="histTip" hidden></div>
    </div>
    <details class="tbl"><summary>${h(t('hist.table'))}</summary><table class="stats">${[...hist].reverse().map((x) => `<tr><th>${h(new Date(x.t).toLocaleString(loc(), { dateStyle: 'medium', timeStyle: 'short' }))}</th><td>${h(x.score)}</td><td>${h(x.grade)}${(() => { const k = hist.indexOf(x); return k > 0 && (x.calc || 1) !== (hist[k - 1].calc || 1) ? h(t('hist.newCalcRow')) : ''; })()}</td></tr>`).join('')}</table></details>
  </section>`;
}
function bindHistoryChart() {
  const hit = $('#histHit'); if (!hit) return;
  const svg = hit.ownerSVGElement, tip = $('#histTip'), xl = $('#histX');
  const show = (clientX) => {
    const box = svg.getBoundingClientRect();
    const vx = ((clientX - box.left) / box.width) * svg.viewBox.baseVal.width;
    const p = S.histPts.reduce((a, b) => (Math.abs(b.x - vx) < Math.abs(a.x - vx) ? b : a));
    xl.setAttribute('x1', p.x); xl.setAttribute('x2', p.x); xl.setAttribute('visibility', 'visible');
    tip.replaceChildren();
    const v = document.createElement('strong'); v.textContent = `${p.score} (${p.grade})`;
    const d = document.createElement('span'); d.textContent = new Date(p.t).toLocaleString(loc(), { dateStyle: 'medium', timeStyle: 'short' });
    tip.append(v, d); tip.hidden = false;
    const px = (p.x / svg.viewBox.baseVal.width) * box.width, py = (p.y / svg.viewBox.baseVal.height) * box.height;
    tip.style.left = `${Math.min(box.width - 170, Math.max(0, px + 12))}px`; tip.style.top = `${Math.max(0, py - 46)}px`;
  };
  hit.addEventListener('pointermove', (e) => show(e.clientX));
  hit.addEventListener('pointerleave', () => { tip.hidden = true; xl.setAttribute('visibility', 'hidden'); });
}

// ------------------------------------------------------------ disc comparator
function buildInputOf(agentId) {
  const r = S.builds.get(agentId)?.result;
  if (!r) return { agentId, level: 60, discs: {} };
  return { agentId, level: r.level, mindscapeLevel: r.mindscapeLevel, wEngineId: r.wEngine?.id || null, wEngineRefinement: r.wEngineRefinement, preferredBuildType: r.preferredBuildType || undefined, discs: { ...(r.discs || {}) } };
}
function openCompare(ownerId, slot) {
  S.cmp = { ownerId, slot: slot || 'Drive4', forId: ownerId, cands: S.cmp?.cands?.some(Boolean) && S.cmp.slot === slot ? S.cmp.cands : [null, null], next: 0, out: null };
  S.view = 'compare'; renderRoster(); render();
}
function cmpOwnerOptions(sel) {
  const list = [...S.builds.values()].filter((b) => b.result?.discs && Object.keys(b.result.discs).length).map((b) => b.result.agent).sort((a, b) => a.name.localeCompare(b.name));
  return list.map((a) => `<option value="${h(a.id)}" ${a.id === sel ? 'selected' : ''}>${h(a.name)}</option>`).join('');
}
function candCard(i) {
  const c = S.cmp.cands[i];
  const letter = 'BC'[i];
  const hk = S.store.hotkeyActive;
  if (!c) {
    return `<div class="slot waiting cand" data-cand="${i}"><div class="n">${letter}</div>
      <div>${h(t('cmp.cand', letter, hk))}</div>
      <div class="row-btns"><button class="btn small" data-manual-cand="${i}">${h(t('cmp.typeIt'))}</button><button class="btn small ghost" data-open-cand="${i}">${h(t('cmp.openImage'))}</button></div></div>`;
  }
  const slot = c.disc.slot;
  return `<div class="slot cand" data-cand="${i}">
    <div class="slot-head"><span class="n">${h(t('cmp.discL', letter))}${slot !== S.cmp.slot ? ` <span class="hint">(${h(t('cmp.slotN', slotN(slot)))})</span>` : ''}</span><button class="btn small ghost" data-clear-cand="${i}">${h(t('cmp.remove'))}</button></div>
    ${c.thumb ? `<img class="thumb" src="${h(c.thumb)}" alt="${h(t('cap.shotAlt', letter))}">` : ''}
    ${discFields(c.disc, slot)}
    ${warnList(c.warnings)}
  </div>`;
}
function renderCompare() {
  if (!S.cmp) { const first = [...S.builds.values()].find((b) => b.result?.discs && Object.keys(b.result.discs).length); S.cmp = { ownerId: first?.agentId || '', slot: 'Drive4', forId: first?.agentId || '', cands: [null, null], next: 0 }; }
  const c = S.cmp;
  const own = S.builds.get(c.ownerId)?.result;
  const a = own?.discs?.[c.slot];
  $('#main').innerHTML = `
  <section class="cap-head"><div><h2>${h(t('cmp.title'))}</h2>
    <p class="cap-steps">${h(t('cmp.steps'))}</p></div></section>
  <div class="cap-config cmp-config">
    <label>${h(t('cmp.discOf'))}<select id="cmpOwner">${cmpOwnerOptions(c.ownerId) || `<option value="">${h(t('cmp.noAgents'))}</option>`}</select></label>
    <label>${h(t('cmp.slot'))}<select id="cmpSlot">${SLOTS.map((x) => `<option value="${x}" ${x === c.slot ? 'selected' : ''}>${h(t('disc.n', slotN(x)))}</option>`).join('')}</select></label>
    <label>${h(t('cmp.for'))}<select id="cmpFor">${S.agents.map((x) => `<option value="${h(x.id)}" ${x.id === c.forId ? 'selected' : ''}>${h(x.name)}</option>`).join('')}</select></label>
  </div>
  <div class="cmp-grid" id="cmpGrid">
    <div class="cmp-a"><div class="slot-head"><span class="n">${h(t('cmp.yours'))}</span></div>${a ? discCard(c.slot, a, null, null, { compact: true }) : `<div class="disc empty-slot">${h(t('cmp.noDisc', own?.agent?.name || t('cmp.thatAgent'), slotN(c.slot)))}</div>`}</div>
    ${candCard(0)}${candCard(1)}
  </div>
  <section class="cmp-result" id="cmpResult"><p class="hint">${h(t('cmp.calculating'))}</p></section>
  <div class="drop-hint">${h(t('cmp.dropHint'))}</div>`;
  bindCompare();
  computeCompare();
}
function bindCompare() {
  $('#cmpOwner')?.addEventListener('change', (e) => { S.cmp.ownerId = e.target.value; S.cmp.forId = e.target.value; renderCompare(); });
  $('#cmpSlot').addEventListener('change', (e) => { S.cmp.slot = e.target.value; renderCompare(); });
  $('#cmpFor').addEventListener('change', (e) => { S.cmp.forId = e.target.value; computeCompare(); });
  const grid = $('#cmpGrid');
  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('button'); if (!btn) return;
    if (btn.hasAttribute('data-setpick')) {
      const c = S.cmp.cands[Number(btn.closest('.cand').dataset.cand)]; if (!c) return;
      openSetPicker(btn, c.disc.set, (name) => { applyDiscEdit(c.disc, c.disc.slot, { dataset: { f: 'set' }, value: name }); c.warnings = []; renderCompare(); });
      return;
    }
    if (btn.dataset.manualCand != null) {
      const own = S.builds.get(S.cmp.ownerId)?.result?.discs?.[S.cmp.slot];
      const base = own ? structuredClone(own) : newDisc(S.cmp.slot, S.sets[0], S.C.MAIN_STAT_BY_SLOT[S.cmp.slot][0]);
      base.uid = `cand-${Date.now()}`;
      S.cmp.cands[Number(btn.dataset.manualCand)] = { disc: base, warnings: [t('cmp.copiedA')] };
      renderCompare();
    }
    if (btn.dataset.openCand != null) { S.cmp.next = Number(btn.dataset.openCand); window.zzz.openFiles(); }
    if (btn.dataset.clearCand != null) { S.cmp.cands[Number(btn.dataset.clearCand)] = null; renderCompare(); }
  });
  grid.addEventListener('change', (e) => {
    const card = e.target.closest('.cand'); if (!card) return;
    const c = S.cmp.cands[Number(card.dataset.cand)]; if (!c) return;
    applyDiscEdit(c.disc, c.disc.slot, e.target);
    c.warnings = [];
    renderCompare();
  });
}
async function computeCompare() {
  const box = $('#cmpResult'); if (!box) return;
  const c = S.cmp;
  const own = S.builds.get(c.ownerId)?.result;
  const entries = [];
  if (own?.discs?.[c.slot]) entries.push({ key: 'A', disc: own.discs[c.slot] });
  c.cands.forEach((x, i) => { if (x?.disc) entries.push({ key: 'BC'[i], disc: x.disc }); });
  if (entries.length < 2) { box.innerHTML = `<p class="hint">${h(t('cmp.addOne'))}</p>`; return; }
  const invalidWhy = (d) => {
    const types = (d.subStats || []).map((x) => x.type);
    if (types.includes(d.mainStat.type)) return t('cmp.repeatsMain');
    if (new Set(types).size !== types.length) return t('cmp.repeatedSub');
    return null;
  };
  entries.forEach((e) => { e.invalid = invalidWhy(e.disc); });
  const base = buildInputOf(c.forId);
  let current = null;
  try { current = await window.zzz.evaluate(base); } catch { /* agent without build */ }
  const curScore = current && current.composite.rating.grade !== 'INCOMPLETE' ? current.composite.score : null;
  for (const e of entries) {
    if (e.invalid) continue;
    try {
      const r = await window.zzz.evaluate({ ...base, discs: { ...base.discs, [e.disc.slot]: e.disc } });
      e.ds = r.discScores[e.disc.slot];
      e.comp = r.composite.rating.grade !== 'INCOMPLETE' ? r.composite : null;
    } catch (err) { e.err = cleanErr(err); }
  }
  const valid = entries.filter((e) => !e.invalid && !e.err);
  if (valid.length < 2) {
    box.innerHTML = `<p class="hint">${h(entries.filter((e) => e.invalid).map((e) => t('cmp.invalid', e.key, e.invalid)).join(' ') || t('cmp.addAnother'))}</p>`;
    return;
  }
  // Set bonuses gained or lost by putting each disc into the build
  const countSets = (discs) => { const m = {}; for (const d of Object.values(discs || {})) if (d?.set) m[d.set] = (m[d.set] || 0) + 1; return m; };
  const tier = (n) => (n >= 4 ? 4 : n >= 2 ? 2 : 0);
  const before = countSets(base.discs);
  for (const e of entries) {
    const after = countSets({ ...base.discs, [e.disc.slot]: e.disc });
    const notes = [];
    for (const set of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const a = tier(before[set] || 0), b = tier(after[set] || 0);
      if (b < a) { notes.push(t('cmp.breaks', a, setText(set))); e.breaks = true; }
      if (b > a) notes.push(t('cmp.activates', b, setText(set)));
    }
    e.setNote = Object.keys(base.discs).length ? notes.join('; ') : '';
  }
  const byBuild = curScore != null && valid.every((e) => e.comp);
  const val = (e) => (e.invalid || e.err ? -Infinity : byBuild ? e.comp.score : e.ds?.score ?? -1);
  const best = valid.reduce((a, b) => (val(b) > val(a) ? b : a));
  const tie = valid.filter((e) => Math.abs(val(e) - val(best)) < 0.05).length > 1;
  const who = agentName(c.forId);
  const verdict = tie ? t('cmp.tie')
    : byBuild && best.key === 'A' && c.forId === c.ownerId ? t('cmp.keepA', who, best.comp.score, best.comp.rating.grade)
    : byBuild ? t('cmp.winBuild', best.key, who, best.comp.score, best.comp.rating.grade, `${best.comp.score - curScore >= 0 ? '+' : ''}${Math.round((best.comp.score - curScore) * 10) / 10}`)
      : t('cmp.winDisc', best.key, Math.round(best.ds.score), best.ds.rating.grade) + (curScore == null ? t('cmp.noBuild', who) : '');
  const warnBreak = !tie && best.setNote && best.breaks ? `<p class="hint" style="color:var(--gold)">${h(t('cmp.warnBreak', best.key, best.setNote))}</p>` : '';
  box.innerHTML = `<p class="verdict">${h(verdict)}</p>${warnBreak}
    <table class="stats cmp-table"><tr><th>${h(t('cmp.colDisc'))}</th><td class="hint">${h(t('cmp.colRating'))}</td><td class="hint">${h(t('cmp.colBuild'))}</td><td class="hint">${h(t('cmp.colChange'))}</td></tr>
    ${entries.map((e) => `<tr class="${e === best && !tie ? 'win' : ''}"><th>${e.key}${e.disc.slot !== c.slot ? ` (${h(t('cmp.slotN', slotN(e.disc.slot)))})` : ''}, ${h(setText(e.disc.set))}${e.setNote ? `<div class="hint">${h(e.setNote)}</div>` : ''}</th>
      <td>${e.invalid ? `<span class="hint">${h(t('cmp.notValid', e.invalid))}</span>` : e.ds ? `${chip(e.ds.rating)} ${h(Math.round(e.ds.score))} pts` : h(e.err || '—')}</td>
      <td>${e.comp ? `${h(e.comp.score)} ${chip(e.comp.rating)}` : '—'}</td>
      <td>${e.comp && curScore != null ? `${e.comp.score - curScore >= 0 ? '+' : ''}${h(Math.round((e.comp.score - curScore) * 10) / 10)}` : '—'}</td></tr>`).join('')}</table>`;
}
function onCompareCapture(r) {
  if (!r.ok) { toast(`${originLabel(r.origin)}${r.error}${r.savedTo ? t('cap.savedShot') : ''}`, 'warn'); return; }
  if (r.kind === 'agent') return;
  if (r.group) {
    // A HoYoLAB page shows all six discs: only the one for the piece being compared is a candidate.
    if (r.group.i === 0) S.cmp.groupHit = false;
    if (r.slot !== S.cmp.slot) {
      if (r.group.i === r.group.n - 1 && !S.cmp.groupHit) toast(t('cmp.hoyoNone', slotN(S.cmp.slot)), 'warn');
      return;
    }
    S.cmp.groupHit = true;
  }
  let switched = false;
  if (r.slot !== S.cmp.slot) {
    // The screenshot decides which piece we compare: jump to that slot and drop candidates from other slots.
    S.cmp.slot = r.slot;
    S.cmp.cands = S.cmp.cands.map((c) => (c && c.disc.slot === r.slot ? c : null));
    S.cmp.next = 0;
    switched = true;
  }
  const free = S.cmp.cands.findIndex((x) => !x);
  const i = free >= 0 ? free : S.cmp.next;
  S.cmp.cands[i] = { disc: r.disc, warnings: r.warnings, thumb: r.thumb };
  S.cmp.next = i === 0 ? 1 : 0;
  const owner = S.builds.get(S.cmp.ownerId)?.result;
  toast(switched
    ? t('cmp.switched', slotN(r.slot), owner?.discs?.[r.slot] ? t('cmp.targetDisc', slotN(r.slot), owner.agent.name) : t('cmp.targetSlot', slotN(r.slot), owner?.agent?.name || t('cmp.theAgent')))
    : t('cmp.read', 'BC'[i], setText(r.disc.set)));
  renderCompare();
}

// ------------------------------------------------------------ farming priorities
async function renderFarm() {
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(t('farm.title'))}</h2>
    <p class="cap-steps">${h(t('farm.steps'))}</p></div>
    <button class="btn" id="farmAgain">${h(t('farm.again'))}</button></section><div id="farmList"><p class="hint">${h(t('cmp.calculating'))}</p></div>`;
  $('#farmAgain').addEventListener('click', renderFarm);
  const r = await window.zzz.computeFarm();
  const el = $('#farmList');
  if (!r.agentsUsed) { el.innerHTML = `<p class="notice">${h(t('farm.need'))}</p>`; return; }
  if (!r.list.length) { el.innerHTML = `<p class="notice">${h(t('farm.allGood', r.agentsUsed))}</p>`; return; }
  el.innerHTML = `<p class="hint" style="margin:6px 0 14px">${h(t('farm.basedOn', r.agentsUsed))}</p><ol class="farm">${r.list.map((g) => `
    <li><div class="farm-top">
      <div class="record"><img src="${h(img(r.setIcons[g.set]))}" alt=""><b>${slotN(g.slot)}</b></div>
      <div class="farm-what"><div class="farm-title">${h(t('farm.item', setText(g.set), slotN(g.slot), STAT[g.main] || g.main))}${setEs(g.set) ? `<span class="en">${h(g.set)}</span>` : ''}</div>
        <div class="hint">${h(t('farm.subs', g.subs.map((x) => STAT[x] || x).join(', ')))}</div></div>
      <div class="farm-gain">+${h(g.total)}<small>${h(t('farm.total'))}</small></div></div>
      <div class="farm-agents">${g.agents.map((a) => `<span class="fa"><img src="${h(img(a.icon))}" alt="">${h(a.name)} <b>+${h(a.gain)}</b>${a.toGrade !== a.fromGrade ? ` <span class="hint">${h(a.fromGrade)} → ${h(a.toGrade)}</span>` : ''}</span>`).join('')}</div></li>`).join('')}</ol>`;
}

// ------------------------------------------------------------ hotkey settings
function hotkeyBar() {
  const c = S.store.capture || {};
  return `<div class="hotkey"><label class="check"><input type="checkbox" id="hkOn" ${c.hotkeyEnabled ? 'checked' : ''}> ${h(t('hk.label'))}</label>
    <input id="hkKey" class="hk" readonly value="${h(c.hotkey || '')}" aria-label="${h(t('hk.aria'))}">
    <span class="hint">${h(c.hotkeyEnabled ? (S.store.hotkeyActive ? t('hk.works') : t('hk.taken')) : t('hk.off'))}</span></div>`;
}
function bindHotkeyBar() {
  $('#hkOn')?.addEventListener('change', async (e) => {
    S.store.capture.hotkeyEnabled = e.target.checked;
    const r = await window.zzz.setSettings({ capture: { hotkeyEnabled: e.target.checked } });
    S.store.hotkeyActive = r?.active || null; render();
  });
  $('#hkKey')?.addEventListener('keydown', async (e) => {
    e.preventDefault();
    const mods = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Super'].filter(Boolean);
    let key = e.key.length === 1 ? e.key.toUpperCase() : /^F\d{1,2}$/.test(e.key) ? e.key : null;
    if (e.code?.startsWith('Digit')) key = e.code.slice(5);
    if (!key || (!mods.length && !/^F\d/.test(key))) { e.target.value = t('hk.use'); return; }
    const acc = [...mods, key].join('+');
    S.store.capture.hotkey = acc;
    const r = await window.zzz.setSettings({ capture: { hotkey: acc } });
    S.store.hotkeyActive = r?.active || null;
    toast(r?.ok ? t('hk.ready', acc) : t('hk.busy', acc), r?.ok ? '' : 'warn');
    render();
  });
}

// ------------------------------------------------------------ language
/** Texts written in index.html, plus labels that depend on the language. */
function applyStatic() {
  document.documentElement.lang = window.__lang === 'en' ? 'en' : 'es';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  for (const k of STAT_CODES) { STAT[k] = t(`stat.${k}`); STAT_SHORT[k] = I18N[`statShort.${k}`] ? t(`statShort.${k}`) : STAT[k]; }
}
function originLabel(o) {
  if (!o) return '';
  const k = `origin.${o}`;
  return `${I18N[k] ? t(k) : o}: `;
}

// ------------------------------------------------------------ battery and dailies
const UNIT = 360; // 1 battery point every 6 minutes
function batteryNow(n) {
  const b = n?.battery; if (!b) return null;
  const left = b.restore - (Date.now() - n.fetchedAt) / 1000;
  if (left <= 0) return b.max;
  return Math.max(b.current, b.max - Math.ceil(left / UNIT));
}
function batteryReachesAt(n, level) {
  const b = n?.battery; if (!b) return null;
  const x = Math.min(Math.max(1, level), b.max);
  if (b.current >= x) return n.fetchedAt;
  return n.fetchedAt + Math.max(0, b.restore - (b.max - x) * UNIT) * 1000;
}
const clock = (ms) => new Date(ms).toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' });
function relIn(ms) {
  const m = Math.max(0, Math.round((ms - Date.now()) / 60000));
  if (m < 60) return t('in.min', m);
  if (m < 48 * 60) return t('in.hm', Math.floor(m / 60), m % 60);
  return t('in.days', Math.floor(m / 1440), Math.floor((m % 1440) / 60));
}
const meterHTML = (cur, max, cls = '') => `<div class="meter ${cls}" role="presentation"><span style="width:${max ? Math.min(100, Math.round((cur / max) * 100)) : 0}%"></span></div>`;

function batteryMini() {
  const n = S.notes?.notes;
  if (!n?.battery) return '';
  const cur = batteryNow(n), max = n.battery.max;
  const full = cur >= max;
  const fullAt = n.fetchedAt + n.battery.restore * 1000;
  return `<button type="button" class="batt-mini ${full ? 'full' : ''}" id="battMini">
    <span class="lab">${h(t('hoyo.battery'))}</span><b>${h(cur)}<small>/${h(max)}</small></b>
    ${meterHTML(cur, max, full ? 'full' : 'batt')}
    <span class="hint">${h(full ? t('dl.sideFull') : t('dl.sideAt', clock(fullAt)))}</span></button>`;
}

function renderDailies({ soft = false } = {}) {
  const P = S.notes || {};
  const n = P.notes;
  const cfg = S.store.settings || {};
  const show = cfg.dailies || {};
  const head = `<section class="cap-head"><div><h2>${h(t('dl.title'))}</h2><p class="cap-steps">${h(t('dl.steps'))}</p></div>
    ${P.connected ? `<button class="btn" id="dlRefresh" ${P.busy ? 'disabled' : ''}>${h(P.busy ? t('dl.refreshing') : t('dl.refresh'))}</button>` : ''}</section>`;
  let body = '';
  if (!P.connected) {
    body = `<div class="notice dl-msg"><p>${h(t('dl.connect'))}</p><div><button class="btn primary" data-go="hoyo">${h(t('empty.hoyo'))}</button></div></div>`;
  } else if (P.disabled) {
    body = `<div class="gcard dl-off"><h4>${h(t('dl.disabledTitle'))}</h4><p class="hint">${h(t('dl.disabledBody'))}</p>
      <div class="row-btns"><button class="btn primary" id="dlEnable">${h(t('dl.enable'))}</button><button class="btn" id="dlRecord">${h(t('dl.openRecord'))}</button></div></div>`;
  } else if (!n) {
    body = P.lastError ? `<p class="notice">${h(P.lastError.msg)}</p>` : `<p class="hint" style="margin-top:18px">${h(t('dl.refreshing'))}</p>`;
  } else {
    const b = n.battery;
    const cur = batteryNow(n);
    const full = b && cur >= b.max;
    const fullAt = b ? n.fetchedAt + b.restore * 1000 : null;
    const lvl = Math.max(1, Math.min(240, Number(cfg.battery?.at) || 220));
    const alertAt = b ? batteryReachesAt(n, lvl) : null;
    const cards = [];
    if (b) {
      cards.push(`<section class="gcard dl-batt ${full ? 'full' : ''}">
        <h4>${h(t('dl.battery'))}</h4>
        <div class="batt-num">${h(cur)}<small>/${h(b.max)}</small></div>
        ${meterHTML(cur, b.max, full ? 'full' : 'batt')}
        <p class="${full ? 'warn-txt' : ''}">${h(full ? t('dl.full') : t('dl.fullAt', clock(fullAt), relIn(fullAt)))}</p>
        <p class="hint">${h(cfg.battery?.notify ? t('dl.alertAt', lvl, alertAt > Date.now() ? clock(alertAt) : '') : t('dl.alertOff'))} <button class="linkish" data-nav-to="settings">${h(t('dl.change'))}</button></p>
      </section>`);
    }
    if (show.checkin !== false) cards.push(checkinCard());
    if (show.engagement && n.engagement) {
      const e = n.engagement, done = e.current >= e.max;
      cards.push(`<section class="gcard"><h4>${h(t('dl.engagement'))}</h4>
        <div class="dl-num">${h(e.current)}<small>/${h(e.max)}</small></div>${meterHTML(e.current, e.max, done ? 'ok' : '')}
        ${cfg.reminder?.enabled && !done ? `<p class="hint">${h(t('dl.reminder', cfg.reminder.time || '21:00'))}</p>` : ''}</section>`);
    }
    if (show.scratchVideo && (n.scratch != null || n.video)) {
      const stTag = (ok, txt) => `<span class="state ${ok ? 'ok' : 'todo'}">${h(txt)}</span>`;
      cards.push(`<section class="gcard"><h4>${h(t('dl.scratchVideo'))}</h4><ul class="dl-rows">
        ${n.scratch != null ? `<li><span>${h(t('dl.scratch'))}</span>${stTag(n.scratch, n.scratch ? t('dl.done') : t('dl.pending'))}</li>` : ''}
        ${n.video ? `<li><span>${h(t('dl.video'))}</span>${stTag(n.video === 'open', t(`dl.video.${['done', 'closed', 'open'].includes(n.video) ? n.video : 'unknown'}`))}</li>` : ''}
      </ul></section>`);
    }
    const w = n.weekly || {};
    if (show.weekly && (w.ridu || w.bounty || w.survey)) {
      const row = (lab, x, max, resetAt) => `<li class="dl-meter-row"><div class="lab"><span>${h(lab)}</span><b>${h(x)}/${h(max)}</b></div>${meterHTML(x, max, x >= max ? 'ok' : '')}${resetAt ? `<span class="hint">${h(t('dl.resets', relIn(resetAt)))}</span>` : ''}</li>`;
      cards.push(`<section class="gcard"><h4>${h(t('dl.weekly'))}</h4><ul class="dl-rows">
        ${w.ridu ? row(t('dl.ridu'), w.ridu.current, w.ridu.max, w.ridu.resetAt) : ''}
        ${w.bounty ? row(t('dl.bounty'), w.bounty.current, w.bounty.total, w.bounty.resetAt) : ''}
        ${w.survey ? row(t('dl.survey'), w.survey.current, w.survey.total, null) : ''}
      </ul></section>`);
    }
    const tp = n.temple;
    if (show.temple && tp) {
      const st = (kind, v) => { const k = `dl.st.${v}.${kind}`; return `<span class="state ${v === 'ready' ? 'todo' : v === 'unknown' ? '' : 'ok'}">${h(I18N[k] ? t(k) : t('dl.st.unknown'))}</span>`; };
      const aw = tp.autoWork;
      cards.push(`<section class="gcard"><h4>${h(t('dl.temple'))}${tp.level != null ? ` <span class="hint">${h(t('dl.level', tp.level))}</span>` : ''}</h4>
        <ul class="dl-rows">
          ${tp.currencyMax ? `<li class="dl-meter-row"><div class="lab"><span>${h(t('dl.currency'))}</span><b>${h(tp.currency ?? 0)}/${h(tp.currencyMax)}</b></div>${meterHTML(tp.currency || 0, tp.currencyMax, (tp.currency || 0) >= tp.currencyMax ? 'ok' : '')}${tp.resetAt ? `<span class="hint">${h(t('dl.resets', relIn(tp.resetAt)))}</span>` : ''}</li>` : ''}
          <li><span>${h(t('dl.bench'))}</span>${st('bench', tp.bench)}</li>
          <li><span>${h(t('dl.shelf'))}</span>${st('shelf', tp.shelf)}</li>
          <li><span>${h(t('dl.expedition'))}</span>${st('expedition', tp.expedition)}</li>
          ${aw ? `<li><span>${h(t('dl.autoWork'))}</span><span class="state ${aw.running ? 'ok' : ''}">${h(aw.running ? t('dl.aw.running', aw.endsAt ? relIn(aw.endsAt) : '') : aw.ended ? t('dl.aw.ended') : t('dl.aw.off'))}</span></li>` : ''}
        </ul></section>`);
    }
    const onlyBattery = cards.length <= 1 && !['engagement', 'scratchVideo', 'weekly', 'temple', 'checkin'].some((k) => show[k]);
    body = `<div class="dl-grid">${cards.join('')}</div>
      ${onlyBattery ? `<p class="hint" style="margin-top:12px">${h(t('dl.allHidden'))}</p>` : ''}
      <p class="hint dl-foot">${h(t('dl.updated', ago(new Date(n.fetchedAt).toISOString())))}${P.lastError ? ` <span class="err">${h(P.lastError.msg)}</span>` : ''}</p>`;
  }
  if (soft && !$('.dl-grid') && n) return;
  $('#main').innerHTML = head + body;
  $('#dlRefresh')?.addEventListener('click', async () => { S.notes = { ...S.notes, busy: true }; renderDailies(); S.notes = await window.zzz.fetchNotes(); renderDailies(); renderHoyo(); });
  $('#dlEnable')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    try { S.notes = await window.zzz.enableNotes(); } catch (err) { toast(t('dl.enableFail', cleanErr(err)), 'warn'); }
    renderDailies(); renderHoyo();
  });
  $('#dlRecord')?.addEventListener('click', () => window.zzz.openRecordPage());
  $('#ciClaim')?.addEventListener('click', async (e) => { e.target.disabled = true; S.checkin = await window.zzz.claimCheckin(); renderDailies(); });
  $('#ciOpen')?.addEventListener('click', () => window.zzz.openCheckinPage());
  $('#main').querySelectorAll('[data-nav-to]').forEach((x) => x.addEventListener('click', () => { S.view = x.dataset.navTo; renderRoster(); render(); }));
}

function checkinCard() {
  const c = S.checkin || {};
  const auto = S.store.settings?.checkin?.auto;
  const today = c.day === c.today;
  let body;
  if (c.captcha && today) body = `<p class="warn-txt">${h(t('ci.captcha'))}</p><div class="row-btns"><button class="btn primary small" id="ciOpen">${h(t('ci.open'))}</button></div>`;
  else if (today && c.signed) body = `<p><span class="state ok">${h(t('ci.claimed'))}</span></p>${c.reward ? `<p>${h(t('ci.todayReward', c.reward.name, c.reward.count))}</p>` : ''}`;
  else if (!c.checkedAt && !c.lastError) body = `<p class="hint">${h(t('dl.refreshing'))}</p>`;
  else body = `<p><span class="state todo">${h(t('ci.pending'))}</span></p>${c.reward ? `<p>${h(t('ci.todayReward', c.reward.name, c.reward.count))}</p>` : ''}
    <div class="row-btns"><button class="btn primary small" id="ciClaim">${h(t('ci.claimNow'))}</button></div>`;
  return `<section class="gcard ci-card"><h4>${h(t('ci.title'))}${c.totalDays ? ` <span class="hint">${h(t('ci.days', c.totalDays))}</span>` : ''}</h4>
    ${body}
    ${c.lastError ? `<p class="hint err">${h(c.lastError)}</p>` : ''}
    <p class="hint">${h(auto ? t('ci.autoOn') : t('ci.autoOff'))} <button class="linkish" data-nav-to="settings">${h(t('dl.change'))}</button></p></section>`;
}

// ------------------------------------------------------------ Signal Search (official HoYoLAB tool)
const nf = (n) => (n == null ? '—' : Number(n).toLocaleString(loc()));
const nf1 = (n) => (n == null ? '—' : Number(n).toLocaleString(loc(), { maximumFractionDigits: 1 }));
// Upcoming agents and W-Engines are often missing from the full game data (no stats yet) and HoYoLAB sends no
// name for them; the names list (locale.json) usually has them already, so use it before falling back to the id.
const locName = (sec, id) => { const e = S.locale?.[sec]?.[String(id)]; return e ? (loc() === 'en' ? e.en : e.es || e.en) || '' : ''; };
function sgItem(r) {
  if (r.kind === 'agent') { const a = S.agentsById.get(String(r.id)); return { name: a?.name || r.name || locName('agents', r.id) || r.id, src: a?.icon ? img(a.icon) : r.icon }; }
  if (r.kind === 'wengine') { const w = S.wById.get(String(r.id)); return { name: w?.name || r.name || locName('wengines', r.id) || r.id, src: w?.icon ? img(w.icon) : r.icon }; }
  if (r.kind === 'bangboo') return { name: S.bangboo?.names?.[r.id] || r.name || r.id, src: bangbooIcon({ id: r.id }) || r.icon };
  return { name: r.name || r.id, src: r.icon };
}
// Agents show their face: HoYoLAB's official square portrait (the same one its Signal Search uses). If it
// cannot load (offline), the app's own picture is used instead (see the error listener below).
const FACE_URL = (id) => `https://act-webstatic.hoyoverse.com/game_record/zzzv2/role_square_avatar/role_square_avatar_${id}.png`;
function sgFace(r) {
  const it = sgItem(r);
  if (r.kind === 'agent' && /^\d{3,6}$/.test(String(r.id))) return { ...it, face: FACE_URL(r.id), fallback: it.src || '' };
  return { ...it, face: it.src, fallback: '' };
}
const sgThumb = (r, cls = '') => { const f = sgFace(r); return f.face ? `<img class="sg-ic ${cls}" src="${h(f.face)}" data-fallback="${h(f.fallback)}" alt="">` : `<span class="sg-ic noimg ${cls}"></span>`; };
document.addEventListener('error', (e) => {
  const im = e.target;
  if (im?.tagName !== 'IMG' || !im.dataset.fallback || im.dataset.fellBack) return;
  im.dataset.fellBack = '1';
  im.classList.add('fallback');
  im.src = im.dataset.fallback;
}, true);
const pityTone = (p, hard) => (p == null ? '' : p <= hard * 0.5 ? 'lo' : p < hard * 0.82 ? 'mid' : 'hi');
const sgCh = (key) => t(`sg.ch.${key}`);
function sgNext(c) {
  if (!c.limited || c.guaranteed == null) return '';
  return c.guaranteed ? `<span class="state ok">${h(t('sg.nextSure'))}</span>` : `<span class="state">${h(t(c.kind === 'wengine' ? 'sg.next7525' : 'sg.next5050'))}</span>`;
}
function sgChannelCard(c) {
  const L = c.luck;
  const live = c.pools.filter((p) => p.state === 'live' && p.featured.length);
  const liveHTML = live.map((p) => `<div class="sg-live">${p.featured.map((f) => sgThumb(f, 'sm')).join('')}
    <span>${h(p.featured.map((f) => sgItem(f).name).join(', '))}</span>
    <span class="hint">${p.got ? `<span class="state ok">${h(p.gotIds.length >= p.featured.length ? t('sg.got', p.featured.length) : t('sg.gotSome', p.featured.filter((f) => p.gotIds.includes(f.id)).map((f) => sgItem(f).name).join(', ')))}</span> ` : ''}${p.endsIn != null ? h(t('sg.endsIn', relIn(Date.now() + p.endsIn))) : ''}</span></div>`).join('');
  const rows = [
    [t('sg.pulls'), nf(c.total)], [t('sg.sRank'), nf(c.s)],
    c.limited ? [t('sg.ups'), nf(c.up)] : null,
    [t('sg.perS'), L.perS != null ? `${nf1(L.perS)} <span class="hint">${h(t('sg.game', nf1(L.perSExpected)))}</span>` : '—'],
    c.limited ? [t('sg.perUp'), L.perUp != null ? `${nf1(L.perUp)} <span class="hint">${h(t('sg.game', nf1(L.perUpExpected)))}</span>` : '—'] : null,
    c.limited && L.won != null && L.won + L.lost > 0 ? [t(c.kind === 'wengine' ? 'sg.fiftyW' : 'sg.fifty'), `${h(t('sg.fiftyOf', L.won, L.won + L.lost, L.winRate))} <span class="hint">${h(t('sg.game', `${L.winExpected} %`))}</span>`] : null,
    L.best != null ? [t('sg.bestWorst'), h(t('sg.bestWorstV', L.best, L.worst))] : null,
  ].filter(Boolean);
  const v = c.limited ? L.upVerdict : L.sVerdict;
  return `<section class="gcard sg-ch" data-ch="${h(c.key)}">
    <div class="sg-ch-head"><h4>${h(sgCh(c.key))}</h4>${sgNext(c)}</div>
    ${liveHTML}
    <div class="sg-pity"><b>${h(c.pity)}</b><small>/${h(c.hard)}</small><span class="hint">${h(t('sg.maxLeft', c.maxLeft))}</span></div>
    ${meterHTML(c.pity, c.hard, `pity ${pityTone(c.pity, c.hard)}`)}
    <dl class="sg-stats">${rows.map(([k, val]) => `<div><dt>${h(k)}</dt><dd>${val}</dd></div>`).join('')}</dl>
    ${v ? `<p class="sg-luck ${h(v)}">${h(t(`sg.luck.${v}`))}</p>` : ''}
  </section>`;
}
function sgPlanner(view) {
  const lim = view.channels.filter((c) => c.limited && c.plan && c.pools.some((p) => p.state === 'live'));
  const any = view.channels.find((c) => c.plan);
  if (!any) return '';
  const p0 = any.plan; const tk = view.tickets || {};
  const polyPulls = Math.floor(p0.poly / 160);
  const rows = lim.map((c) => {
    const p = c.plan; const max = Math.max(p.toUp, p.have, 1);
    const pos = (x) => `${Math.min(100, Math.round((x / max) * 1000) / 10)}%`;
    const live = c.pools.filter((x) => x.state === 'live');
    const names = live.flatMap((x) => x.featured.map((f) => sgItem(f).name)).join(', ');
    const sLine = p.enoughS ? `<span class="state ok">${h(t('sg.enough'))}</span>` : `<span class="warn-txt">${h(t('sg.short', nf(p.shortS), nf(p.polyNeededS)))}</span>`;
    const upLine = p.enoughUp ? `<span class="state ok">${h(t('sg.enough'))}</span>` : `<span class="warn-txt">${h(t('sg.short', nf(p.short), nf(p.polyNeeded)))}</span>`;
    return `<div class="sg-plan-row">
      <h5>${h(sgCh(c.key))}${names ? ` <span class="hint">${h(names)}</span>` : ''}</h5>
      <div class="sg-track" role="img" aria-label="${h(t('sg.have', p.have))}">
        <span class="fill" style="width:${pos(p.have)}"></span>
        <span class="mark s" style="left:${pos(p.toS)}"><i>${h(t('sg.markS'))}</i></span>
        ${p.toUp !== p.toS ? `<span class="mark up" style="left:${pos(p.toUp)}"><i>${h(t('sg.markUp'))}</i></span>` : ''}
      </div>
      <ul class="dl-rows">
        <li><span>${h(t('sg.toS', p.toS))}</span>${sLine}</li>
        <li><span>${h(c.guaranteed ? t('sg.toUpSure', p.toUp) : t(c.kind === 'wengine' ? 'sg.toUpW' : 'sg.toUp', p.toUp))}</span>${upLine}</li>
      </ul></div>`;
  }).join('');
  return `<section class="gcard sg-plan">
    <div class="sg-have"><div><b>${h(nf(p0.have))}</b> <span>${h(t('sg.haveLab'))}</span></div>
      <span class="hint">${h(t('sg.haveFrom', nf(p0.tapes), nf(p0.poly), polyPulls))}</span>
      ${tk.monochrome ? `<label class="check"><input type="checkbox" id="sgMono" ${view.includeMono ? 'checked' : ''}> ${h(t('sg.mono', nf(tk.monochrome)))}</label>` : ''}</div>
    ${rows || `<p class="hint">${h(t('sg.noLive'))}</p>`}
    <p class="hint">${h(t('sg.planHint'))}</p></section>`;
}
const sgPrefs = () => ({ histView: 'grid', histSort: 'new', ...(S.store.settings?.signals || {}) });
function sgSetPref(patch) {
  S.store.settings = { ...S.store.settings, signals: { ...(S.store.settings?.signals || {}), ...patch } };
  window.zzz.setSettings({ settings: { signals: patch } });
}
const SG_SORTS = ['new', 'old', 'pityLow', 'pityHigh'];
function sgSorted(list, how) {
  const byTime = (a, b) => (b.time || 0) - (a.time || 0) || (b.sort || 0) - (a.sort || 0);
  const pity = (r, hi) => (r.pity == null ? (hi ? -1 : 1e9) : r.pity);
  const out = list.slice();
  if (how === 'old') out.sort((a, b) => byTime(b, a));
  else if (how === 'pityLow') out.sort((a, b) => pity(a, false) - pity(b, false) || byTime(a, b));
  else if (how === 'pityHigh') out.sort((a, b) => pity(b, true) - pity(a, true) || byTime(a, b));
  else out.sort(byTime);
  return out;
}
function sgHistory(view) {
  const withRecs = view.channels.filter((c) => c.records.length);
  if (!withRecs.length) return `<p class="hint">${h(t('sg.noRecs'))}</p>`;
  const tab = withRecs.some((c) => c.key === S.sgTab) ? S.sgTab : withRecs[0].key;
  S.sgTab = tab;
  const c = withRecs.find((x) => x.key === tab);
  const pref = sgPrefs();
  const grid = pref.histView !== 'list';
  const sort = SG_SORTS.includes(pref.histSort) ? pref.histSort : 'new';
  const markOf = (r) => (c.limited ? c.marks[r.sort] || null : null);
  const counts = { won: 0, lost: 0, sure: 0 };
  if (c.limited) for (const r of c.records) { const m = markOf(r); if (m) counts[m]++; }
  const filter = c.limited && ['won', 'lost', 'sure'].includes(S.sgFilter) ? S.sgFilter : 'all';
  const list = sgSorted(filter === 'all' ? c.records : c.records.filter((r) => markOf(r) === filter), sort);
  const step = grid ? 120 : 30;
  const shown = Math.max(step, S.sgShow || step);
  const markWord = (m) => t(`sg.tag.${m === 'lost' && c.kind === 'wengine' ? 'lostW' : m}`);
  const dateOf = (r) => (r.time ? new Date(r.time).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const tag = (r) => { const m = markOf(r); return m ? `<span class="sg-tag ${h(m)}">${h(markWord(m))}</span>` : ''; };
  const MARK_ICON = { won: '✓', lost: '✕', sure: '★' };
  let body;
  if (grid) {
    body = `<ol class="sgf-grid">${list.slice(0, shown).map((r) => {
      const f = sgFace(r);
      const m = markOf(r);
      const tone = pityTone(r.pity, c.hard) || 'none';
      const label = [f.name, `${t('sg.sh.pity')} ${r.pity ?? '?'}`, r.sort ? t('sg.pullNo', r.sort) : '', dateOf(r), m ? markWord(m) : ''].filter(Boolean).join(' · ');
      const canOpen = r.kind === 'agent' && S.agentsById.has(String(r.id));
      const inner = `${f.face ? `<img class="sgt-face ${r.kind}" src="${h(f.face)}" data-fallback="${h(f.fallback)}" alt="">` : '<span class="sgt-face noimg"></span>'}
        <b class="sgt-pity">${h(r.pity ?? '?')}</b>${m ? `<i class="sgt-mark ${h(m)}" aria-hidden="true">${MARK_ICON[m]}</i>` : ''}${r.sort ? `<span class="sgt-no">#${h(r.sort)}</span>` : ''}`;
      return `<li class="sgt ${h(tone)}" title="${h(label)}">${canOpen ? `<button type="button" class="sgt-in" data-sg-agent="${h(r.id)}" aria-label="${h(label)}">${inner}</button>` : `<div class="sgt-in" role="img" aria-label="${h(label)}">${inner}</div>`}</li>`;
    }).join('')}</ol>
    <p class="hint sg-legend">${h(t(c.limited ? 'sg.legend' : 'sg.legendNoUp'))}</p>`;
  } else {
    body = `<ol class="sg-list">${list.slice(0, shown).map((r) => {
      const it = sgItem(r);
      const owned = r.kind === 'agent' && S.builds.has(String(r.id));
      const act = r.kind === 'agent' && S.agentsById.has(String(r.id)) ? `<button type="button" class="linkish" data-sg-agent="${h(r.id)}">${h(owned ? t('sg.openBuild') : t('sg.openPlan'))}</button>` : '';
      return `<li class="sg-rec">${sgThumb(r)}
      <div class="nm"><b>${h(it.name)}</b><span class="hint">${h(r.ver || '')}${r.time ? ` · ${h(dateOf(r))}` : ''}${r.sort ? ` · #${h(r.sort)}` : ''}</span></div>
      <div class="sg-bar ${pityTone(r.pity, c.hard)}"><span style="width:${r.pity ? Math.min(100, Math.round((r.pity / c.hard) * 100)) : 0}%"></span><b>${h(r.pity ?? '?')}</b></div>
      <div class="sg-act">${tag(r)}${act}</div></li>`;
    }).join('')}</ol>`;
  }
  const chips = c.limited ? `<div class="sg-filter" role="group" aria-label="${h(t('sg.filterLabel'))}">${['all', 'won', 'lost', 'sure'].map((k) => `<button type="button" class="chip ${k === filter ? 'on' : ''} ${k}" aria-pressed="${k === filter}" data-sg-filter="${k}">${k === 'all' ? '' : `<i>${MARK_ICON[k]}</i>`}${h(t(`sg.f.${k}`))} <span class="cnt">${h(k === 'all' ? c.records.length : counts[k])}</span></button>`).join('')}</div>` : '';
  return `<div class="seg sg-tabs" role="tablist">${withRecs.map((x) => `<button type="button" role="tab" class="btn small ${x.key === tab ? 'primary' : ''}" aria-selected="${x.key === tab}" data-sg-tab="${h(x.key)}">${h(sgCh(x.key))} <span class="cnt">${h(x.records.length)}</span></button>`).join('')}</div>
    ${c.records.filter((r) => r.pity).length >= 2 ? `<figure class="lc" id="sgLuck" data-ch="${h(c.key)}">
      <figcaption><b>${h(t('lc.title'))}</b><span class="hint">${h(t('lc.sub'))}</span>
        <span class="lc-key"><span class="k lo">${h(t('lc.lo'))}</span><span class="k mid">${h(t('lc.mid'))}</span><span class="k hi">${h(t('lc.hi'))}</span><span class="k line you">${h(t('lc.you'))}</span><span class="k line game">${h(t('lc.game'))}</span>${c.limited ? `<span class="k mk won">${h(t('sg.f.won'))}</span><span class="k mk lost">${h(t('sg.f.lost'))}</span><span class="k mk sure">${h(t('sg.f.sure'))}</span>` : ''}</span></figcaption>
      <div class="lc-plot"></div><div class="lc-tip" hidden></div></figure>` : ''}
    <div class="sg-tools">
      <div class="seg" role="group" aria-label="${h(t('sg.viewLabel'))}">
        <button type="button" class="btn small ${grid ? 'primary' : ''}" aria-pressed="${grid}" data-sg-view="grid">${h(t('sg.viewGrid'))}</button>
        <button type="button" class="btn small ${grid ? '' : 'primary'}" aria-pressed="${!grid}" data-sg-view="list">${h(t('sg.viewList'))}</button>
      </div>
      <label class="sg-sort"><span>${h(t('sg.sortLabel'))}</span><select id="sgSort">${SG_SORTS.map((k) => `<option value="${k}" ${k === sort ? 'selected' : ''}>${h(t(`sg.sort.${k}`))}</option>`).join('')}</select></label>
      ${chips}
    </div>
    ${list.length ? body : `<p class="hint">${h(t('sg.noneMatch'))}</p>`}
    ${list.length > shown ? `<button type="button" class="btn small" id="sgMore">${h(t('sg.more', list.length - shown))}</button>` : ''}`;
}
function sgUpcoming(view) {
  const soon = view.channels.flatMap((c) => c.pools.filter((p) => p.state === 'soon').map((p) => ({ ...p, c })));
  if (!soon.length) return '';
  return `<h3 class="section-title">${h(t('sg.soon'))}</h3><div class="sg-soon">${soon.sort((a, b) => (a.startsIn || 0) - (b.startsIn || 0)).map((p) => `<div class="gcard sg-soon-card">
    <div class="sg-live">${p.featured.map((f) => sgThumb(f, 'sm')).join('')}<span>${h(p.featured.map((f) => sgItem(f).name).join(', '))}</span></div>
    <span class="hint">${h(sgCh(p.ch))} · ${p.startsIn != null ? h(t('sg.startsIn', relIn(Date.now() + p.startsIn))) : ''}</span></div>`).join('')}</div>`;
}
function renderSignals() {
  const P = S.signals || {};
  const view = P.view;
  const apk = !!window.__apk;
  const head = `<section class="cap-head"><div><h2>${h(t('sg.title'))}</h2><p class="cap-steps">${h(apk ? t('sg.stepsApk') : t('sg.steps'))}</p></div>
    <div class="row-btns">
      ${!apk && P.connected ? `<button class="btn" id="sgRefresh" ${P.busy ? 'disabled' : ''}>${h(P.busy ? t('dl.refreshing') : t('dl.refresh'))}</button>` : ''}
      ${view ? `<button class="btn primary" id="sgShare">${h(t('sg.share'))}</button>
      ${yearRecapYears(view).length ? `<button class="btn" id="sgYear">${h(t('yr.button'))}</button>` : ''}
      <button class="btn" data-sg-export="csv">${h(t('sg.csv'))}</button><button class="btn" data-sg-export="json">${h(t('sg.json'))}</button>` : ''}
      ${!apk && P.connected ? `<button class="btn ghost" id="sgOpen">${h(t('sg.open'))}</button>` : ''}
    </div></section>`;
  let body = '';
  if (!view) {
    if (apk) body = `<div class="notice dl-msg"><p>${h(t('sg.apkEmpty'))}</p><div><button class="btn primary" data-go="xfer">${h(t('xfer.fromPc'))}</button></div></div>`;
    else if (!P.connected) body = `<div class="notice dl-msg"><p>${h(t('sg.connect'))}</p><div><button class="btn primary" data-go="hoyo">${h(t('empty.hoyo'))}</button></div></div>`;
    else body = P.lastError ? `<p class="notice">${h(P.lastError.msg)}</p>` : `<p class="hint" style="margin-top:18px">${h(t('sg.loading'))}</p>`;
  } else {
    const tk = view.tickets || {};
    const wallet = ['polychrome', 'encrypted', 'master', 'boopon', 'monochrome'].filter((k) => tk[k] != null)
      .map((k) => `<div class="sg-tk"><b>${h(nf(tk[k]))}</b><span>${h(t(`sg.tk.${k}`))}</span></div>`).join('');
    const lim = view.channels.filter((c) => c.limited);
    const ups = lim.reduce((a, c) => a + (c.up || 0), 0);
    body = `${!P.connected && !apk ? `<p class="notice">${h(t('sg.offline'))}</p>` : ''}${P.lastError && P.connected ? `<p class="notice">${h(P.lastError.msg)}</p>` : ''}
      <div class="sg-top">
        <section class="gcard sg-totals"><div><b>${h(nf(view.totals?.pulls))}</b><span>${h(t('sg.totalPulls'))}</span></div>
          <div><b>${h(nf(view.totals?.s))}</b><span>${h(t('sg.totalS'))}</span></div><div><b>${h(nf(ups))}</b><span>${h(t('sg.totalUp'))}</span></div></section>
        <section class="gcard sg-wallet">${wallet}</section>
      </div>
      <h3 class="section-title">${h(t('sg.channels'))}</h3>
      <div class="sg-grid">${view.channels.filter((c) => c.total || c.records.length).map(sgChannelCard).join('')}</div>
      <h3 class="section-title">${h(t('sg.plan'))}</h3>${sgPlanner(view)}
      <h3 class="section-title">${h(t('sg.history'))}</h3><div class="sg-hist" id="sgHist">${sgHistory(view)}</div>
      ${sgUpcoming(view)}
      <p class="hint dl-foot">${h(t('sg.updated', ago(new Date(view.at).toISOString()), (view.channels || []).reduce((a, c) => a + c.records.length, 0)))} ${h(t('sg.lag'))}</p>`;
  }
  $('#main').innerHTML = head + body;
  $('#sgRefresh')?.addEventListener('click', async () => { S.signals = { ...S.signals, busy: true }; renderSignals(); S.signals = await window.zzz.signalsFetch(); if (S.view === 'signals') renderSignals(); });
  $('#sgOpen')?.addEventListener('click', () => window.zzz.signalsOpen());
  $('#sgShare')?.addEventListener('click', () => openSignalShare());
  $('#sgYear')?.addEventListener('click', () => openYearRecap());
  $('#main').querySelectorAll('[data-sg-export]').forEach((b) => b.addEventListener('click', async () => {
    try { const p = await window.zzz.signalsExport(b.dataset.sgExport); if (p) toast(t('sg.saved', p)); } catch (e) { toast(cleanErr(e), 'warn'); }
  }));
  $('#sgMono')?.addEventListener('change', async (e) => {
    S.store.settings = { ...S.store.settings, signals: { ...(S.store.settings?.signals || {}), includeMono: e.target.checked } };
    await window.zzz.setSettings({ settings: { signals: { includeMono: e.target.checked } } });
    S.signals = await window.zzz.signalsGet(); renderSignals();
  });
  bindSignalHistory();
  $('#main').querySelectorAll('[data-nav-to]').forEach((x) => x.addEventListener('click', () => { S.view = x.dataset.navTo; renderRoster(); render(); }));
}
// Luck chart: the pity of every S in the channel, oldest to newest, against your average and the game's.
function drawLuck() {
  const fig = $('#sgLuck'); const plot = fig?.querySelector('.lc-plot');
  const c = S.signals?.view?.channels.find((x) => x.key === fig?.dataset.ch);
  if (!fig || !plot || !c) return;
  const recs = c.records.filter((r) => r.pity).sort((a, b) => a.sort - b.sort);
  const W = Math.max(320, plot.clientWidth), H = 190, padL = 34, padR = 112, padT = 10, padB = 18;
  const n = recs.length, slot = (W - padL - padR) / n, bw = Math.max(2, Math.min(22, slot - 2)), r0 = Math.min(4, bw / 2);
  const y = (p) => padT + (1 - Math.min(p, c.hard) / c.hard) * H;
  const base = padT + H;
  const step = c.hard >= 90 ? 30 : 20;
  const ticks = []; for (let v = 0; v <= c.hard; v += step) ticks.push(v);
  const markOf = (r) => (c.limited ? c.marks[r.sort] || null : null);
  const bars = recs.map((r, i) => {
    const x = padL + i * slot + (slot - bw) / 2, yt = y(r.pity);
    const d = `M${x},${base}V${yt + r0}Q${x},${yt} ${x + r0},${yt}H${x + bw - r0}Q${x + bw},${yt} ${x + bw},${yt + r0}V${base}Z`;
    const m = markOf(r); const ms = Math.min(bw, 6);
    return `<path class="lc-bar ${pityTone(r.pity, c.hard)}" d="${d}"/>${m ? `<rect class="lc-mk ${m}" x="${x + (bw - ms) / 2}" y="${base + 5}" width="${ms}" height="${ms}" rx="1"/>` : ''}`;
  }).join('');
  const you = recs.reduce((a, r) => a + r.pity, 0) / n;
  const game = c.luck?.perSExpected;
  const lines = [['you', you, t('lc.youV', nf1(you))], game ? ['game', game, t('lc.gameV', nf1(game))] : null].filter(Boolean);
  if (lines.length === 2 && Math.abs(y(lines[0][1]) - y(lines[1][1])) < 15) { const up = y(lines[0][1]) < y(lines[1][1]) ? 0 : 1; lines[up].dy = -8; lines[1 - up].dy = 8; }
  const svg = `<svg width="${W}" height="${base + padB}" viewBox="0 0 ${W} ${base + padB}" role="img" aria-label="${h(t('lc.aria', n, nf1(you), game ? nf1(game) : '—'))}">
    ${ticks.map((v) => `<line class="lc-grid" x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}"/><text class="lc-ax" x="${padL - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
    ${bars}
    ${lines.map(([k, v, lab, ]) => `<line class="lc-line ${k}" x1="${padL}" x2="${W - padR + 6}" y1="${y(v)}" y2="${y(v)}"/>`).join('')}
    ${lines.map((l) => `<text class="lc-lab ${l[0]}" x="${W - padR + 12}" y="${y(l[1]) + 4 + (l.dy || 0)}">${h(l[2])}</text>`).join('')}
    ${recs.map((r, i) => `<rect class="lc-hit" data-i="${i}" x="${padL + i * slot}" y="${padT}" width="${slot}" height="${H + padB}"/>`).join('')}
  </svg>`;
  plot.innerHTML = svg;
  const tip = fig.querySelector('.lc-tip');
  const dateOf = (r) => (r.time ? new Date(r.time).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  plot.onmousemove = (e) => {
    const hit = e.target.closest('.lc-hit'); if (!hit) { tip.hidden = true; return; }
    const r = recs[Number(hit.dataset.i)]; const m = markOf(r);
    tip.innerHTML = `<b>${h(sgItem(r).name)}</b><span><b class="${pityTone(r.pity, c.hard)}">${h(r.pity)}</b> ${h(t('home.pulls'))}${m ? ` · ${h(t(`sg.tag.${m === 'lost' && c.kind === 'wengine' ? 'lostW' : m}`))}` : ''}</span><span class="hint">${h([dateOf(r), r.sort ? `#${r.sort}` : ''].filter(Boolean).join(' · '))}</span>`;
    tip.hidden = false;
    const fr = fig.getBoundingClientRect(), hr = hit.getBoundingClientRect();
    const x = Math.min(fr.width - tip.offsetWidth - 4, Math.max(4, hr.left - fr.left + hr.width / 2 - tip.offsetWidth / 2));
    tip.style.left = `${x}px`; tip.style.top = `${plot.offsetTop + y(r.pity) - tip.offsetHeight - 10}px`;
    plot.querySelectorAll('.lc-hit.on').forEach((x2) => x2.classList.remove('on')); hit.classList.add('on');
  };
  plot.onmouseleave = () => { tip.hidden = true; plot.querySelectorAll('.lc-hit.on').forEach((x2) => x2.classList.remove('on')); };
}
let luckResize = null;
window.addEventListener('resize', () => { clearTimeout(luckResize); luckResize = setTimeout(drawLuck, 120); });
function bindSignalHistory() {
  const box = $('#sgHist'); if (!box) return;
  drawLuck();
  const redraw = () => { box.innerHTML = sgHistory(S.signals.view); bindSignalHistory(); };
  box.querySelectorAll('[data-sg-tab]').forEach((b) => b.addEventListener('click', () => { S.sgTab = b.dataset.sgTab; S.sgShow = 0; S.sgFilter = 'all'; redraw(); }));
  box.querySelectorAll('[data-sg-view]').forEach((b) => b.addEventListener('click', () => { S.sgShow = 0; sgSetPref({ histView: b.dataset.sgView }); redraw(); }));
  box.querySelector('#sgSort')?.addEventListener('change', (e) => { sgSetPref({ histSort: e.target.value }); redraw(); });
  box.querySelectorAll('[data-sg-filter]').forEach((b) => b.addEventListener('click', () => { S.sgFilter = b.dataset.sgFilter; S.sgShow = 0; redraw(); }));
  $('#sgMore')?.addEventListener('click', () => { S.sgShow = (S.sgShow || (sgPrefs().histView === 'list' ? 30 : 120)) + (sgPrefs().histView === 'list' ? 60 : 120); redraw(); });
  box.querySelectorAll('[data-sg-agent]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.sgAgent;
    if (S.builds.has(id)) { S.selected = id; S.view = 'build'; } else { S.planSel = id; S.view = 'newagents'; }
    renderRoster(); render();
  }));
}

// share card: pulls, S-Ranks, luck and the latest S-Ranks of one channel or all of them
// ------------------------------------------------------------ year summary ("your year in Signals")
function yearRecs(view) {
  return view.channels.flatMap((c) => c.records.filter((r) => r.time).map((r) => ({ ...r, mark: c.limited ? c.marks[r.sort] || null : null, hard: c.hard, wengine: c.kind === 'wengine' })));
}
function yearRecapYears(view) {
  return [...new Set(yearRecs(view).map((r) => new Date(r.time).getFullYear()))].sort((a, b) => b - a);
}
function yearRecapData(view, year) {
  const recs = yearRecs(view).filter((r) => new Date(r.time).getFullYear() === year).sort((a, b) => a.time - b.time);
  const withPity = recs.filter((r) => r.pity);
  const pulls = withPity.reduce((a, r) => a + r.pity, 0);
  const fast = withPity.reduce((a, r) => (!a || r.pity < a.pity ? r : a), null);
  const slow = withPity.reduce((a, r) => (!a || r.pity > a.pity ? r : a), null);
  const marked = recs.filter((r) => r.mark);
  const won = marked.filter((r) => r.mark === 'won').length, lost = marked.filter((r) => r.mark === 'lost').length;
  const expected = marked.filter((r) => r.mark !== 'sure').reduce((a, r) => a + (r.wengine ? 0.75 : 0.5), 0);
  const months = Array.from({ length: 12 }, (_, m) => recs.filter((r) => new Date(r.time).getMonth() === m).length);
  const best = months.indexOf(Math.max(...months));
  const byCh = {}; for (const r of withPity) byCh[r.ch] = (byCh[r.ch] || 0) + r.pity;
  const favCh = Object.entries(byCh).sort((a, b) => b[1] - a[1])[0] || null;
  return { year, recs, pulls, fast, slow, marked, won, lost, expected, months, best, favCh };
}
const yrFace = (r, cls = '') => { const f = sgFace(r); return f.face ? `<img class="${cls} ${r.kind}" src="${h(f.face)}" data-fallback="${h(f.fallback)}" alt="">` : `<span class="${cls} noimg"></span>`; };
function yearSlides(d) {
  const who = S.signals?.player?.nickname || S.store.player?.name || '';
  const foot = `<div class="yr-foot"><span>ZZZ - Proxy Desk</span><span>${h(t('yr.footYear', d.year))}</span></div>`;
  const monthName = (m, style = 'long') => new Date(d.year, m, 1).toLocaleDateString(loc(), { month: style });
  const slides = [];
  slides.push(`<div class="yr-slide yr-cover"><div class="yr-mosaic">${d.recs.slice(-24).map((r) => yrFace(r, 'yr-m')).join('')}</div>
    <p class="yr-kick"><b>${h(t('yr.kicker'))}</b>${who ? `<span>${h(who)}</span>` : ''}</p>
    <h3 class="yr-title"><small>${h(t('yr.your'))}</small><b>${h(d.year)}</b><small>${h(t('yr.inSignals'))}</small></h3>
    <div class="yr-big"><div><b>${h(nf(d.recs.length))}</b><span>${h(t('yr.sCount'))}</span></div><div><b>${h(nf(d.pulls))}</b><span>${h(t('yr.pulls'))}</span></div></div>${foot}</div>`);
  if (d.fast && d.slow && d.fast !== d.slow) {
    const card = (r, k) => `<div class="yr-ext ${pityTone(r.pity, r.hard)}">${yrFace(r, 'yr-ext-face')}<div><p>${h(t(k))}</p><b class="yr-ext-name">${h(sgItem(r).name)}</b>
      <span class="yr-ext-pity"><b>${h(r.pity)}</b> ${h(t('home.pulls'))}</span><span class="hint">${h(sgCh(r.ch))} · ${h(new Date(r.time).toLocaleDateString(loc(), { day: 'numeric', month: 'long' }))}</span></div></div>`;
    slides.push(`<div class="yr-slide yr-two"><p class="yr-kick"><b>${h(t('yr.extremes'))}</b></p>${card(d.fast, 'yr.fast')}${card(d.slow, 'yr.slow')}${foot}</div>`);
  }
  const fifty = d.won + d.lost;
  if (fifty) {
    const rate = Math.round((d.won / fifty) * 100);
    const v = d.won > d.expected + 0.5 ? 'good' : d.won < d.expected - 0.5 ? 'bad' : 'avg';
    slides.push(`<div class="yr-slide yr-fifty"><p class="yr-kick"><b>${h(t('yr.fifty'))}</b></p>
      <div class="yr-rate ${v}"><b>${h(rate)}</b><span>%</span></div>
      <p class="yr-line">${h(t('yr.wonOf', d.won, fifty))}</p>
      <ol class="yr-strip">${d.marked.map((r) => `<li class="${h(r.mark)}" title="${h(sgItem(r).name)}">${r.mark === 'won' ? '✓' : r.mark === 'lost' ? '✕' : '★'}</li>`).join('')}</ol>
      <p class="yr-verdict ${v}">${h(t(`yr.v.${v}`, nf1(d.expected)))}</p>${foot}</div>`);
  }
  const maxM = Math.max(1, ...d.months);
  slides.push(`<div class="yr-slide yr-months"><p class="yr-kick"><b>${h(t('yr.months'))}</b></p>
    <div class="yr-bars">${d.months.map((n, m) => `<div class="yr-bar ${m === d.best && n ? 'best' : ''}"><span class="n">${n || ''}</span><div class="col"><i style="height:${Math.max(n ? 4 : 1, Math.round((n / maxM) * 100))}%"></i></div><span class="m">${h(monthName(m, 'short').replace('.', ''))}</span></div>`).join('')}</div>
    <p class="yr-line">${h(t('yr.bestMonth', monthName(d.best), d.months[d.best]))}</p>
    ${d.favCh ? `<p class="yr-line">${h(t('yr.favCh', sgCh(d.favCh[0]), nf(d.favCh[1])))}</p>` : ''}${foot}</div>`);
  const shown = d.recs.slice(-30).reverse();
  slides.push(`<div class="yr-slide yr-coll"><p class="yr-kick"><b>${h(t('yr.collection', d.year))}</b></p>
    <ol class="yr-faces">${shown.map((r) => `<li class="${pityTone(r.pity, r.hard)}">${yrFace(r, 'yr-f')}<b>${h(r.pity ?? '?')}</b></li>`).join('')}</ol>
    ${d.recs.length > shown.length ? `<p class="yr-line">${h(t('yr.more', d.recs.length - shown.length))}</p>` : ''}${foot}</div>`);
  return slides;
}
async function openYearRecap(opener = document.activeElement) {
  const view = S.signals?.view; if (!view) return;
  const years = yearRecapYears(view); if (!years.length) return;
  const apk = !!window.__apk;
  const st = { year: years[0], i: 0, slides: [] };
  let modal = $('#yrModal');
  if (!modal) { modal = document.createElement('div'); modal.id = 'yrModal'; modal.className = 'modal'; document.body.appendChild(modal); }
  modal.hidden = false;
  modal.innerHTML = `<div class="modal-inner yr-inner" role="dialog" aria-modal="true" aria-label="${h(t('yr.title'))}">
    <div class="yr-opts">${years.length > 1 ? `<div class="seg" role="group" aria-label="${h(t('yr.year'))}">${years.map((y) => `<button type="button" class="btn small" data-yr="${y}">${y}</button>`).join('')}</div>` : ''}</div>
    <div class="yr-stage"><button type="button" class="yr-nav prev" aria-label="${h(t('yr.prev'))}">‹</button><div id="yrSlide" aria-live="polite"></div><button type="button" class="yr-nav next" aria-label="${h(t('yr.next'))}">›</button></div>
    <div class="yr-dots"></div>
    <div class="modal-actions">
      <button class="btn primary" id="yrSave">${h(apk ? t('sg.sh.send') : t('yr.save'))}</button>
      ${apk ? '' : `<button class="btn" id="yrSaveAll">${h(t('yr.saveAll'))}</button><button class="btn" id="yrCopy">${h(t('share.copy'))}</button>`}
      <button class="btn ghost" id="yrClose">${h(t('share.close'))}</button></div></div>`;
  const settle = async () => {
    await imgsReady($('#yrSlide'));
    await document.fonts.ready;
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  };
  // Slides are drawn at 540×675 and scaled down to fit small windows and phones.
  const fit = () => {
    const narrow = window.matchMedia('(max-width: 620px)').matches;
    const w = window.innerWidth - (narrow ? 24 : 150), hgt = window.innerHeight - (narrow ? 230 : 170);
    $('#yrSlide').style.zoom = String(Math.min(1, w / 540, hgt / 675));
  };
  const show = async (i) => {
    st.i = Math.max(0, Math.min(st.slides.length - 1, i));
    $('#yrSlide').innerHTML = st.slides[st.i];
    fit();
    modal.querySelector('.yr-dots').innerHTML = st.slides.map((_, k) => `<button type="button" class="${k === st.i ? 'on' : ''}" data-yr-i="${k}" aria-label="${h(t('yr.slideN', k + 1, st.slides.length))}" aria-current="${k === st.i}"></button>`).join('');
    modal.querySelector('.prev').disabled = st.i === 0; modal.querySelector('.next').disabled = st.i === st.slides.length - 1;
    modal.querySelectorAll('[data-yr]').forEach((b) => { const on = Number(b.dataset.yr) === st.year; b.classList.toggle('primary', on); b.setAttribute('aria-pressed', String(on)); });
    await settle();
  };
  const load = async (year) => { st.year = year; st.slides = yearSlides(yearRecapData(view, year)); await show(0); };
  const capture = async () => { const r = $('#yrSlide').firstElementChild.getBoundingClientRect(); return window.zzz.shareCapture({ x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }); };
  const name = (k) => `ZZZ-${t('yr.file')}-${st.year}-${k + 1}`;
  await load(st.year);
  modal.querySelector('.prev').addEventListener('click', () => show(st.i - 1));
  modal.querySelector('.next').addEventListener('click', () => show(st.i + 1));
  modal.querySelector('.yr-dots').addEventListener('click', (e) => { const b = e.target.closest('[data-yr-i]'); if (b) show(Number(b.dataset.yrI)); });
  modal.querySelectorAll('[data-yr]').forEach((b) => b.addEventListener('click', () => load(Number(b.dataset.yr))));
  $('#yrSave').addEventListener('click', async () => { try { const p = await window.zzz.shareSave(await capture(), name(st.i)); if (p && !apk) toast(t('share.saved', p)); } catch (e) { toast(cleanErr(e), 'warn'); } });
  $('#yrCopy')?.addEventListener('click', async () => { await window.zzz.shareCopy(await capture()); toast(t('share.copied')); });
  $('#yrSaveAll')?.addEventListener('click', async () => {
    const keep = st.i; const items = [];
    for (let k = 0; k < st.slides.length; k++) { await show(k); items.push({ dataUrl: await capture(), name: name(k) }); }
    await show(keep);
    try { const dir = await window.zzz.shareSaveMany(items); if (dir) toast(t('yr.savedAll', items.length, dir)); } catch (e) { toast(cleanErr(e), 'warn'); }
  });
  const close = () => { modal.hidden = true; document.removeEventListener('keydown', key); window.removeEventListener('resize', fit); opener?.focus?.(); };
  const key = (e) => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') show(st.i + 1); else if (e.key === 'ArrowLeft') show(st.i - 1); };
  window.addEventListener('resize', fit);
  document.addEventListener('keydown', key);
  modal.onclick = (e) => { if (e.target === modal) close(); };
  $('#yrClose').addEventListener('click', close);
  $('#yrSave').focus();
}
const maskUid = (uid) => (uid && uid.length > 6 ? `${uid.slice(0, 3)}${'•'.repeat(uid.length - 6)}${uid.slice(-3)}` : uid || '');
function signalCardHTML(view, ch, showUid) {
  const P = S.signals || {};
  const player = P.player || S.signalsPlayer || null;
  const chans = view.channels.filter((c) => c.total || c.records.length);
  const one = ch !== 'all' ? chans.find((c) => c.key === ch) : null;
  const pulls = one ? one.total : view.totals?.pulls; const sCount = one ? one.s : view.totals?.s;
  const recs = (one ? one.records : view.latest).slice(0, 8);
  const lines = (one ? [one] : chans).map((c) => `<tr><th>${h(sgCh(c.key))}</th><td>${h(nf(c.total))}</td><td>${h(nf(c.s))}</td>
    <td>${c.limited ? h(nf1(c.luck.perUp)) : h(nf1(c.luck.perS))}</td><td>${c.limited && c.luck.winRate != null ? `${h(c.luck.winRate)} %` : '—'}</td><td>${h(c.pity)}/${h(c.hard)}</td></tr>`).join('');
  const verdictOf = (c) => (c.limited ? c.luck.upVerdict : c.luck.sVerdict);
  const v = one ? verdictOf(one) : verdictOf(chans.find((c) => c.key === 'CHARACTER_UP') || chans[0] || { luck: {} });
  const markOf = (r) => { const c = view.channels.find((x) => x.key === r.ch); return c?.limited ? c.marks[r.sort] : null; };
  return `<div class="sgc-head"><div><span class="sgc-brand">Proxy Desk · ${h(t('sg.title'))}</span>
      <h3>${h(player?.nickname || t('sg.sh.me'))}</h3>${showUid && player?.uid ? `<span class="hint">UID ${h(player.uid)}</span>` : player?.uid ? `<span class="hint">UID ${h(maskUid(player.uid))}</span>` : ''}</div>
      <div class="sgc-big"><div><b>${h(nf(pulls))}</b><span>${h(t('sg.sh.pulls'))}</span></div><div><b>${h(nf(sCount))}</b><span>${h(t('sg.totalS'))}</span></div></div></div>
    <p class="sgc-ch">${h(one ? sgCh(one.key) : t('sg.sh.all'))}${v ? ` · <span class="sg-luck ${h(v)}">${h(t(`sg.luck.${v}`))}</span>` : ''}</p>
    <table class="sgc-table"><tr><th></th><td>${h(t('sg.pulls'))}</td><td>S</td><td>${h(t('sg.sh.avg'))}</td><td>${h(t('sg.sh.won'))}</td><td>${h(t('sg.sh.pity'))}</td></tr>${lines}</table>
    <div class="sgc-last"><span class="hint">${h(t('sg.sh.last'))}</span><div>${recs.map((r) => { const m = markOf(r); return `<div class="sgc-rec">${sgThumb(r)}<b class="${h(pityTone(r.pity, G_HARD[r.ch] || 90))}">${h(r.pity ?? '?')}</b>${m ? `<i class="sg-tag ${h(m)}">${h(m === 'lost' ? '✕' : 'UP')}</i>` : ''}</div>`; }).join('')}</div></div>
    <div class="sgc-foot"><span>${h(t('sg.sh.from'))}</span><span>${h(new Date(view.at).toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' }))}</span></div>`;
}
const G_HARD = { CHARACTER_UP: 90, CHARACTER_RETURN: 90, PERMANENT: 90, WEAPON_UP: 80, WEAPON_RETURN: 80, BANGBOO: 80 };
const ELEMENT_COLOR = { Physical: '#f5c53d', Fire: '#ff5a2b', Ice: '#7fe3f0', Electric: '#3aa8ff', Ether: '#ff4f8b', Frost: '#a9e4ff', Wind: '#47e0a1', Auric_Ink: '#ffcf5c', 'Auric Ink': '#ffcf5c', HonedEdge: '#e8d39a', Lumen: '#fff0a8' };
/** Full-body art (agents), the W-Engine picture or the Bangboo, for big displays. */
function bigArt(r) {
  if (r.kind === 'agent') { const a = S.agentsById.get(String(r.id)); return { src: a?.icon ? img(a.icon) : /^\d{3,6}$/.test(String(r.id)) ? FACE_URL(r.id) : r.icon || '', full: !!a?.icon, color: ELEMENT_COLOR[a?.element] || '' }; }
  if (r.kind === 'wengine') { const w = S.wById.get(String(r.id)); return { src: w?.icon ? img(w.icon) : r.icon || '', full: false, color: '' }; }
  return { src: sgItem(r).src || '', full: false, color: '' };
}

// ------------------------------------------------------------ new S-Rank: full-screen moment
// The main process sends each S-Rank a read found; the window plays them one by one when it is visible.
const NSX = { queue: [], open: false, done: 0, total: 0 };
function queueNewS(list) {
  if (!Array.isArray(list) || !list.length || S.store.settings?.signals?.animateNew === false) return;
  if (!NSX.open && !NSX.queue.length) { NSX.done = 0; NSX.total = 0; }
  NSX.queue.push(...list); NSX.total += list.length;
  maybePlayNewS();
}
function maybePlayNewS() { if (!NSX.open && NSX.queue.length && !document.hidden) playNewS(NSX.queue.shift()); }
document.addEventListener('visibilitychange', maybePlayNewS);
function playNewS(r) {
  NSX.open = true; NSX.done++;
  const it = sgItem(r); const art = bigArt(r);
  const hard = G_HARD[r.ch] || 90; const tone = pityTone(r.pity, hard);
  const stamp = r.mark === 'won' ? ['won', '✓', t('nsx.won')] : r.mark === 'lost' ? ['lost', '✕', t('nsx.lost')] : r.mark === 'sure' ? ['sure', '★', t('nsx.sure')] : null;
  const opener = document.activeElement;
  const el = document.createElement('div');
  el.className = `nsx k-${h(r.kind || 'agent')}${art.full ? ' full' : ''}`;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('sg.n.title', it.name));
  if (art.color) el.style.setProperty('--el', art.color);
  el.innerHTML = `<div class="nsx-burst"></div><div class="nsx-slash a"></div><div class="nsx-slash b"></div>
    <div class="nsx-rar" aria-hidden="true">S</div>
    ${art.src ? `<img class="nsx-art" src="${h(art.src)}" alt="">` : ''}
    <div class="nsx-txt">
      <p class="nsx-kicker"><b>${h(t('nsx.kicker'))}</b> <span>${h(sgCh(r.ch))}</span></p>
      <h2 class="nsx-name">${h(it.name)}</h2>
      <div class="nsx-meta"><span class="nsx-pity ${h(tone)}"><b>${h(r.pity ?? '?')}</b>${h(t('nsx.pulls'))}</span>
        ${stamp ? `<span class="nsx-stamp ${stamp[0]}"><i aria-hidden="true">${stamp[1]}</i>${h(stamp[2])}</span>` : ''}</div>
    </div>
    <button type="button" class="nsx-close">${h(NSX.done < NSX.total ? t('nsx.next', NSX.total - NSX.done) : t('nsx.close'))}</button>`;
  document.body.appendChild(el);
  el.querySelector('.nsx-art')?.addEventListener('error', (e) => e.target.remove());
  let timer = null;
  const close = () => {
    if (!el.isConnected) return;
    clearTimeout(timer); document.removeEventListener('keydown', key);
    el.classList.add('out');
    setTimeout(() => { el.remove(); NSX.open = false; if (NSX.queue.length) maybePlayNewS(); else opener?.focus?.(); }, 220);
  };
  const key = (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(); } };
  document.addEventListener('keydown', key);
  el.addEventListener('click', close);
  el.querySelector('.nsx-close').focus({ preventScroll: true });
  timer = setTimeout(close, 7000);
}
async function openSignalShare(opener = document.activeElement) {
  const view = S.signals?.view; if (!view) return;
  const chans = view.channels.filter((c) => c.total || c.records.length);
  S.sgShare = { ch: 'all', uid: !!S.store.settings?.signals?.showUid, ...(S.sgShare || {}) };
  let modal = $('#sgShareModal');
  if (!modal) { modal = document.createElement('div'); modal.id = 'sgShareModal'; modal.className = 'modal'; document.body.appendChild(modal); }
  const apk = !!window.__apk;
  modal.hidden = false;
  modal.innerHTML = `<div class="modal-inner" role="dialog" aria-modal="true" aria-label="${h(t('sg.sh.title'))}">
    <div class="sgc-opts"><label>${h(t('sg.sh.channel'))} <select id="sgcCh"><option value="all">${h(t('sg.sh.all'))}</option>${chans.map((c) => `<option value="${h(c.key)}" ${S.sgShare.ch === c.key ? 'selected' : ''}>${h(sgCh(c.key))}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" id="sgcUid" ${S.sgShare.uid ? 'checked' : ''}> ${h(t('sg.sh.uid'))}</label></div>
    <div id="sgCard" class="sg-card"></div>
    <div class="modal-actions">
      <button class="btn primary" id="sgcSave">${h(apk ? t('sg.sh.send') : t('share.save'))}</button>
      ${apk ? '' : `<button class="btn" id="sgcCopy">${h(t('share.copy'))}</button>`}
      <button class="btn ghost" id="sgcClose">${h(t('share.close'))}</button></div></div>`;
  let shot = null;
  const draw = async () => {
    shot = null;
    $('#sgCard').innerHTML = signalCardHTML(view, S.sgShare.ch, S.sgShare.uid);
    // Faces come from HoYoLAB: wait for them, but never more than a few seconds.
    await imgsReady($('#sgCard'));
    await document.fonts.ready;
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  };
  const capture = async () => {
    if (shot) return shot;
    const r = $('#sgCard').getBoundingClientRect();
    shot = await window.zzz.shareCapture({ x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) });
    return shot;
  };
  await draw();
  $('#sgcCh').addEventListener('change', async (e) => { S.sgShare.ch = e.target.value; await draw(); });
  $('#sgcUid').addEventListener('change', async (e) => { S.sgShare.uid = e.target.checked; window.zzz.setSettings({ settings: { signals: { showUid: e.target.checked } } }); await draw(); });
  const name = () => `ZZZ-senales-${S.sgShare.ch === 'all' ? 'todo' : S.sgShare.ch.toLowerCase()}`;
  $('#sgcSave').addEventListener('click', async () => { try { const p = await window.zzz.shareSave(await capture(), name()); if (p && !apk) toast(t('share.saved', p)); } catch (e) { toast(cleanErr(e), 'warn'); } });
  $('#sgcCopy')?.addEventListener('click', async () => { await window.zzz.shareCopy(await capture()); toast(t('share.copied')); });
  const close = () => { modal.hidden = true; document.removeEventListener('keydown', esc); opener?.focus?.(); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc);
  modal.onclick = (e) => { if (e.target === modal) close(); };
  $('#sgcClose').addEventListener('click', close);
  $('#sgcSave').focus();
}

// ------------------------------------------------------------ why a disc got its rating
const DISC_GRADE = { VH: 'X', PHT: 'S+', SSS: 'S', SS: 'A+', S: 'A', A: 'B', B: 'C', C: 'D', D: 'E', F: 'F' };
function bonusName(label) {
  if (/^All Good/i.test(label)) return t('dx.bAllGood');
  if (/^Upgrade Rolls/i.test(label)) return t('dx.bRolls');
  if (/God ?Roll/i.test(label)) return t('dx.bGod');
  if (/Secondary/i.test(label)) return t('dx.bSecondary');
  return label;
}
function openWhy(agentId, slot, opener) {
  const b = S.builds.get(agentId); const r = b?.result; const ds = r?.discScores?.[slot]; const disc = r?.discs?.[slot];
  if (!ds?.breakdown || !disc) return;
  const up = (r.upgrades || []).find((u) => u.slot === slot);
  const subRows = []; const bonusRows = [];
  for (const d of ds.breakdown.details || []) {
    const m = String(d.stat).match(/^([A-Za-z_%]+) \((?:×([\d.]+)|(wasted))\)$/);
    if (m) {
      const code = m[1]; const w = m[3] ? 0 : Number(m[2]);
      subRows.push(`<tr class="${w ? '' : 'dead'}"><th>${h(STAT[code] || code)}${d.rolls > 1 ? ` <span class="rolls">+${h(d.rolls - 1)}</span>` : ''}</th><td>${h(fmt(code, d.value))}</td><td>${w ? `×${h(w)}` : `<span class="hint">${h(t('dx.useless'))}</span>`}</td><td>${h(Math.round(d.points * 10) / 10)}</td></tr>`);
    } else if (!/^Normalized/i.test(d.stat) && d.points) {
      bonusRows.push(`<tr><th>${h(bonusName(d.stat))}</th><td></td><td></td><td>+${h(Math.round(d.points * 10) / 10)}</td></tr>`);
    }
  }
  const pts = ds.score;
  const th = (S.C?.DISC_RATING_THRESHOLDS || []).map((x) => ({ grade: DISC_GRADE[x.grade] || x.grade, min: x.minPoints })).sort((a, b) => a.min - b.min);
  const next = th.find((x) => x.min > pts);
  const mainOk = up ? up.mainOk : true;
  let modal = $('#whyModal');
  if (!modal) { modal = document.createElement('div'); modal.id = 'whyModal'; modal.className = 'modal'; document.body.appendChild(modal); }
  modal.hidden = false;
  modal.innerHTML = `<div class="modal-inner why-inner" role="dialog" aria-modal="true" aria-labelledby="whyTitle">
    <h3 id="whyTitle">${h(t('dx.title', slotN(slot)))}</h3>
    <div class="why-head">${chip(ds.rating)} <b>${h(Math.round(pts * 10) / 10)} pts</b> <span class="hint">${setLabelHTML(disc.set)}</span></div>
    <p class="${mainOk ? '' : 'warn-txt'}">${h(STAT[disc.mainStat.type] || disc.mainStat.type)}: ${h(t('dx.main', mainOk))}</p>
    <table class="stats why-table"><tr><th>${h(t('dx.sub'))}</th><td class="hint"></td><td class="hint">${h(t('dx.weight'))}</td><td class="hint">${h(t('dx.adds'))}</td></tr>${subRows.join('')}${bonusRows.join('')}</table>
    <p>${h(next ? t('dx.next', next.grade, Math.round((next.min - pts) * 10) / 10) : t('dx.top'))}</p>
    <div class="modal-actions"><button class="btn" id="whyClose">${h(t('dx.close'))}</button></div></div>`;
  const close = () => { modal.hidden = true; opener?.focus(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); }, { once: true });
  $('#whyClose').addEventListener('click', close);
  $('#whyClose').focus();
}

// ------------------------------------------------------------ Shiyu Defense / Deadly Assault
function teamHTML(team) {
  const scoreOf = (id) => { const b = S.builds.get(id); const c = b?.result?.composite; return c && c.rating?.grade !== 'INCOMPLETE' ? c.score : null; };
  let weakest = null;
  for (const a of team.agents) { const s = scoreOf(a.id); if (s != null && (!weakest || s < weakest.score)) weakest = { id: a.id, score: s }; }
  const withBuilds = team.agents.filter((a) => scoreOf(a.id) != null).length;
  const ag = team.agents.map((a) => {
    const info = S.agentsById.get(a.id); const b = S.builds.get(a.id); const c = b?.result?.composite;
    const weak = weakest && weakest.id === a.id && withBuilds > 1;
    return `<button type="button" class="ch-agent ${weak ? 'weak' : ''}" data-open-agent="${h(a.id)}" ${b ? '' : 'disabled'}>
      ${info?.icon ? `<img src="${h(img(info.icon))}" alt="">` : '<span class="noimg"></span>'}
      <span class="nm">${h(info?.name || t('agent.n', a.id))}</span>
      <span class="sc">${c && c.rating?.grade !== 'INCOMPLETE' ? `${h(c.score)} ${chip(c.rating)}` : `<span class="hint">${h(b ? t('roster.incomplete') : t('ch.noBuild'))}</span>`}</span></button>`;
  }).join('');
  const weakNote = weakest && withBuilds > 1 ? `<p class="hint">${h(t('ch.weakest', S.agentsById.get(weakest.id)?.name || weakest.id))}</p>` : '';
  return `<div class="ch-team">${ag}</div>${weakNote}`;
}
function fmtDuration(sec) { if (sec == null) return ''; const m = Math.floor(sec / 60), s = sec % 60; return `${m}:${String(s).padStart(2, '0')}`; }
function challengeSection(kind, data, err) {
  const title = kind === 'shiyu' ? t('ch.shiyu') : t('ch.assault');
  if (err) return `<section class="ch-sec"><h3 class="section-title">${h(title)}</h3><p class="notice">${h(err)}</p></section>`;
  if (!data || !data.hasData) return `<section class="ch-sec"><h3 class="section-title">${h(title)}</h3><p class="hint">${h(t('ch.noData'))}</p></section>`;
  const period = data.start && data.end ? `${new Date(data.start).toLocaleDateString(loc(), { day: 'numeric', month: 'short', timeZone: 'UTC' })} – ${new Date(data.end).toLocaleDateString(loc(), { day: 'numeric', month: 'short', timeZone: 'UTC' })}` : '';
  const sm = data.summary || {};
  let head = '';
  if (kind === 'assault') head = `<div class="ch-sum"><b>${h(sm.score ?? '—')}</b><span>${h(t('ch.points'))}</span><b>${h(sm.star ?? '—')}★</b>${sm.rankPercent ? `<span>${h(t('ch.top', sm.rankPercent))}</span>` : ''}</div>`;
  else if (data.version === 'v1') head = `<div class="ch-sum">${sm.maxFloor ? `<b>${h(t('ch.floor', sm.maxFloor))}</b>` : ''}${Object.entries(sm.ratings || {}).map(([r, n]) => `<span>${h(r)} ×${h(n)}</span>`).join('')}</div>`;
  else head = `<div class="ch-sum">${sm.rating ? `<b class="rk">${h(sm.rating)}</b>` : ''}${sm.score != null ? `<b>${h(sm.score)}</b><span>${h(t('ch.points'))}${sm.maxScore ? ` / ${h(sm.maxScore)}` : ''}</span>` : ''}${sm.rankPercent ? `<span>${h(t('ch.top', sm.rankPercent))}</span>` : ''}</div>`;
  const teams = data.teams.map((tm) => {
    let label = '';
    if (tm.group === 'assault') label = `${h(tm.boss || '')} <span class="hint">${h(tm.score ?? '')} ${h(t('ch.points'))} · ${'★'.repeat(tm.star || 0)}${'☆'.repeat(Math.max(0, (tm.totalStar || 3) - (tm.star || 0)))}</span>`;
    else if (tm.group === 'fifth') label = `${h(t('ch.fifth', tm.room))} <span class="hint">${tm.rating ? h(tm.rating) : ''}${tm.score != null ? ` · ${h(tm.score)}${tm.maxScore ? `/${h(tm.maxScore)}` : ''}` : ''}${tm.time ? ` · ${h(fmtDuration(tm.time))}` : ''}</span>`;
    else if (tm.group === 'fourth') label = `${h(t('ch.fourth', tm.room))} <span class="hint">${tm.rating ? h(tm.rating) : ''}${tm.time ? ` · ${h(fmtDuration(tm.time))}` : ''}</span>`;
    else label = `${h(t('ch.floorNode', tm.floor, tm.node))} <span class="hint">${tm.rating ? h(tm.rating) : ''}${tm.time ? ` · ${h(fmtDuration(tm.time))}` : ''}</span>`;
    return `<div class="gcard ch-card"><h4>${label}</h4>${teamHTML(tm)}</div>`;
  }).join('');
  return `<section class="ch-sec"><div class="ch-head"><h3 class="section-title">${h(title)}</h3><span class="hint">${h(period)}</span></div>${head}<div class="ch-grid">${teams}</div></section>`;
}
async function renderChallenges({ force = false } = {}) {
  const prev = !!S.chPrev;
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(t('ch.title'))}</h2><p class="cap-steps">${h(t('ch.steps'))}</p></div>
    <div class="row-btns"><div class="seg"><button class="btn small ${prev ? '' : 'primary'}" data-period="cur">${h(t('ch.current'))}</button><button class="btn small ${prev ? 'primary' : ''}" data-period="prev">${h(t('ch.previous'))}</button></div>
    <button class="btn small" id="chRefresh">${h(t('dl.refresh'))}</button></div></section><div id="chBody"><p class="hint" style="margin-top:18px">${h(t('dl.refreshing'))}</p></div>`;
  $('#main').querySelectorAll('[data-period]').forEach((b) => b.addEventListener('click', () => { S.chPrev = b.dataset.period === 'prev'; renderChallenges(); }));
  $('#chRefresh').addEventListener('click', () => renderChallenges({ force: true }));
  let d;
  try { d = await window.zzz.getChallenges({ previous: prev, force }); } catch (e) { d = { errors: { all: cleanErr(e) } }; }
  if (S.view !== 'challenges') return;
  const body = $('#chBody'); if (!body) return;
  if (d.errors?.all) { body.innerHTML = `<p class="notice">${h(d.errors.all)}</p>`; return; }
  body.innerHTML = challengeSection('shiyu', d.shiyu, d.errors?.shiyu) + challengeSection('assault', d.assault, d.errors?.assault)
    + `<p class="hint dl-foot">${h(t('dl.updated', ago(new Date(d.at).toISOString())))}</p>`;
  body.querySelectorAll('[data-open-agent]').forEach((b) => b.addEventListener('click', () => { S.selected = b.dataset.openAgent; S.view = 'build'; renderRoster(); render(); }));
}

// ------------------------------------------------------------ plan for agents you do not have yet
async function renderNewAgents() {
  if (!S.planList) { try { S.planList = await window.zzz.planList(); } catch { S.planList = []; } }
  if (S.view !== 'newagents') return;
  const list = S.planList;
  const sel = S.planSel && list.some((a) => a.id === S.planSel) ? S.planSel : list[0]?.id || null;
  S.planSel = sel;
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(t('plan.title'))}</h2><p class="cap-steps">${h(t('plan.steps'))}</p></div></section>
    ${!list.length ? `<p class="notice">${h(t('plan.none'))}</p>` : `<div class="plan-wrap">
      <nav class="plan-list" aria-label="${h(t('plan.title'))}">${list.map((a) => `<button type="button" class="plan-agent" data-plan="${h(a.id)}" aria-current="${a.id === sel}">
        ${a.icon ? `<img src="${h(img(a.icon))}" alt="">` : '<span class="noimg"></span>'}<span>${h(a.name)}</span>${a.isNew ? `<span class="state todo">${h(t('plan.new'))}</span>` : ''}</button>`).join('')}</nav>
      <section class="plan-body" id="planBody"><p class="hint">${h(t('dl.refreshing'))}</p></section></div>`}`;
  $('#main').querySelectorAll('[data-plan]').forEach((b) => b.addEventListener('click', () => { S.planSel = b.dataset.plan; renderNewAgents(); }));
  if (!sel) return;
  let p;
  try { p = await window.zzz.planGet(sel); } catch (e) { const el = $('#planBody'); if (el) el.innerHTML = `<p class="notice">${h(cleanErr(e))}</p>`; return; }
  if (S.view !== 'newagents' || S.planSel !== sel) return;
  const a = S.agentsById.get(sel) || {};
  const mains = p.slots.filter((x) => ['Drive4', 'Drive5', 'Drive6'].includes(x.slot)).map((x) => `<li><span>${h(t('disc.n', slotN(x.slot)))}</span><b>${h(orJoin(x.mains.map((m) => STAT[m] || m)))}</b></li>`).join('');
  const subs = (p.slots[0]?.subs || []).map((s) => `<span class="pill">${h(STAT[s] || s)}</span>`).join('');
  const g = p.guide;
  const official = g ? `<div class="gcard"><h4>${h(t('plan.sets'))}</h4><ul class="checks">${(g.sets || []).map((s) => `<li><img class="set-ic" src="${h(img(S.setIcons[s.set]))}" alt=""><span>${h(s.name)}</span><span class="r">${h(t('plan.pieces', s.need))}</span></li>`).join('') || `<li class="hint">${h(t('guide.noRec'))}</li>`}</ul></div>
      <div class="gcard"><h4>${h(t('guide.weapons'))}</h4><ul class="checks">${(g.weapons || []).map((w) => `<li><span class="ic">${h(w.rank)}</span><span>${h(w.name)}</span></li>`).join('') || `<li class="hint">${h(t('guide.noRec'))}</li>`}</ul></div>
      ${g.team?.length ? `<div class="gcard"><h4>${h(t('guide.team'))}</h4><div class="team">${g.team.map((m) => `<div class="mate"><b>${h(m.name)}</b>${m.alternates?.length ? `<div class="alt">${h(t('guide.orAlt', m.alternates.map((x) => x.name).join(', ')))}</div>` : ''}</div>`).join('')}</div></div>` : ''}`
    : `<p class="hint">${h(p.guideError || '')}</p>`;
  $('#planBody').innerHTML = `<div class="plan-head">${a.icon ? `<img src="${h(img(a.icon))}" alt="">` : ''}<div><h3>${h(a.name || sel)}</h3><span class="hint">${h(elementName(a.element))}, ${h(roleName(a.specialty))}</span></div></div>
    <div class="guide-grid">
      <div class="gcard"><h4>${h(t('plan.mains'))}</h4><ul class="plan-mains">${mains}</ul></div>
      <div class="gcard"><h4>${h(t('plan.subs'))}</h4><div class="pills">${subs}</div></div>
    </div>
    <h3 class="section-title" style="margin-top:18px">${h(t('plan.official'))}</h3>
    <div class="guide-grid">${official}</div>
    <div class="gcard" id="planMats" style="margin-top:12px"><h4>${h(t('plan.mats'))}</h4><div><button class="btn small" id="planCalc" ${S.store.hoyolab?.connected ? '' : 'disabled'}>${h(t('plan.calc'))}</button></div></div>`;
  $('#planCalc')?.addEventListener('click', async (e) => {
    e.target.disabled = true; e.target.textContent = t('guide.calcBusy');
    try {
      const m = await window.zzz.planMats(sel);
      const fmtN = (n) => Number(n).toLocaleString(loc());
      $('#planMats').innerHTML = `<h4>${h(t('plan.mats'))}</h4><table class="mats"><tr><th>${h(t('mats.material'))}</th><th style="text-align:right">${h(t('mats.need'))}</th><th style="text-align:right">${h(t('mats.have'))}</th><th style="text-align:right">${h(t('mats.missing'))}</th></tr>
        ${(m.rows || []).map((x) => `<tr><td>${x.icon ? `<img src="${h(x.icon)}" alt="">` : ''}${h(x.name)}</td><td class="n">${h(fmtN(x.need))}</td><td class="n">${h(fmtN(x.have))}</td><td class="n ${x.missing ? 'miss' : ''}">${h(fmtN(x.missing))}</td></tr>`).join('')}</table>`;
    } catch (err) { toast(cleanErr(err), 'warn'); e.target.disabled = false; e.target.textContent = t('plan.calc'); }
  });
}

// ------------------------------------------------------------ send builds to the Android app (PC side)
let xferState = { phase: 'idle' };
let xferOff = null, xferTick = null;
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
function xferError(r) {
  if (r.error === 'empty') return t('xfer.empty');
  if (r.error === 'public') return t('xfer.public', (r.ifaces || []).join(', '));
  if (r.error === 'nonet') return t('xfer.nonet');
  return t('xfer.error', r.detail || '');
}
function renderTransferSection() {
  const el = $('#xferSec'); if (!el) return;
  clearInterval(xferTick);
  if (xferState.phase === 'waiting' && Date.now() >= xferState.expires) xferState = { phase: 'end', msg: t('xfer.expired') };
  const st = xferState;
  const n = S.builds.size;
  const left = () => Math.max(0, Math.round((st.expires - Date.now()) / 1000));
  const body = st.phase === 'waiting'
    ? `<div class="mob-qr"><img src="${h(st.qr)}" alt="${h(t('xfer.qrAlt'))}">
        <div class="mob-info"><p>${h(t('xfer.scanHint'))}</p><p class="hint" id="xferLeft">${h(t('xfer.waiting', mmss(left())))}</p>
        ${st.where?.length ? `<p class="hint xfer-where">${h(t('xfer.where', st.where.join(', ')))}</p>` : ''}
        <div class="row-btns" style="justify-content:flex-start"><button class="btn small" id="xferCancel">${h(t('xfer.cancel'))}</button></div></div></div>`
    : `${st.msg ? `<p class="${st.ok ? 'ok-txt' : 'warn-txt'}">${h(st.msg)}</p>` : ''}
      <div class="row-btns" style="justify-content:flex-start"><button class="btn ${st.ok ? '' : 'primary'}" id="xferStart" ${n ? '' : 'disabled'}>${h(t(st.phase === 'idle' ? 'xfer.show' : 'xfer.again'))}</button></div>`;
  el.innerHTML = `<h4>${h(t('xfer.title'))}</h4><p>${h(t('xfer.intro', n))}</p>${body}<p class="hint">${h(n ? t('xfer.safe') : t('xfer.empty'))}</p>`;
  $('#xferStart')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    let r;
    try { r = await window.zzz.transferStart(); } catch (err) { r = { error: 'server', detail: cleanErr(err) }; }
    xferState = r.error ? { phase: 'end', msg: xferError(r) } : { phase: 'waiting', qr: r.qr, expires: r.expires, where: (r.addresses || []).map((a) => `${a.address}:${r.port}`) };
    renderTransferSection();
  });
  $('#xferCancel')?.addEventListener('click', () => window.zzz.transferCancel());
  if (st.phase === 'waiting') {
    xferTick = setInterval(() => {
      const p = $('#xferLeft');
      if (!p) return clearInterval(xferTick);
      if (left() <= 0) { clearInterval(xferTick); return renderTransferSection(); }
      p.textContent = t('xfer.waiting', mmss(left()));
    }, 1000);
  }
  if (!xferOff && window.zzz.onTransfer) {
    xferOff = window.zzz.onTransfer((s) => {
      xferState = s.state === 'done'
        ? { phase: 'end', ok: true, msg: t('xfer.done', s.count, s.device) }
        : { phase: 'end', msg: t(s.state === 'expired' ? 'xfer.expired' : s.state === 'blocked' ? 'xfer.blocked' : 'xfer.cancelled') };
      if (s.state === 'done' && S.view !== 'settings') toast(t('xfer.done', s.count, s.device));
      renderTransferSection();
    });
  }
}

/** Android app: scan the PC's code and bring its builds. */
async function scanFromPc(btn) {
  if (!window.zzz.transferScan || btn?.disabled) return;
  const label = btn?.textContent;
  if (btn) { btn.disabled = true; btn.textContent = t('xfer.reading'); }
  try {
    const r = await window.zzz.transferScan();
    if (r) {
      await reloadBuilds();
      if (r.count) toast(t('xfer.got', r.count, r.added, r.updated));
      if (r.signals) { toast(t('xfer.gotSignals', r.signals)); S.signals = await window.zzz.signalsGet(); if (S.view === 'signals') renderSignals(); }
      if (!S.selected && S.view !== 'settings' && S.builds.size) { S.selected = [...S.builds.keys()][0]; S.view = 'build'; renderRoster(); render(); }
    }
  } catch (err) { toast(cleanErr(err), 'warn'); }
  finally { if (btn?.isConnected) { btn.disabled = false; btn.textContent = label; } }
}

// ------------------------------------------------------------ redemption codes (PC)
let codesOff = null;
let codesDraft = '';
async function renderCodesSection(st) {
  if (!$('#codesSec')) return;
  if (!st) { try { st = await window.zzz.codesGet(); } catch { return; } }
  const el = $('#codesSec'); if (!el) return;
  const set = st.settings || {};
  const when = (ms) => new Date(ms).toLocaleString(window.__lang === 'en' ? 'en-US' : 'es-CR', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  const busy = st.busy;
  const rows = (st.log || []).slice(0, 8).map((r) => `<li class="code-row ${r.result === 'ok' ? 'is-ok' : ['claimed', 'invalid', 'region', 'level'].includes(r.result) ? '' : 'is-warn'}">
      <code>${h(r.code)}</code><span>${h(t(`codes.r.${r.result}`) + (r.result === 'other' && r.msg ? `: ${r.msg}` : ''))}</span>
      <span class="hint">${h(ago(new Date(r.at).toISOString()))}${r.auto ? ` · ${h(t('codes.auto1'))}` : ''}</span></li>`).join('');
  const needLogin = st.connected && (st.needsLogin || !st.signedIn);
  el.innerHTML = `<h4>${h(t('codes.title'))}</h4><p>${h(t('codes.intro'))}</p>
    ${!st.connected ? `<p class="warn-txt">${h(t('codes.notConnected'))}</p>` : ''}
    ${needLogin ? `<p class="warn-txt">${h(t('codes.needLogin'))}</p><div class="row-btns" style="justify-content:flex-start"><button class="btn primary small" id="codesLogin">${h(t('codes.login'))}</button></div>` : ''}
    <div class="codes-input"><textarea id="codesText" rows="2" spellcheck="false" autocomplete="off" placeholder="${h(t('codes.placeholder'))}" aria-label="${h(t('codes.placeholder'))}" ${!st.connected || busy ? 'disabled' : ''}>${h(codesDraft)}</textarea>
      <button class="btn ${needLogin ? '' : 'primary'}" id="codesGo" ${!st.connected || busy ? 'disabled' : ''}>${h(t('codes.redeem'))}</button></div>
    ${st.progress ? `<p class="hint">${h(t('codes.working', st.progress.done, st.progress.total, st.progress.code))}</p>` : ''}
    ${st.lastError ? `<p class="err">${h(st.lastError)}</p>` : ''}
    <label class="check"><input type="checkbox" id="codesAuto" ${set.auto ? 'checked' : ''} ${!st.connected ? 'disabled' : ''}> ${h(t('codes.auto'))}</label>
    <label class="check"><input type="checkbox" id="codesNotify" ${set.notify !== false ? 'checked' : ''}> ${h(t('codes.notify'))}</label>
    <p class="hint">${h(t('codes.autoHint'))}</p>
    ${st.pausedUntil ? `<p class="warn-txt">${h(t('codes.paused', when(st.pausedUntil)))}</p>` : ''}
    <div class="row-btns" style="justify-content:flex-start"><button class="btn small" id="codesCheck" ${!st.connected || busy ? 'disabled' : ''}>${h(t('codes.check'))}</button><button class="btn ghost small" id="codesPage" ${!st.connected ? 'disabled' : ''}>${h(t('codes.openPage'))}</button></div>
    ${st.lastCheck ? `<p class="hint">${h(t('codes.lastCheck', ago(new Date(st.lastCheck).toISOString())))}</p>` : ''}
    ${rows ? `<p class="hint">${h(t('codes.history'))}</p><ul class="code-log">${rows}</ul>` : ''}`;
  const save = (patch) => { S.store.settings = { ...S.store.settings, codes: { ...S.store.settings?.codes, ...patch } }; return window.zzz.setSettings({ settings: { codes: patch } }); };
  $('#codesText')?.addEventListener('input', (e) => { codesDraft = e.target.value; });
  $('#codesGo')?.addEventListener('click', async () => {
    const text = $('#codesText').value;
    try {
      const r = await window.zzz.codesRedeem(text);
      codesDraft = '';
      const ok = r.results.filter((x) => x.result === 'ok').length;
      if (ok) toast(t('codes.r.ok') + `: ${r.results.filter((x) => x.result === 'ok').map((x) => x.code).join(', ')}`);
      renderCodesSection(r);
    } catch (err) { toast(cleanErr(err), 'warn'); renderCodesSection(); }
  });
  $('#codesCheck')?.addEventListener('click', async () => {
    try {
      const r = await window.zzz.codesCheck();
      if (!r.results.length && !r.lastError) toast(t('codes.nothingNew'));
      renderCodesSection(r);
    } catch (err) { toast(cleanErr(err), 'warn'); }
  });
  $('#codesLogin')?.addEventListener('click', async () => { renderCodesSection(await window.zzz.codesLogin()); });
  $('#codesPage')?.addEventListener('click', async () => { renderCodesSection(await window.zzz.codesLogin()); });
  $('#codesAuto')?.addEventListener('change', async (e) => { await save({ auto: e.target.checked }); });
  $('#codesNotify')?.addEventListener('change', (e) => save({ notify: e.target.checked }));
  if (!codesOff && window.zzz.onCodes) codesOff = window.zzz.onCodes((p) => { if ($('#codesSec')) renderCodesSection(p); });
}

// ------------------------------------------------------------ settings
function renderSettingsApk() {
  const c = S.store.settings || {};
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(t('set.title'))}</h2></div></section>
  <div class="set-list">
    <section class="gcard"><h4>${h(t('xfer.apkTitle'))}</h4>
      <p>${h(t('xfer.apkIntro'))}</p>
      <div class="row-btns" style="justify-content:flex-start"><button type="button" class="btn primary" id="xferScan">${h(t('xfer.scan'))}</button></div>
      <p class="hint">${h(t('xfer.apkSafe'))}</p></section>
    <section class="gcard"><h4>${h(t('set.lang'))}</h4>
      <div class="seg" role="group" aria-label="${h(t('set.lang'))}">
        <button type="button" class="btn ${c.lang !== 'en' ? 'primary' : ''}" data-lang="es" aria-pressed="${c.lang !== 'en'}">Español</button>
        <button type="button" class="btn ${c.lang === 'en' ? 'primary' : ''}" data-lang="en" aria-pressed="${c.lang === 'en'}">English</button>
      </div>
      <p class="hint">${h(t('apk.langHint'))}</p></section>
    ${updSettingsCard()}
    <section class="gcard"><h4>${h(t('apk.about'))}</h4>
      <p>${h(t('apk.aboutText', S.version || '—', S.dataStatus?.dataDate || '—'))}</p>
      <p class="hint">${h(t('apk.aboutHint'))}</p></section>
  </div>`;
  bindUpd($('#updSec')?.parentElement);
  $('#xferScan')?.addEventListener('click', (e) => scanFromPc(e.currentTarget));
  $('#main').querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', async () => {
    if (b.dataset.lang === (S.store.settings?.lang || 'es')) return;
    S.store.settings = { ...c, lang: b.dataset.lang };
    await window.zzz.setSettings({ settings: { lang: b.dataset.lang } });
    window.__lang = b.dataset.lang;
    applyStatic(); renderUidStatus(); renderRoster(); render();
  }));
}
function renderSettings() {
  if (window.__apk) return renderSettingsApk();
  const c = S.store.settings || {};
  const dl = c.dailies || {};
  const sg = c.signals || {};
  const win = S.platform === 'win32' || !S.platform;
  const pc = !window.__web;
  // Cards grouped by what they are for; the groups flow into 2 or 3 columns depending on the window width.
  const langCard = `<section class="gcard"><h4>${h(t('set.lang'))}</h4>
      <div class="seg" role="group" aria-label="${h(t('set.lang'))}">
        <button type="button" class="btn ${c.lang !== 'en' ? 'primary' : ''}" data-lang="es" aria-pressed="${c.lang !== 'en'}">Español</button>
        <button type="button" class="btn ${c.lang === 'en' ? 'primary' : ''}" data-lang="en" aria-pressed="${c.lang === 'en'}">English</button>
      </div>
      <p class="hint">${h(t('set.langHint'))}</p></section>`;
  const windowCard = pc ? `<section class="gcard"><h4>${h(t('set.close'))}</h4>
      <label class="check"><input type="radio" name="closeAction" value="tray" ${c.closeAction !== 'quit' ? 'checked' : ''}> ${h(t('set.closeTray'))}</label>
      <label class="check"><input type="radio" name="closeAction" value="quit" ${c.closeAction === 'quit' ? 'checked' : ''}> ${h(t('set.closeQuit'))}</label>
      ${win ? `<label class="check"><input type="checkbox" id="setStartup" ${c.startWithWindows ? 'checked' : ''}> ${h(t('set.startup'))}</label>
        <div class="set-row set-sub" ${c.startWithWindows ? '' : 'hidden'} id="setDelayRow"><label for="setDelay">${h(t('set.startDelay'))}</label>
          <input type="number" id="setDelay" min="0" max="240" value="${h(c.startDelay ?? 0)}"> <span class="hint">${h(t('set.startDelayTail'))}</span></div>
        <p class="hint">${h(t('set.startupHint'))}</p>` : ''}</section>` : '';
  const notifCard = pc ? `<section class="gcard"><h4>${h(t('set.notif'))}</h4>
      <p class="hint">${h(t('set.notifHint'))}</p>
      <div><button type="button" class="btn" id="setTest">${h(t('set.test'))}</button></div></section>` : '';
  const battCard = `<section class="gcard"><h4>${h(t('set.batt'))}</h4>
      <div class="set-row"><label class="check"><input type="checkbox" id="setBattOn" ${c.battery?.notify ? 'checked' : ''}> ${h(t('set.battOn'))}</label>
        <input type="number" id="setBattAt" min="1" max="240" value="${h(c.battery?.at ?? 220)}" aria-label="${h(t('set.battOn'))}"></div>
      <p class="hint">${h(t('set.battHint'))}</p></section>`;
  const remCard = `<section class="gcard"><h4>${h(t('set.rem'))}</h4>
      <div class="set-row"><label class="check"><input type="checkbox" id="setRemOn" ${c.reminder?.enabled ? 'checked' : ''}> ${h(t('set.remOn'))}</label>
        <input type="time" id="setRemTime" value="${h(c.reminder?.time || '21:00')}" aria-label="${h(t('set.remOn'))}"></div>
      <p class="hint">${h(t('set.remHint'))}</p></section>`;
  const wkCard = `<section class="gcard"><h4>${h(t('set.wk'))}</h4>
      <div class="set-row"><label class="check"><input type="checkbox" id="setWkOn" ${c.weekly?.enabled !== false ? 'checked' : ''}> ${h(t('set.wkOn'))}</label>
        <input type="time" id="setWkTime" value="${h(c.weekly?.time || '21:00')}" aria-label="${h(t('set.wkOn'))}"></div>
      <p class="hint">${h(t('set.wkHint'))}</p></section>`;
  const ciCard = `<section class="gcard"><h4>${h(t('set.ci'))}</h4>
      <label class="check"><input type="checkbox" id="setCiAuto" ${c.checkin?.auto !== false ? 'checked' : ''}> ${h(t('set.ciAuto'))}</label>
      <label class="check"><input type="checkbox" id="setCiNotify" ${c.checkin?.notify !== false ? 'checked' : ''}> ${h(t('set.ciNotify'))}</label>
      <p class="hint">${h(t('set.ciHint'))}</p></section>`;
  const showCard = `<section class="gcard"><h4>${h(t('set.show'))}</h4>
      ${[['checkin', 'ci.title'], ['engagement', 'dl.engagement'], ['scratchVideo', 'dl.scratchVideo'], ['weekly', 'dl.weekly'], ['temple', 'dl.temple']].map(([k, lab]) => `<label class="check"><input type="checkbox" data-show="${k}" ${dl[k] !== false ? 'checked' : ''}> ${h(t(lab))}</label>`).join('')}
      <p class="hint">${h(t('set.showHint'))}</p></section>`;
  const sgCard = `<section class="gcard"><h4>${h(t('set.sg'))}</h4>
      <label class="check"><input type="checkbox" id="setSgNew" ${sg.notifyNew !== false ? 'checked' : ''}> ${h(t('set.sgNew'))}</label>
      <label class="check"><input type="checkbox" id="setSgAnim" ${sg.animateNew !== false ? 'checked' : ''}> ${h(t('set.sgAnim'))}</label>
      <div class="set-row"><label class="check"><input type="checkbox" id="setSgPity" ${sg.notifyPity !== false ? 'checked' : ''}> ${h(t('set.sgPity'))}</label>
        <input type="number" id="setSgPityAt" min="1" max="89" value="${h(sg.pityAt ?? 10)}" aria-label="${h(t('set.sgPity'))}"> <span class="hint">${h(t('set.sgPityTail'))}</span></div>
      <div class="set-row"><label class="check"><input type="checkbox" id="setSgEnd" ${sg.notifyEnd !== false ? 'checked' : ''}> ${h(t('set.sgEnd'))}</label>
        <input type="number" id="setSgEndDays" min="1" max="14" value="${h(sg.endDays ?? 3)}" aria-label="${h(t('set.sgEnd'))}"> <span class="hint">${h(t('set.sgEndTail'))}</span></div>
      <p class="hint">${h(t('set.sgHint'))}</p></section>`;
  const group = (key, title, cards) => `<div class="set-group g-${key}"><h3 class="section-title set-gh">${h(title)}</h3>${cards.filter(Boolean).join('')}</div>`;
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(t('set.title'))}</h2></div></section>
  <div class="set-wrap"><div class="set-list set-cols">
    ${group('general', t('set.g.general'), [langCard, windowCard, notifCard, pc ? updSettingsCard() : '', pc ? '<section class="gcard" id="xferSec"></section>' : ''])}
    ${group('dailies', t('set.g.dailies'), [battCard, remCard, wkCard, ciCard, showCard])}
    ${group('hoyo', t('set.g.hoyo'), [sgCard, pc ? '<section class="gcard" id="codesSec"></section>' : ''])}
  </div></div>`;
  const save = async (patch) => {
    const cur = S.store.settings || {};
    S.store.settings = { ...cur, ...patch, battery: { ...cur.battery, ...patch.battery }, reminder: { ...cur.reminder, ...patch.reminder }, dailies: { ...cur.dailies, ...patch.dailies }, checkin: { ...cur.checkin, ...patch.checkin }, weekly: { ...cur.weekly, ...patch.weekly }, signals: { ...cur.signals, ...patch.signals } };
    await window.zzz.setSettings({ settings: patch });
  };
  $('#main').querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', async () => {
    if (b.dataset.lang === (S.store.settings?.lang || 'es')) return;
    await save({ lang: b.dataset.lang });
    window.__lang = b.dataset.lang;
    applyStatic(); renderUidStatus(); renderAutoStatus(); renderDataStatus(); renderHoyo(); renderRoster(); render();
  }));
  if (!window.__web) { renderTransferSection(); renderCodesSection(); }
  $('#main').querySelectorAll('input[name=closeAction]').forEach((r) => r.addEventListener('change', () => save({ closeAction: r.value })));
  $('#setStartup')?.addEventListener('change', (e) => { save({ startWithWindows: e.target.checked }); const r = $('#setDelayRow'); if (r) r.hidden = !e.target.checked; });
  $('#setDelay')?.addEventListener('change', (e) => { const v = Math.max(0, Math.min(240, Math.round(Number(e.target.value) || 0))); e.target.value = v; save({ startDelay: v }); });
  $('#setSgNew').addEventListener('change', (e) => save({ signals: { notifyNew: e.target.checked } }));
  $('#setSgAnim').addEventListener('change', (e) => save({ signals: { animateNew: e.target.checked } }));
  $('#setSgPity').addEventListener('change', (e) => save({ signals: { notifyPity: e.target.checked } }));
  $('#setSgPityAt').addEventListener('change', (e) => { const v = Math.max(1, Math.min(89, Math.round(Number(e.target.value) || 10))); e.target.value = v; save({ signals: { pityAt: v } }); });
  $('#setSgEnd').addEventListener('change', (e) => save({ signals: { notifyEnd: e.target.checked } }));
  $('#setSgEndDays').addEventListener('change', (e) => { const v = Math.max(1, Math.min(14, Math.round(Number(e.target.value) || 3))); e.target.value = v; save({ signals: { endDays: v } }); });
  $('#setBattOn').addEventListener('change', (e) => save({ battery: { notify: e.target.checked } }));
  $('#setBattAt').addEventListener('change', (e) => { const v = Math.max(1, Math.min(240, Math.round(Number(e.target.value) || 220))); e.target.value = v; save({ battery: { at: v } }); });
  $('#setRemOn').addEventListener('change', (e) => save({ reminder: { enabled: e.target.checked } }));
  $('#setRemTime').addEventListener('change', (e) => { if (/^\d{2}:\d{2}$/.test(e.target.value)) save({ reminder: { time: e.target.value } }); });
  $('#main').querySelectorAll('[data-show]').forEach((x) => x.addEventListener('change', () => save({ dailies: { [x.dataset.show]: x.checked } })));
  $('#setCiAuto').addEventListener('change', (e) => save({ checkin: { auto: e.target.checked } }));
  $('#setCiNotify').addEventListener('change', (e) => save({ checkin: { notify: e.target.checked } }));
  $('#setWkOn').addEventListener('change', (e) => save({ weekly: { enabled: e.target.checked } }));
  $('#setWkTime').addEventListener('change', (e) => { if (/^\d{2}:\d{2}$/.test(e.target.value)) save({ weekly: { time: e.target.value } }); });
  $('#setTest')?.addEventListener('click', async () => { await window.zzz.testNotification(); toast(t('set.testSent')); });
  bindUpd($('#updSec')?.parentElement);
}

// ------------------------------------------------------------ routing
function render() {
  closeSetPicker();
  document.querySelectorAll('[data-nav]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.nav === S.view || (S.view === 'build' && b.dataset.nav === 'builds'))));
  if (S.view === 'home') return renderHome();
  if (S.view === 'builds') return renderBuilds();
  if (S.view === 'capture') return renderCapture();
  if (S.view === 'compare') return renderCompare();
  if (S.view === 'farm') return renderFarm();
  if (S.view === 'dailies') return renderDailies();
  if (S.view === 'signals') return renderSignals();
  if (S.view === 'settings') return renderSettings();
  if (S.view === 'challenges') return renderChallenges();
  if (S.view === 'newagents') return renderNewAgents();
  if (S.view === 'build' && S.selected) return renderBuild(S.selected);
  renderEmpty();
}

async function reloadBuilds() {
  const list = await window.zzz.listBuilds();
  S.builds = new Map(list.map((b) => [b.agentId, b]));
  renderRoster();
}

async function doImport(uid) {
  const btn = $('#uidBtn');
  btn.disabled = true; btn.textContent = t('side.reading');
  try {
    const r = await window.zzz.fetchEnka(uid);
    S.store.uid = uid; S.store.lastFetch = r.fetchedAt; S.store.player = r.player; S.store.ttl = r.ttl;
    await reloadBuilds();
    renderUidStatus();
    const changed = r.changes.length;
    toast(r.showcaseCount ? t('uid.read', r.showcaseCount, changed) : t('uid.emptyShowcase'), r.showcaseCount ? '' : 'warn');
    if (r.unknownAgentIds?.length) toast(t('uid.unknown', r.unknownAgentIds.length, r.unknownAgentIds.join(', ')), 'warn');
    if (!S.selected && S.builds.size) { S.selected = [...S.builds.keys()][0]; S.view = 'build'; }
    renderRoster(); render();
  } catch (e) {
    toast(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'err');
  } finally { btn.disabled = false; btn.textContent = t('side.import'); }
}

// ------------------------------------------------------------ boot
/** Static game data from the main process (also re-applied after a data update). */
function applyInit(d) {
  S.agents = d.agents; S.agentsById = new Map(d.agents.map((a) => [a.id, a]));
  S.wEngines = d.wEngines; S.wById = new Map(d.wEngines.map((w) => [w.id, w]));
  S.sets = d.discSetNames; S.setIcons = d.discSetIcons || {};
  S.C = d.constants; S.locale = d.locale; S.bangboo = d.bangboo; S.version = d.version;
  window.__assetOverrides = d.assetOverrides || {};
  S.setEs = {};
  for (const su of Object.values(d.locale?.suits || {})) if (su?.en) S.setEs[su.en] = su.es;
  S.dataStatus = d.dataStatus || {};
}
function renderDataStatus(st = S.dataStatus || {}) {
  const el = $('#dataStatus'); if (!el) return;
  el.textContent = st.busy ? t('data.busy')
    : st.lastError ? st.lastError.msg
      : st.updatedAt ? t('data.updated', ago(st.updatedAt))
        : st.checkedAt ? t('data.upToDate', ago(st.checkedAt)) : t('data.included');
  const b = $('#dataBtn'); if (b) b.disabled = !!st.busy;
}

async function boot() {
  const d = await window.zzz.init();
  applyInit(d);
  S.store = d.store;
  S.notes = d.notes || {};
  S.update = d.update || null;
  // narrow screens (phone): the sidebar is a drawer
  // While the drawer is open the page behind is pinned where it was (so swipes cannot move it) and
  // comes back to that spot on close; choosing another section starts that section at the top.
  let navY = 0;
  const setNav = (open, { toTop = false } = {}) => {
    const was = document.body.classList.contains('nav-open');
    if (open && !was) { navY = window.scrollY; document.body.style.top = `-${navY}px`; }
    document.body.classList.toggle('nav-open', open);
    document.documentElement.classList.toggle('nav-lock', open);
    if (!open && was) { document.body.style.top = ''; window.scrollTo(0, toTop ? 0 : navY); }
    $('#menuBtn')?.setAttribute('aria-expanded', String(open));
    const sc = $('#navScrim'); if (sc) sc.hidden = !open;
  };
  $('#menuBtn')?.addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
  $('#navScrim')?.addEventListener('click', () => setNav(false));
  $('#sideNav')?.addEventListener('click', (e) => { if (e.target.closest('[data-nav]')) setNav(false, { toTop: true }); });
  // Android back button (APK): close what is open, then go back to the agent, then leave the app.
  window.__onBack = () => {
    if (document.body.classList.contains('nav-open')) { setNav(false); return true; }
    const modal = [...document.querySelectorAll('.modal')].find((m) => !m.hidden);
    if ($('#setPop') || modal) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); if (modal) modal.hidden = true; return true; }
    // back: a build goes to the Builds tab, any other section too, then the menu opens, then the app closes
    if (S.view !== 'builds' && S.view !== 'empty' && S.builds.size) { S.view = 'builds'; renderRoster(); render(); window.scrollTo(0, 0); return true; }
    if (!document.body.classList.contains('nav-open') && window.matchMedia('(max-width: 820px)').matches && S.view !== 'empty') { setNav(true); return true; }
    return false;
  };
  S.platform = d.platform;
  S.checkin = d.checkin || {};
  S.signals = d.signals || {};
  window.__lang = d.store.settings?.lang || 'es';
  applyStatic();
  S.builds = new Map(d.builds.map((b) => [b.agentId, b]));
  if (d.store.capturesDraft) {
    const cd = d.store.capturesDraft;
    S.cap = { ...S.cap, agentId: cd.agentId || '', wEngineId: cd.wEngineId || '', ref: cd.ref || 1, ms: cd.ms || 0, discs: cd.discs || {}, agentLocked: !!cd.agentId };
  }
  renderUidStatus();
  renderHoyo();
  renderDataStatus();
  if (S.builds.size) { S.selected = [...S.builds.values()].sort((a, b) => (b.result?.composite?.score ?? -1) - (a.result?.composite?.score ?? -1))[0].agentId; S.view = 'build'; }
  // The PC app opens on Inicio; the phone keeps opening on the best build.
  if (window.__web) {
    const bh = document.querySelector('.brand-home'); bh?.replaceWith(...bh.childNodes);
    document.querySelector('.tools [data-nav="home"]')?.remove();
    if (S.builds.size) S.view = 'builds';
  } else S.view = 'home';
  renderRoster(); render();

  $('#uidForm').addEventListener('submit', (e) => { e.preventDefault(); doImport($('#uidInput').value.trim()); });
  $('#autoToggle').addEventListener('change', (e) => {
    S.store.autoRefresh = { ...S.store.autoRefresh, enabled: e.target.checked };
    if (e.target.checked && !$('#uidInput').value.trim() && !S.store.hoyolab?.connected) toast(t('uid.needSource'), 'warn');
    window.zzz.setSettings({ autoRefresh: S.store.autoRefresh, uid: $('#uidInput').value.trim() || S.store.uid });
  });
  $('#autoMinutes').addEventListener('change', (e) => {
    const m = Math.max(5, Math.min(180, Number(e.target.value) || 10)); e.target.value = m;
    S.store.autoRefresh = { ...S.store.autoRefresh, minutes: m };
    window.zzz.setSettings({ autoRefresh: S.store.autoRefresh });
  });
  document.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => {
    S.view = b.dataset.nav; renderRoster(); render();
    if (S.view === 'capture') recomputeCapture();
  }));
  // Paste a screenshot (Ctrl+V) in the capture or compare views
  document.addEventListener('paste', async (e) => {
    if (!['capture', 'compare'].includes(S.view)) return;
    if (S.view === 'capture' && S.cap.status?.active && S.store.capture?.clipboard) return; // the clipboard watcher already reads it
    const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
    if (!f) return;
    e.preventDefault();
    window.zzz.ocrBuffer(await f.arrayBuffer(), t('origin.pasted'));
  });
  $('#main').addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]')?.dataset.go;
    if (go === 'uid') focusUid();
    if (go === 'hoyo') hoyoLogin();
    if (go === 'capture') { S.view = 'capture'; render(); recomputeCapture(); }
    if (go === 'xfer') scanFromPc(e.target.closest('[data-go]'));
  });

  // share modal
  $('#shareClose').addEventListener('click', () => { $('#shareModal').hidden = true; });
  $('#shareSave').addEventListener('click', async () => { try { const p = await window.zzz.shareSave(await shareShot(), S.shareName); if (p) toast(t('share.saved', p)); } catch (e) { toast(cleanErr(e), 'warn'); } });
  $('#shareCopy').addEventListener('click', async () => { await window.zzz.shareCopy(await shareShot()); toast(t('share.copied')); });
  $('#shareModal').addEventListener('click', (e) => { if (e.target === $('#shareModal')) $('#shareModal').hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#shareModal').hidden = true; closeSetPicker(); } });

  // drag & drop screenshots
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; if (['capture', 'compare'].includes(S.view)) document.body.classList.add('dragging'); });
  window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dragging'); } });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault(); dragDepth = 0; document.body.classList.remove('dragging');
    const files = [...(e.dataTransfer?.files || [])].filter((f) => /\.(png|jpe?g|bmp)$/i.test(f.name));
    if (!files.length) return;
    if (!['capture', 'compare'].includes(S.view)) { S.view = 'capture'; render(); }
    window.zzz.ocrFiles(files);
  });

  window.zzz.onCaptureBusy(() => { S.cap.busy = true; const l = $('#capLog'); if (l) l.textContent = t('cap.readingShot'); });
  window.zzz.onCaptureResult(onCaptureResult);
  window.zzz.onCaptureStatus((st) => { S.cap.status = st; if (S.view === 'capture') renderCapture(); });
  window.zzz.onEnkaAuto(async (r) => {
    S.store.lastFetch = r.fetchedAt; S.store.player = r.player;
    await reloadBuilds(); renderUidStatus();
    if (r.changes.length) { toast(t('uid.autoChanged', r.changes.length)); if (S.view === 'build') render(); }
  });
  $('#dataBtn').addEventListener('click', async () => {
    S.dataStatus = { ...S.dataStatus, busy: true }; renderDataStatus();
    try {
      const r = await window.zzz.updateData();
      if (r?.upToDate) toast(t('data.alreadyCurrent'));
    } catch (e) { toast(cleanErr(e), 'warn'); }
  });
  window.zzz.onDataStatus((st) => { S.dataStatus = st; renderDataStatus(); });
  window.zzz.onDataProgress((p) => { const el = $('#dataStatus'); if (el) el.textContent = t('data.downloading', p.done, p.total); });
  window.zzz.onDataUpdated(async (r) => {
    applyInit(await window.zzz.init());
    await reloadBuilds(); renderDataStatus(); render();
    const parts = [];
    if (r.newAgents?.length) parts.push(t('data.newAgents', r.newAgents.join(', ')));
    if (r.newSets?.length) parts.push(t('data.newSets', r.newSets.map(setText).join(', ')));
    if (r.newWEngines?.length) parts.push(t('data.newW', r.newWEngines.join(', ')));
    toast(parts.length ? t('data.updatedNew', parts.join('; ')) : t('data.updatedTweaks'));
  });
  window.zzz.onHoyoProgress((p) => { if (S.hoyoBusy) { S.hoyoBusy = t('hoyo.readingN', p.done, p.total); renderHoyo(); } });
  window.zzz.onHoyoConnected(() => { S.hoyoBusy = t('hoyo.signedIn'); renderHoyo(); });
  window.zzz.onHoyoAuto(async (r) => {
    S.store.hoyolab = r.status;
    await reloadBuilds(); renderHoyo();
    if (r.changes.length) { toast(t('hoyo.autoChanged', r.changes.length)); }
    if (['build', 'farm'].includes(S.view)) render();
  });
  window.zzz.onRefreshStatus((st) => {
    S.refreshAt = st.enabled ? st.nextAt : null;
    renderAutoStatus();
  });
  window.zzz.onRefreshError((m) => { S.refreshError = m; $('#autoStatus').textContent = t('side.scanFailed', m); });
  window.zzz.onNotes((n) => { S.notes = n; renderHoyo(); if (S.view === 'dailies') renderDailies(); });
  window.zzz.onNav((v) => { S.view = v; renderRoster(); render(); });
  window.zzz._ready?.(); // Android app: shared pictures can arrive now
  window.zzz.onCheckin((c) => { S.checkin = c; if (S.view === 'dailies') renderDailies(); });
  window.zzz.onSignalsNew?.((list) => queueNewS(list));
  window.zzz.onUpdate?.((st) => { S.update = st; onUpdate(); });
  onUpdate();
  document.addEventListener('keydown', (e) => {
    if (S.view !== 'build' || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest?.('input, select, textarea, [contenteditable]') || document.querySelector('.modal:not([hidden]), .nsx, #setPop')) return;
    e.preventDefault(); goBuild(e.key === 'ArrowLeft' ? -1 : 1);
  });
  window.zzz.onSignals?.((g) => {
    S.signals = g;
    // keep the open share card and the history tab as they are; refresh the rest of the view
    if (S.view === 'signals' && $('#sgShareModal')?.hidden !== false) renderSignals();
  });
  setInterval(() => { if (S.view === 'dailies') renderDailies({ soft: true }); else if (S.notes?.notes) renderHoyo(); }, 60_000);
  setInterval(renderUidStatusSoft, 60_000);
}
function renderUidStatusSoft() { if (S.store.lastFetch) $('#uidStatus').textContent = `${S.store.player?.name ? t('side.player', S.store.player.name, S.store.player.level) : ''}${t('side.lastScan', ago(S.store.lastFetch))}`; }
function renderAutoStatus() {
  $('#autoStatus').textContent = S.refreshAt ? t('side.nextScan', new Date(S.refreshAt).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' })) : '';
}

boot().catch((e) => { document.body.innerHTML = `<pre style="padding:20px;color:#ff6b6b">${h(e.stack || e)}</pre>`; });
