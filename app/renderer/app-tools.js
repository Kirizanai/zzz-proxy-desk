'use strict';
// ZZZ - Proxy Desk window, part of app.js split in 1.19.0: capture mode, progress history, disc comparator, farming, hotkeys and language.
// Plain scripts loaded in order (index.html): they share app.js's globals (S, h, t, render…).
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
  const o = (w) => `<option value="${h(w.id)}" ${w.id === sel ? 'selected' : ''}>${h(wLoc(w))} (${h(w.rarity)})</option>`;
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
    <span class="grow">${h(inc ? (n < 6 ? t('cap.missing') : t('cap.invalid')) : t('cap.review', profileName(r.buildType)))}</span>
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
    const msg = `${originLabel(r.origin)}${t('cap.agentRead', agentName(r.agentId), wLoc(w))}`;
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
// "¿A quién le sirve más?": one disc tried in the same slot of every complete build you have, best gain first.
async function renderWhoFits(choice) {
  const box = $('#cmpWho'); if (!box) return;
  const c = S.cmp;
  const own = S.builds.get(c.ownerId)?.result;
  const discs = [['A', own?.discs?.[c.slot]], ...c.cands.map((x, i) => ['BC'[i], x?.disc])].filter(([, d]) => d);
  if (!discs.length) { box.innerHTML = ''; return; }
  const key = choice && discs.some(([k]) => k === choice) ? choice : discs[discs.length - 1][0];
  box.innerHTML = `<h3 class="section-title">${h(t('who.title'))}</h3>
    <div class="cap-config"><label>${h(t('who.disc'))} <select id="whoDisc">${discs.map(([k, d]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${k}: ${h(setText(d.set))}, ${h(STAT_SHORT[d.mainStat.type] || d.mainStat.type)}</option>`).join('')}</select></label>
    <button class="btn" id="whoGo">${h(t('who.go'))}</button></div><div id="whoList"><p class="hint">${h(t('who.hint'))}</p></div>`;
  $('#whoDisc').addEventListener('change', (e) => renderWhoFits(e.target.value));
  $('#whoGo').addEventListener('click', async (e) => {
    const disc = discs.find(([k]) => k === $('#whoDisc').value)?.[1]; if (!disc) return;
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = t('cmp.calculating');
    const list = $('#whoList');
    const rows = [];
    for (const b of S.builds.values()) {
      const r = b.result;
      if (!r || r.composite?.rating?.grade === 'INCOMPLETE' || !r.discs || Object.keys(r.discs).length < 6) continue;
      const base = buildInputOf(r.agent.id);
      try {
        const x = await window.zzz.evaluate({ ...base, discs: { ...base.discs, [disc.slot]: disc } });
        if (x.composite.rating.grade === 'INCOMPLETE') continue;
        rows.push({ id: r.agent.id, name: r.agent.name, before: r.composite.score, after: x.composite.score, grade: x.composite.rating, ds: x.discScores[disc.slot], same: r.discs[disc.slot]?.uid && r.discs[disc.slot].uid === disc.uid });
      } catch { /* skip that agent */ }
    }
    rows.sort((a, b) => (b.after - b.before) - (a.after - a.before));
    if (!list.isConnected) return;
    btn.disabled = false; btn.textContent = t('who.go');
    list.innerHTML = !rows.length ? `<p class="hint">${h(t('who.none'))}</p>` : `<table class="stats cmp-table who-table"><tr><th>${h(t('who.agent'))}</th><td class="hint">${h(t('cmp.colRating'))}</td><td class="hint">${h(t('cmp.colBuild'))}</td><td class="hint">${h(t('cmp.colChange'))}</td><td></td></tr>
      ${rows.slice(0, 8).map((x) => { const d = Math.round((x.after - x.before) * 10) / 10; return `<tr class="${d > 0 ? 'win' : ''}"><th>${h(x.name)}${x.same ? ` <span class="hint">${h(t('who.hasIt'))}</span>` : ''}</th><td>${chip(x.ds?.rating)} ${h(Math.round(x.ds?.score ?? 0))} pts</td><td>${h(x.after)} ${chip(x.grade)}</td><td class="${d > 0 ? 'met' : d < 0 ? 'miss' : ''}">${d > 0 ? '+' : ''}${h(d)}</td><td><button class="btn small ghost" data-who-for="${h(x.id)}">${h(t('who.use'))}</button></td></tr>`; }).join('')}</table>
      <p class="hint">${h(t('who.note'))}</p>`;
    list.querySelectorAll('[data-who-for]').forEach((b2) => b2.addEventListener('click', () => { S.cmp.forId = b2.dataset.whoFor; renderCompare(); }));
  });
}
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
  <section class="cmp-who" id="cmpWho"></section>
  <div class="drop-hint">${h(t('cmp.dropHint'))}</div>`;
  bindCompare();
  computeCompare();
  renderWhoFits();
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
  const el = $('#farmList');
  let r;
  try { r = await window.zzz.computeFarm(); } catch (e) {
    if (el.isConnected) el.innerHTML = `<p class="notice">${h(cleanErr(e))}</p>`;
    return;
  }
  if (!el.isConnected) return;
  if (!r.agentsUsed) { el.innerHTML = `<p class="notice">${h(t(window.__apk ? 'farm.needApk' : 'farm.need'))}</p>`; return; }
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
