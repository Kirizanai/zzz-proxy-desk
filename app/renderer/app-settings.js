'use strict';
// ZZZ - Proxy Desk window, part of app.js split in 1.19.0: Agentes nuevos, sending builds to the phone, codes, Ajustes, transparency, routing and start-up.
// Plain scripts loaded in order (index.html): they share app.js's globals (S, h, t, render…).
// ------------------------------------------------------------ plan for agents you do not have yet
async function renderNewAgents() {
  const offline = !!window.__apk;
  const title = t(offline ? 'plan.titleApk' : 'plan.title');
  let list = offline ? null : S.planList;
  if (!list) {
    try { list = await window.zzz.planList(); } catch (e) {
      if (S.view === 'newagents' && $('#main')) $('#main').innerHTML = `<p class="notice">${h(cleanErr(e))}</p>`;
      return;
    }
    if (!offline) S.planList = list;
  }
  if (S.view !== 'newagents' || !$('#main')) return; // the page may be reloading while the list was on its way
  const sel = S.planSel && list.some((a) => a.id === S.planSel) ? S.planSel : list[0]?.id || null;
  S.planSel = sel;
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(title)}</h2><p class="cap-steps">${h(t(offline ? 'plan.stepsApk' : 'plan.steps'))}</p></div></section>
    ${!list.length ? `<p class="notice">${h(t(offline ? 'plan.noneApk' : 'plan.none'))}</p>` : `<div class="plan-wrap">
      <nav class="plan-list" aria-label="${h(title)}">${list.map((a) => `<button type="button" class="plan-agent" data-plan="${h(a.id)}" aria-current="${a.id === sel}">
        ${a.icon ? `<img src="${h(img(a.icon))}" alt="">` : '<span class="noimg"></span>'}<span>${h(a.name)}</span>${a.isNew ? `<span class="state todo">${h(t('plan.new'))}</span>` : ''}</button>`).join('')}</nav>
      <section class="plan-body" id="planBody"><p class="hint">${h(t('dl.refreshing'))}</p></section></div>`}`;
  $('#main').querySelectorAll('[data-plan]').forEach((b) => b.addEventListener('click', () => { S.planSel = b.dataset.plan; renderNewAgents(); }));
  if (!sel) return;
  const planBody = $('#planBody');
  let p;
  try { p = await window.zzz.planGet(sel); } catch (e) {
    if (planBody.isConnected) planBody.innerHTML = `<p class="notice">${h(cleanErr(e))}</p>`;
    return;
  }
  if (!planBody.isConnected) return;
  const a = S.agentsById.get(sel) || {};
  const mains = p.slots.filter((x) => ['Drive4', 'Drive5', 'Drive6'].includes(x.slot)).map((x) => `<li><span>${h(t('disc.n', slotN(x.slot)))}</span><b>${h(orJoin(x.mains.map((m) => STAT[m] || m)))}</b></li>`).join('');
  const subs = (p.slots[0]?.subs || []).map((s) => `<span class="pill">${h(STAT[s] || s)}</span>`).join('');
  const g = p.guide;
  // The comparison table shows the official guide (and Prydwen's, when ticked); the team stays in its own card.
  const loadingGuide = !!(p.guideDue && window.zzz.planGuide);
  const planB = { guide: g || null, pcGuide: p.pcGuide || null, result: {}, officialNote: g || p.pcGuide ? '' : loadingGuide ? t('plan.guideLoading') : (p.guideError || '') };
  const teamHtml = (gd) => (gd?.team?.length ? `<div class="guide-grid" style="margin-top:12px"><div class="gcard"><h4>${h(t('guide.team'))}</h4><div class="team">${gd.team.map((m) => `<div class="mate"><b>${h(m.name)}</b>${m.alternates?.length ? `<div class="alt">${h(t('guide.orAlt', m.alternates.map((x) => x.name).join(', ')))}</div>` : ''}</div>`).join('')}</div></div></div>` : '');
  const team = `<div id="planTeam">${teamHtml(g)}</div>`;
  planBody.innerHTML = `<div class="plan-head">${a.icon ? `<img src="${h(img(a.icon))}" alt="">` : ''}<div><h3>${h(a.name || sel)}</h3><span class="hint">${h(elementName(a.element))}, ${h(roleName(a.specialty))}</span></div></div>
    <div class="guide-grid">
      <div class="gcard"><h4>${h(t('plan.mains'))}</h4><ul class="plan-mains">${mains}</ul></div>
      <div class="gcard"><h4>${h(t('plan.subs'))}</h4><div class="pills">${subs}</div></div>
    </div>
    ${compareSection(planB, sel)}${team}
    <div class="gcard" id="planMats" style="margin-top:12px"><h4>${h(t('plan.mats'))}</h4>${offline
      ? `<p class="hint">${h(t('cmp.calculating'))}</p>`
      : `<div><button class="btn small" id="planCalc" ${S.store.hoyolab?.connected ? '' : 'disabled'}>${h(t('plan.calc'))}</button></div>`}</div>`;
  if ($('#gcBox')) wireCompare(sel, planB);
  // The official guide arrives after the plan is on screen (kept 3 days by the PC side).
  if (loadingGuide) {
    window.zzz.planGuide(sel).then((r) => {
      if (S.planSel !== sel || !$('#planTeam')?.isConnected) return;
      planB.guide = r.guide || planB.guide; planB.officialNote = planB.guide ? '' : (r.guideError || '');
      if (!$('#gcBox') && planB.guide) { $('#planTeam').insertAdjacentHTML('beforebegin', compareSection(planB, sel)); wireCompare(sel, planB); } else gcRefresh(sel);
      $('#planTeam').innerHTML = teamHtml(planB.guide);
    }).catch(() => {});
  }
  const matsEl = $('#planMats');
  const loadMats = async () => {
    const m = await window.zzz.planMats(sel);
    if (!matsEl.isConnected) return;
    const fmtN = (n) => Number(n).toLocaleString(loc());
    const rows = m.rows || [];
    const heading = `<h4>${h(t('plan.mats'))}</h4>`;
    const note = m.staticTotals ? `<p class="hint">${h(t(rows.length ? 'plan.staticTotals' : 'plan.noMats'))}</p>` : '';
    matsEl.innerHTML = `${heading}${note}${m.staticTotals && !rows.length ? '' : `<table class="mats"><thead><tr><th>${h(t('mats.material'))}</th><th style="text-align:right">${h(t(m.staticTotals ? 'plan.total' : 'mats.need'))}</th>${m.staticTotals ? '' : `<th style="text-align:right">${h(t('mats.have'))}</th><th style="text-align:right">${h(t('mats.missing'))}</th>`}</tr></thead><tbody>
      ${rows.map((x) => `<tr><td>${x.icon ? `<img src="${h(x.icon)}" alt="">` : ''}${h(x.name)}</td><td class="n">${h(fmtN(x.need))}</td>${m.staticTotals ? '' : `<td class="n">${h(fmtN(x.have))}</td><td class="n ${x.missing ? 'miss' : ''}">${h(fmtN(x.missing))}</td>`}</tr>`).join('')}</tbody></table>`}`;
  };
  if (offline) {
    try { await loadMats(); } catch (err) {
      if (matsEl.isConnected) matsEl.innerHTML = `<h4>${h(t('plan.mats'))}</h4><p class="hint">${h(cleanErr(err))}</p>`;
    }
    return;
  }
  $('#planCalc').addEventListener('click', async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    button.textContent = t('guide.calcBusy');
    try { await loadMats(); } catch (err) {
      if (!button.isConnected) return;
      toast(cleanErr(err), 'warn');
      button.disabled = false;
      button.textContent = t('plan.calc');
    }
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
  const canSend = n || S.store.hoyolab?.connected || S.signals?.view;
  const left = () => Math.max(0, Math.round((st.expires - Date.now()) / 1000));
  const body = st.phase === 'waiting'
    ? `<div class="mob-qr"><img src="${h(st.qr)}" alt="${h(t('xfer.qrAlt'))}">
        <div class="mob-info"><p>${h(t('xfer.scanHint'))}</p><p class="hint" id="xferLeft">${h(t('xfer.waiting', mmss(left())))}</p>
        ${st.where?.length ? `<p class="hint xfer-where">${h(t('xfer.where', st.where.join(', ')))}</p>` : ''}
        <div class="row-btns" style="justify-content:flex-start"><button class="btn small" id="xferCancel">${h(t('xfer.cancel'))}</button></div></div></div>`
    : `${st.msg ? `<p class="${st.ok ? 'ok-txt' : 'warn-txt'}">${h(st.msg)}</p>` : ''}
      <div class="row-btns" style="justify-content:flex-start"><button class="btn ${st.ok ? '' : 'primary'}" id="xferStart" ${canSend ? '' : 'disabled'}>${h(t(st.phase === 'idle' ? 'xfer.show' : 'xfer.again'))}</button></div>`;
  el.innerHTML = `<h4>${h(t('xfer.title'))}</h4><p>${h(t('xfer.intro', n))}</p>${body}<p class="hint">${h(canSend ? t('xfer.pairHint') : t('xfer.empty'))}</p><div id="pairedPhones"></div>`;
  renderPairedPhones($('#pairedPhones'));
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

async function renderPairedPhones(el) {
  if (!el || !window.zzz.transferPairs) return;
  try {
    const pairs = await window.zzz.transferPairs();
    if (!el.isConnected || !pairs.length) return;
    el.innerHTML = `<h4>${h(t('xfer.pairedPhones'))}</h4>${pairs.map((pair) =>
      `<div class="row-btns"><span>${h(pair.device || t('xfer.unknownPhone'))} · ${h(ago(pair.pairedAt))}</span>
      <button type="button" class="btn small" data-revoke-phone="${h(pair.id)}">${h(t('xfer.forget'))}</button></div>`).join('')}`;
    el.querySelectorAll('[data-revoke-phone]').forEach((button) => button.addEventListener('click', async () => {
      button.disabled = true;
      try { await window.zzz.transferRevoke(button.dataset.revokePhone); renderTransferSection(); }
      catch (error) { toast(cleanErr(error), 'warn'); button.disabled = false; }
    }));
  } catch (error) {
    if (el.isConnected) el.textContent = cleanErr(error);
  }
}

function syncSummaryHTML() {
  const result = S.pcSync;
  if (!result?.at) return '';
  const groups = [['added', 'xfer.newBuilds'], ['updated', 'xfer.changedBuilds'], ['removed', 'xfer.removedBuilds']];
  const rows = groups.filter(([key]) => result[key]?.length).map(([key, label]) =>
    `<p><b>${h(t(label))}</b> · ${h(result[key].join(', '))}</p>`).join('');
  return `<p class="hint">${h(t('xfer.lastSync', ago(result.at)))}</p>
    ${rows || result.signals ? `<details><summary>${h(t('xfer.summary'))}</summary>${rows}
      ${result.signals ? `<p>${h(t('xfer.gotSignals', result.signals))}</p>` : ''}</details>` : `<p>${h(t('xfer.unchanged'))}</p>`}`;
}

let phoneSyncBusy = false;
async function scanFromPc(btn, scan = true) {
  const action = scan ? window.zzz.transferScan : window.zzz.transferSync;
  if (!action || btn?.disabled || phoneSyncBusy) return;
  phoneSyncBusy = true;
  const label = btn?.textContent;
  if (btn) { btn.disabled = true; btn.textContent = t('xfer.reading'); }
  try {
    const r = await action();
    if (r) {
      S.pcBuilds = r.pcBuilds;
      S.pcPlayer = r.pcPlayer;
      S.pcSync = r;
      S.planList = null;
      S.signals = await window.zzz.signalsGet();
      if (r.added.length || r.updated.length) toast(t('xfer.got', r.added.length + r.updated.length, r.added.length, r.updated.length));
      else if (r.removed.length) toast(t('xfer.removedBuilds') + ' · ' + r.removed.join(', '));
      else if (!r.signals) toast(t('xfer.unchanged'));
      if (r.signals) toast(t('xfer.gotSignals', r.signals));
      if (S.view === 'empty' && S.pcBuilds.length) S.view = 'builds';
      renderRoster();
      render();
    }
  } catch (err) { toast(cleanErr(err), 'warn'); }
  finally {
    phoneSyncBusy = false;
    if (btn?.isConnected) { btn.disabled = false; btn.textContent = label; }
  }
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
// Phone reminders: real notifications, worked out from what the PC sent (battery, Shiyu / Deadly Assault).
function remindCardApk(c) {
  const r = { battery: false, batteryAt: 220, challenges: false, days: 2, time: '21:00', ...(c.remind || {}) };
  return `<section class="gcard" id="remSec"><h4>${h(t('rem.title'))}</h4>
    <div class="set-row"><label class="check"><input type="checkbox" id="remBatt" ${r.battery ? 'checked' : ''}> ${h(t('rem.batt'))}</label>
      <input type="number" id="remBattAt" min="20" max="240" value="${h(r.batteryAt)}" aria-label="${h(t('rem.batt'))}"></div>
    <label class="check"><input type="checkbox" id="remCh" ${r.challenges ? 'checked' : ''}> ${h(t('rem.ch'))}</label>
    <div class="set-row"><label>${h(t('set.chalDays'))} <select id="remDays">${[1, 2, 3].map((n) => `<option value="${n}" ${Number(r.days) === n ? 'selected' : ''}>${h(t('set.chalN', n))}</option>`).join('')}</select></label>
      <input type="time" id="remTime" value="${h(r.time)}" aria-label="${h(t('set.chalTime'))}"></div>
    <p class="hint">${h(t('rem.hint'))}</p>
    <div id="remState" class="hint"></div><ul class="md-list" id="remNext"></ul></section>`;
}
async function renderRemindState() {
  const box = $('#remState'); if (!box || !window.zzz.remindState) return;
  const st = await window.zzz.remindState().catch(() => ({ enabled: false }));
  const on = S.store.settings?.remind?.battery || S.store.settings?.remind?.challenges;
  box.innerHTML = on && !st.enabled ? `<span class="warn-txt">${h(t('rem.off'))}</span> <button class="btn small" id="remAsk">${h(t('rem.allow'))}</button>` : '';
  $('#remAsk')?.addEventListener('click', async () => { await window.zzz.remindAsk(); renderRemindState(); });
  const next = await window.zzz.remindPreview().catch(() => []);
  const ul = $('#remNext'); if (!ul) return;
  ul.innerHTML = on ? (next.length ? next.map((x) => `<li><span>${h(x.title)}</span><span class="n">${h(actWhen(x.at))}</span></li>`).join('') : `<li><span class="hint">${h(t('rem.none'))}</span></li>`) : '';
}
function bindRemindApk() {
  const save = async (patch) => {
    const cur = { battery: false, batteryAt: 220, challenges: false, days: 2, time: '21:00', ...(S.store.settings?.remind || {}) };
    const next = { ...cur, ...patch };
    S.store.settings = { ...S.store.settings, remind: next };
    await window.zzz.setSettings({ settings: { remind: patch } });
    // Turning one on asks Android for permission to show notifications (Android 13 and newer).
    if ((patch.battery || patch.challenges) && window.zzz.remindState) { const st = await window.zzz.remindState(); if (!st.enabled && st.canAsk) await window.zzz.remindAsk(); }
    setTimeout(renderRemindState, 200);
  };
  $('#remBatt')?.addEventListener('change', (e) => save({ battery: e.target.checked }));
  $('#remBattAt')?.addEventListener('change', (e) => save({ batteryAt: Number(e.target.value) }));
  $('#remCh')?.addEventListener('change', (e) => save({ challenges: e.target.checked }));
  $('#remDays')?.addEventListener('change', (e) => save({ days: Number(e.target.value) }));
  $('#remTime')?.addEventListener('change', (e) => { if (/^\d{2}:\d{2}$/.test(e.target.value)) save({ time: e.target.value }); });
  renderRemindState();
}
// New agents found by the phone itself (once a week, or "Buscar ahora").
function gameBodyApk(v) {
  if (!v) return '';
  const lines = [];
  if (v.at) lines.push(t('gd.last', ago(new Date(v.at).toISOString())));
  if (v.error) lines.push(v.error);
  else if (v.at) lines.push(v.added?.length ? t('gd.found', v.added.join(', ')) : t('gd.none'));
  if (v.provisional?.length) lines.push(t('gd.have', v.provisional.join(', ')));
  if (S.store.settings?.updates?.check === false) lines.push(t('gd.off'));
  return lines.map((l) => `<p class="hint">${h(l)}</p>`).join('');
}
function bindGameApk() {
  window.zzz.gameCheck?.().then((v) => { const b = $('#gdBody'); if (b) b.innerHTML = gameBodyApk(v); }).catch(() => {});
  $('#gdCheck')?.addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true; b.textContent = t('gd.checking');
    let v = null;
    try { v = await window.zzz.gameUpdate(); } catch (err) { toast(cleanErr(err), 'warn'); }
    if (!b.isConnected) return;
    b.disabled = false; b.textContent = t('gd.check');
    const body = $('#gdBody'); if (body && v) body.innerHTML = gameBodyApk(v);
    if (v && !v.error && !v.added?.length) toast(t('gd.none'));
  });
}

// HoYoLAB signed in on the phone itself (for people without a PC). Read only; closed by itself after 30 days
// without opening the app. What the PC sends keeps working the same, with or without it.
function hoyoCardApk() {
  const st = S.store.hoyolab || {};
  if (!st.connected) {
    return `<section class="gcard" id="hoyoApk"><h4>${h(t('hoyo.a.title'))}</h4>
      <p>${h(t('hoyo.a.intro'))}</p>
      <p class="hint${S.store.hoyolab?.pcHoyo ? ' warn-txt' : ''}">${h(t(S.store.hoyolab?.pcHoyo ? 'hoyo.a.pcOn' : 'hoyo.a.withPc'))}</p>
      ${st.lastError ? `<p class="hint warn-txt">${h(st.lastError.msg)}</p>` : ''}
      <div class="row-btns" style="justify-content:flex-start"><button type="button" class="btn primary" data-go="hoyo">${h(t('hoyo.connect'))}</button></div>
      <p class="hint">${h(t('hoyo.a.safe'))}</p></section>`;
  }
  const uid = String(st.uid || '');
  return `<section class="gcard" id="hoyoApk"><h4>${h(t('hoyo.a.title'))}</h4>
    <p><b>${h(st.nickname || t('hoyo.connected'))}</b> <span class="hint">UID ${h(uid.slice(0, 2) + '•'.repeat(Math.max(0, uid.length - 4)) + uid.slice(-2))}</span></p>
    <p class="hint">${h(st.lastSync ? t('hoyo.synced', ago(st.lastSync)) : t('hoyo.notSynced'))}</p>
    ${st.lastError ? `<p class="hint warn-txt">${h(t('hoyo.lastTry', ago(st.lastError.t), st.lastError.msg))}</p>` : ''}
    <div class="row-btns" style="justify-content:flex-start"><button type="button" class="btn primary" id="hoyoApkSync">${h(t('hoyo.sync'))}</button>
      <button type="button" class="btn ghost" id="hoyoApkOut">${h(t('hoyo.disconnect'))}</button></div>
    <p class="hint">${h(t('hoyo.a.readOnly'))}</p><p class="hint">${h(t('hoyo.a.auto'))}</p></section>`;
}
function bindHoyoApk() {
  $('#hoyoApkSync')?.addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true; b.textContent = t('hoyo.reading');
    await hoyoSync();
    window.zzz.fetchNotes?.().catch(() => {}); window.zzz.signalsFetch?.().catch(() => {});
    if (S.view === 'settings') renderSettingsApk();
  });
  $('#hoyoApkOut')?.addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try {
      await window.zzz.hoyoLogout();
      S.store.hoyolab = await window.zzz.hoyoStatus();
      toast(t('hoyo.a.out'));
    } catch (err) { toast(cleanErr(err), 'err'); }
    if (S.view === 'settings') renderSettingsApk();
  });
}

// Ajustes → Aspecto, on the PC and on the phone.
function lookCardHTML(c) {
  const look = { theme: 'neon', motion: true, ...(c.look || {}) };
  const sw = { neon: '#d7ff1e', ...THEME_COLOR };
  return `<section class="gcard" id="lookSec"><h4>${h(t('look.title'))}</h4>
      <div class="look-themes" role="radiogroup" aria-label="${h(t('look.theme'))}">
        ${['neon', 'fire', 'ice', 'electric', 'ether', 'physical', 'auto'].map((k) => `<button type="button" class="look-th ${look.theme === k ? 'on' : ''}" role="radio" aria-checked="${look.theme === k}" data-theme-pick="${k}"><i style="${k === 'auto' ? '' : `background:${sw[k]}`}" class="${k === 'auto' ? 'auto' : ''}"></i><span>${h(t(`look.th.${k}`))}</span></button>`).join('')}
      </div>
      <p class="hint">${h(t('look.hint'))}</p>
      <label class="check"><input type="checkbox" id="lookMotion" ${look.motion !== false ? 'checked' : ''}> ${h(t(window.__apk ? 'look.motionApk' : 'look.motion'))}</label></section>`;
}
async function saveLook(patch) {
  S.store.settings = { ...S.store.settings, look: { ...S.store.settings?.look, ...patch } };
  await window.zzz.setSettings({ settings: { look: patch } });
  applyLook();
}
function bindLook() {
  $('#main').querySelectorAll('[data-theme-pick]').forEach((b) => b.addEventListener('click', async () => { await saveLook({ theme: b.dataset.themePick }); const k = b.dataset.themePick; renderSettings(); $('#lookSec')?.scrollIntoView({ block: 'nearest' }); $(`[data-theme-pick="${k}"]`)?.focus({ preventScroll: true }); }));
  $('#lookMotion')?.addEventListener('change', (e) => saveLook({ motion: e.target.checked }));
}
function renderSettingsApk() {
  const c = S.store.settings || {};
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(t('set.title'))}</h2></div></section>
  <div class="set-list">
    ${newsCard('settings')}
    ${hoyoCardApk()}
    <section class="gcard"><h4>${h(t('xfer.apkTitle'))}</h4>
      <p>${h(t('xfer.apkIntro'))}</p>
      <div class="row-btns" style="justify-content:flex-start"><button type="button" class="btn primary" id="xferScan">${h(t('xfer.scan'))}</button>
        <button type="button" class="btn" id="xferSync" hidden>${h(t('xfer.syncPc'))}</button>
        <button type="button" class="btn small ghost" id="xferForget" hidden>${h(t('xfer.forget'))}</button></div>
      ${syncSummaryHTML()}<p class="hint">${h(t('xfer.apkSafe'))}</p>
      <label class="check"><input type="checkbox" id="setAutoSync" ${c.autoSync !== false ? 'checked' : ''}> ${h(t('xfer.autoOn'))}</label>
      <p class="hint">${h(t('xfer.autoHint'))}</p>${S.pcSync?.autoError ? `<p class="hint warn-txt">${h(t('xfer.autoErr', S.pcSync.autoError))}</p>` : ''}</section>
    ${remindCardApk(c)}
    <section class="gcard"><h4>${h(t('set.lang'))}</h4>
      <div class="seg" role="group" aria-label="${h(t('set.lang'))}">
        <button type="button" class="btn ${c.lang !== 'en' ? 'primary' : ''}" data-lang="es" aria-pressed="${c.lang !== 'en'}">Español</button>
        <button type="button" class="btn ${c.lang === 'en' ? 'primary' : ''}" data-lang="en" aria-pressed="${c.lang === 'en'}">English</button>
      </div>
      <p class="hint">${h(t('apk.langHint'))}</p></section>
    ${lookCardHTML(c)}
    ${updSettingsCard()}
    <section class="gcard" id="gdSec"><h4>${h(t('gd.title'))}</h4><p>${h(t('gd.text'))}</p><div id="gdBody"></div>
      <div class="row-btns" style="justify-content:flex-start"><button type="button" class="btn small" id="gdCheck">${h(t('gd.check'))}</button></div></section>
    <section class="gcard"><h4>${h(t('apk.about'))}</h4>
      <p>${h(t('apk.aboutText', S.version || '—', S.dataStatus?.dataDate || '—'))}</p>
      <p class="hint">${h(t('apk.aboutHint'))}</p></section>
    ${privacyCards().join('')}
  </div>`;
  bindUpd($('#updSec')?.parentElement);
  bindNews($('#main'));
  bindLook();
  bindHoyoApk();
  bindGameApk();
  renderActivity(); renderMyData();
  const sync = $('#xferSync');
  const forget = $('#xferForget');
  window.zzz.transferPairing?.().then(({ paired }) => {
    if (sync?.isConnected) { sync.hidden = !paired; forget.hidden = !paired; }
  }).catch((error) => toast(cleanErr(error), 'warn'));
  $('#xferScan')?.addEventListener('click', (e) => scanFromPc(e.currentTarget));
  $('#setAutoSync')?.addEventListener('change', (e) => { S.store.settings = { ...S.store.settings, autoSync: e.target.checked }; window.zzz.setSettings({ settings: { autoSync: e.target.checked } }); });
  bindRemindApk();
  sync?.addEventListener('click', (e) => scanFromPc(e.currentTarget, false));
  forget?.addEventListener('click', async () => {
    forget.disabled = true;
    try { await window.zzz.transferForget(); renderSettingsApk(); }
    catch (error) { toast(cleanErr(error), 'warn'); forget.disabled = false; }
  });
  $('#main').querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', async () => {
    if (b.dataset.lang === (S.store.settings?.lang || 'es')) return;
    S.store.settings = { ...c, lang: b.dataset.lang };
    await window.zzz.setSettings({ settings: { lang: b.dataset.lang } });
    window.__lang = b.dataset.lang;
    applyStatic(); renderUidStatus(); renderRoster(); render();
  }));
}
// ------------------------------------------------------------ transparency: live line, activity, your data
// The sidebar says what the app is contacting right now (or that it is not contacting anything); a click opens the
// full log in Ajustes. The log and the data card read the main process (PC) or the phone bridge.
const actPurpose = (p) => (I18N[`act.p.${p}`] ? t(`act.p.${p}`) : t('act.p.other'));
const actAvailable = () => typeof window.zzz?.activityGet === 'function';
let netLiveIdle = null;
function renderNetLive(v) {
  const el = $('#netLive'); if (!el || !actAvailable()) return;
  el.hidden = false;
  clearTimeout(netLiveIdle);
  const busy = v && (v.active > 0 || Date.now() - (v.at || 0) < 1500);
  el.classList.toggle('on', !!busy);
  el.innerHTML = busy
    ? `<i aria-hidden="true"></i><span>${h(t('live.now', v.host))}</span><small>${h(actPurpose(v.purpose))}</small>`
    : `<i aria-hidden="true"></i><span>${h(t('live.idle'))}</span><small>${h(t('live.open'))}</small>`;
  if (busy) netLiveIdle = setTimeout(() => renderNetLive({ ...v, active: 0, at: 0 }), 1600);
}
function actWhen(ms) { const d = new Date(ms); return d.toLocaleString(loc(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); }
function fmtBytes(n) { return n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} B`; }
function privacyCards() {
  if (!actAvailable()) return [];
  const pc = !window.__web;
  const facts = (pc ? ['does1', 'does2', 'does3', 'does4', 'never1', 'never2', 'never3'] : ['does1apk', 'does2apk', 'does4', 'never1', 'never2apk', 'never3']).map((k) => `<li class="${k.startsWith('never') ? 'no' : 'yes'}">${h(t(`pv.${k}`))}</li>`).join('');
  return [
    `<section class="gcard pv-card"><h4>${h(t('pv.title'))}</h4><ul class="pv-facts">${facts}</ul></section>`,
    // Closed until opened (or until "Ver actividad" in the sidebar brings you here).
    `<section class="gcard pv-card" id="actSec"><details id="actDetails" class="act-details" ${actKeep ? 'open' : ''}><summary><h4>${h(t('act.title'))}</h4><span class="hint act-open">${h(t('act.show'))}</span></summary><p class="hint">${h(t('act.hint'))}</p><div id="actBody"><p class="hint">${h(t('cmp.calculating'))}</p></div></details></section>`,
    `<section class="gcard pv-card" id="myDataSec"><h4>${h(t('md.title'))}</h4><div id="myDataBody"><p class="hint">${h(t('cmp.calculating'))}</p></div></section>`,
  ];
}
async function renderActivity({ all = false } = {}) {
  const box = $('#actBody'); if (!box) return;
  let a; try { a = await window.zzz.activityGet(); } catch (e) { box.innerHTML = `<p class="hint">${h(cleanErr(e))}</p>`; return; }
  if (!box.isConnected) return;
  const sum = a.summary || [];
  const rows = (a.entries || []).slice(0, all ? 400 : 12);
  box.innerHTML = !sum.length ? `<p class="hint">${h(t('act.none'))}</p>` : `
    <table class="act-sum"><thead><tr><th>${h(t('act.site'))}</th><th>${h(t('act.for'))}</th><th>${h(t('act.times'))}</th><th>${h(t('act.last'))}</th></tr></thead>
    <tbody>${sum.map((x) => `<tr><td class="act-host">${h(x.host)}</td><td>${h(x.purposes.map(actPurpose).join(', '))}</td><td class="n">${h(x.count)}×${x.failed ? ` <span class="act-bad" title="${h(t('act.failed'))}">(${h(x.failed)} ✗)</span>` : ''}</td><td>${h(actWhen(x.last))}</td></tr>`).join('')}</tbody></table>
    <h5 class="act-sub">${h(t(all ? 'act.allTitle' : 'act.recent'))}</h5>
    <ul class="act-list">${rows.map((e) => `<li class="${e.ok ? '' : 'bad'}"><span class="when">${h(actWhen(e.t))}</span><span class="act-host">${h(e.host)}</span><span>${h(actPurpose(e.purpose))}${e.count > 1 ? ` ×${h(e.count)}` : ''}</span><span class="res" ${e.error ? `title="${h(e.error)}"` : ''}>${e.ok ? h(t('act.ok')) : h(e.status ? `HTTP ${e.status}` : t('act.noConn'))}</span></li>`).join('')}</ul>
    <div class="toolbar">${!all && (a.entries || []).length > rows.length ? `<button class="btn small ghost" id="actAll">${h(t('act.showAll', a.entries.length))}</button>` : ''}<button class="btn small ghost" id="actClear">${h(t('act.clear'))}</button></div>`;
  $('#actAll')?.addEventListener('click', () => renderActivity({ all: true }));
  $('#actClear')?.addEventListener('click', async () => { await window.zzz.activityClear(); renderActivity(); });
}
async function renderMyData() {
  const box = $('#myDataBody'); if (!box) return;
  let d; try { d = await window.zzz.myDataInfo(); } catch (e) { box.innerHTML = `<p class="hint">${h(cleanErr(e))}</p>`; return; }
  if (!box.isConnected) return;
  box.innerHTML = `${d.dir ? `<p class="hint">${h(t('md.where'))} <code class="md-dir">${h(d.dir)}</code></p>` : `<p class="hint">${h(t('md.whereApk'))}</p>`}
    <ul class="md-list">${(d.items || []).map((x) => `<li><span>${h(t(`md.i.${x.what}`))}</span><span class="n">${h(fmtBytes(x.bytes))}</span></li>`).join('')}</ul>
    ${d.captures ? `<p class="hint">${h(t('md.captures', d.captures))}</p>` : ''}
    <p class="hint">${h(t(window.__web ? 'md.noCloudApk' : 'md.noCloud'))}</p>
    <div class="toolbar">${window.zzz.myDataOpen ? `<button class="btn small" id="mdOpen">${h(t('md.open'))}</button>` : ''}<button class="btn small" id="mdExport">${h(t('md.export'))}</button><button class="btn small ghost danger" id="mdWipe">${h(t('md.wipe'))}</button></div>
    <p class="hint md-confirm" id="mdConfirm" hidden></p>`;
  $('#mdOpen')?.addEventListener('click', () => window.zzz.myDataOpen());
  $('#mdExport').addEventListener('click', async () => { const p = await window.zzz.myDataExport(); if (p) toast(t('md.exported', p)); });
  $('#mdWipe').addEventListener('click', async (e) => {
    // The PC asks with a Windows dialog; the phone asks here, with a second tap.
    if (!window.__web) { await window.zzz.myDataWipe(); return; }
    const btn = e.currentTarget;
    if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = t('md.wipeSure'); const c = $('#mdConfirm'); c.hidden = false; c.textContent = t('md.wipeDetailApk'); return; }
    await window.zzz.myDataWipe();
  });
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
  const lookCard = lookCardHTML(c);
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
  const chs = { enabled: true, days: 2, time: '21:00', ...(c.challenges || {}) };
  const chCard = `<section class="gcard"><h4>${h(t('set.chal'))}</h4>
      <label class="check"><input type="checkbox" id="setChOn" ${chs.enabled !== false ? 'checked' : ''}> ${h(t('set.chalOn'))}</label>
      <div class="set-row"><label>${h(t('set.chalDays'))} <select id="setChDays">${[1, 2, 3].map((n) => `<option value="${n}" ${Number(chs.days) === n ? 'selected' : ''}>${h(t('set.chalN', n))}</option>`).join('')}</select></label>
        <input type="time" id="setChTime" value="${h(chs.time || '21:00')}" aria-label="${h(t('set.chalTime'))}"></div>
      <p class="hint">${h(t('set.chalHint'))}</p></section>`;
  const ciCard = `<section class="gcard"><h4>${h(t('set.ci'))}</h4>
      <label class="check"><input type="checkbox" id="setCiAuto" ${c.checkin?.auto ? 'checked' : ''}> ${h(t('set.ciAuto'))}</label>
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
  const sesCard = pc ? `<section class="gcard"><h4>${h(t('set.ses'))}</h4>
      <label class="check"><input type="checkbox" id="setSesQuit" ${c.signOutOnQuit ? 'checked' : ''}> ${h(t('set.sesQuit'))}</label>
      <p class="hint">${h(t('set.sesHint'))}</p></section>` : '';
  const group = (key, title, cards) => `<div class="set-group g-${key}"><h3 class="section-title set-gh">${h(title)}</h3>${cards.filter(Boolean).join('')}</div>`;
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(t('set.title'))}</h2></div></section>
  <div class="set-wrap"><div class="set-list set-cols">
    ${group('general', t('set.g.general'), [newsCard('settings'), langCard, lookCard, windowCard, notifCard, pc ? updSettingsCard() : '', pc ? '<section class="gcard" id="xferSec"></section>' : ''])}
    ${group('dailies', t('set.g.dailies'), [battCard, remCard, wkCard, chCard, ciCard, showCard])}
    ${group('hoyo', t('set.g.hoyo'), [sesCard, sgCard, pc ? '<section class="gcard" id="codesSec"></section>' : ''])}
    ${actAvailable() ? group('privacy', t('set.g.privacy'), privacyCards()) : ''}
  </div></div>`;
  renderActivity(); renderMyData();
  bindNews($('#main'));
  const save = async (patch) => {
    const cur = S.store.settings || {};
    S.store.settings = { ...cur, ...patch, battery: { ...cur.battery, ...patch.battery }, reminder: { ...cur.reminder, ...patch.reminder }, dailies: { ...cur.dailies, ...patch.dailies }, checkin: { ...cur.checkin, ...patch.checkin }, weekly: { ...cur.weekly, ...patch.weekly }, challenges: { ...cur.challenges, ...patch.challenges }, signals: { ...cur.signals, ...patch.signals }, look: { ...cur.look, ...patch.look } };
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
  $('#setSesQuit')?.addEventListener('change', (e) => save({ signOutOnQuit: e.target.checked }));
  $('#setWkOn').addEventListener('change', (e) => save({ weekly: { enabled: e.target.checked } }));
  $('#setChOn')?.addEventListener('change', (e) => save({ challenges: { enabled: e.target.checked } }));
  $('#setChDays')?.addEventListener('change', (e) => save({ challenges: { days: Number(e.target.value) } }));
  $('#setChTime')?.addEventListener('change', (e) => { if (/^\d{2}:\d{2}$/.test(e.target.value)) save({ challenges: { time: e.target.value } }); });
  $('#setWkTime').addEventListener('change', (e) => { if (/^\d{2}:\d{2}$/.test(e.target.value)) save({ weekly: { time: e.target.value } }); });
  bindLook();
  $('#setTest')?.addEventListener('click', async () => { await window.zzz.testNotification(); toast(t('set.testSent')); });
  bindUpd($('#updSec')?.parentElement);
}

// ------------------------------------------------------------ routing
// Look (1.23): colour theme (neon, one per element, or automatic with the open agent's element) and animations.
const THEME_COLOR = { fire: '#ff5a2b', ice: '#7fe3f0', electric: '#3aa8ff', ether: '#ff4f8b', physical: '#f5c53d' };
function applyLook() {
  const L = S.store?.settings?.look || {};
  let c = THEME_COLOR[L.theme] || '';
  if (L.theme === 'auto' && S.view === 'build' && S.selected) { const a = S.agentsById?.get(String(S.selected)); c = ELEMENT_COLOR[a?.element] || ''; }
  const root = document.documentElement.style;
  if (c) { root.setProperty('--neon', c); root.setProperty('--neon-ink', '#121212'); } else { root.removeProperty('--neon'); root.removeProperty('--neon-ink'); }
  document.body.dataset.theme = L.theme || 'neon';
  document.body.classList.toggle('no-motion', L.motion === false);
}
let lastView = null;
// "Actividad de red" stays open when Ajustes is drawn again by itself (a sync or a data update finishing).
let actKeep = false;
function render() {
  applyLook();
  actKeep = lastView === 'settings:' && S.view === 'settings' && !!$('#actDetails')?.open;
  const changed = lastView !== `${S.view}:${S.view === 'build' ? S.selected : ''}`;
  lastView = `${S.view}:${S.view === 'build' ? S.selected : ''}`;
  renderView();
  const main = $('#main');
  if (!changed || !main || lessMotion()) return;
  // Slide in when the section changes, and big numbers count up to their value.
  main.classList.remove('view-in'); void main.offsetWidth; main.classList.add('view-in');
  main.addEventListener('animationend', (e) => { if (e.target === main) main.classList.remove('view-in'); }, { once: true });
  main.querySelectorAll('[data-count]').forEach((el) => countUp(el, el.dataset.count, 650, 120, el.dataset.countFmt === 'nf' ? nf : null));
}
function renderView() {
  closeSetPicker();
  document.querySelectorAll('[data-nav]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.nav === S.view || (['build', 'showcase'].includes(S.view) && b.dataset.nav === 'builds'))));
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
  if (S.view === 'showcase' && S.showcaseDetail) return renderBuild(S.showcaseDetail.build.agentId, S.showcaseDetail);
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
    if (r.stale) return;
    S.store.uid = uid;
    if (r.showcase) S.showcase = r.showcase;
    else Object.assign(S.store, { lastFetch: r.fetchedAt, player: r.player, ttl: r.ttl });
    await reloadBuilds();
    renderUidStatus();
    const changed = r.changes.length;
    toast(r.showcaseCount ? t('uid.read', r.showcaseCount, changed) : t('uid.emptyShowcase'), r.showcaseCount ? '' : 'warn');
    if (r.unknownAgentIds?.length) toast(t('uid.unknown', r.unknownAgentIds.length, r.unknownAgentIds.join(', ')), 'warn');
    if (r.showcase) S.view = 'builds';
    else if (!S.selected && S.builds.size) { S.selected = [...S.builds.keys()][0]; S.view = 'build'; }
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
  $('#main').addEventListener('click', (event) => {
    const button = event.target.closest('[data-showcase-clear]');
    if (button) void clearShowcase(button);
    const mine = event.target.closest('[data-showcase-mine]');
    if (mine) void setMine(mine);
  });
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
    if (S.view === 'showcase') { S.view = S.showcaseDetail?.from || 'builds'; renderRoster(); render(); window.scrollTo(0, 0); return true; }
    if (S.view !== 'builds' && S.view !== 'empty' && (S.builds.size || S.pcBuilds?.length || S.showcase)) { S.view = 'builds'; renderRoster(); render(); window.scrollTo(0, 0); return true; }
    if (!document.body.classList.contains('nav-open') && window.matchMedia('(max-width: 820px)').matches && S.view !== 'empty') { setNav(true); return true; }
    return false;
  };
  S.platform = d.platform;
  S.checkin = d.checkin || {};
  S.signals = d.signals || {};
  window.__lang = d.store.settings?.lang || 'es';
  applyStatic();
  S.builds = new Map(d.builds.map((b) => [b.agentId, b]));
  S.showcase = d.showcase || null;
  S.pcBuilds = d.pcBuilds || [];
  S.pcPlayer = d.pcPlayer || null;
  S.pcSync = d.sync || null;
  if (d.store.capturesDraft) {
    const cd = d.store.capturesDraft;
    S.cap = { ...S.cap, agentId: cd.agentId || '', wEngineId: cd.wEngineId || '', ref: cd.ref || 1, ms: cd.ms || 0, discs: cd.discs || {}, agentLocked: !!cd.agentId };
  }
  renderUidStatus();
  renderHoyo();
  renderDataStatus();
  if (S.builds.size) { S.selected = [...S.builds.values()].sort((a, b) => (b.result?.composite?.score ?? -1) - (a.result?.composite?.score ?? -1))[0].agentId; S.view = 'build'; }
  // The PC and the phone open on Inicio (the phone's comes from what the PC sent); the plain web version has none.
  if (window.__web && !window.__apk) {
    const bh = document.querySelector('.brand-home'); bh?.replaceWith(...bh.childNodes);
    document.querySelector('.tools [data-nav="home"]')?.remove();
    if (S.builds.size || S.pcBuilds.length || S.showcase) S.view = 'builds';
  } else if (!window.__apk || S.builds.size || S.pcBuilds.length || S.showcase || S.signals?.view) S.view = 'home'; // a phone with nothing yet keeps its welcome screen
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
    if (go === 'hoyoNotes') { const b = e.target.closest('[data-go]'); b.disabled = true; window.zzz.fetchNotes().catch((err) => toast(cleanErr(err), 'warn')).finally(() => { b.disabled = false; }); }
    if (go === 'capture') { S.view = 'capture'; render(); recomputeCapture(); }
    if (go === 'xfer') scanFromPc(e.target.closest('[data-go]'));
  });

  // share modal
  if (window.__apk) {
    $('#shareSend').hidden = false;
    $('#shareCopy').hidden = true;
    $('#shareSave').classList.remove('primary');
    $('#shareSend').addEventListener('click', () => exportBuildImage('share'));
    window.addEventListener('resize', fitSharePreview);
  }
  $('#shareClose').addEventListener('click', closeShare);
  $('#shareSave').addEventListener('click', async () => {
    if (window.__apk) return exportBuildImage('save');
    try { const p = await window.zzz.shareSave(await shareShot(), S.shareName); if (p) toast(t('share.saved', p)); } catch (e) { toast(cleanErr(e), 'warn'); }
  });
  $('#shareCopy').addEventListener('click', async () => { await window.zzz.shareCopy(await shareShot()); toast(t('share.copied')); });
  $('#shareModal').addEventListener('click', (e) => { if (e.target === $('#shareModal')) closeShare(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeShare(); closeSetPicker(); } });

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
  let captureReads = Promise.resolve();
  window.zzz.onCaptureResult((result) => {
    captureReads = captureReads.then(() => onCaptureResult(result))
      .catch((error) => toast(cleanErr(error), 'err'));
  });
  window.zzz.onCaptureStatus((st) => { S.cap.status = st; if (S.view === 'capture') renderCapture(); });
  window.zzz.onEnkaAuto(async (r) => {
    if (r.stale) return;
    if (r.showcase) { S.showcase = r.showcase; S.store.uid = r.showcase.uid; }
    else Object.assign(S.store, { lastFetch: r.fetchedAt, player: r.player });
    await reloadBuilds(); renderUidStatus();
    if (r.changes.length) { toast(t('uid.autoChanged', r.changes.length)); if (S.view === 'build') render(); }
    if (r.showcase && S.view === 'builds') render();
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
    if (window.__apk && ['home', 'settings', 'builds'].includes(S.view)) render();
    if (r.changes.length) { toast(t('hoyo.autoChanged', r.changes.length)); }
    if (['build', 'farm'].includes(S.view)) render();
  });
  window.zzz.onRefreshStatus((st) => {
    S.refreshAt = st.enabled ? st.nextAt : null;
    renderAutoStatus();
  });
  window.zzz.onRefreshError((m) => { S.refreshError = m; $('#autoStatus').textContent = t('side.scanFailed', m); });
  window.zzz.onNotes((n) => { S.notes = n; renderHoyo(); if (S.view === 'dailies') renderDailies(); if (window.__apk && S.view === 'home') render(); });
  // Phone: the paired PC's news arrive by themselves (auto-sync); only real changes are announced.
  window.zzz.onXferAuto?.((r) => {
    S.pcBuilds = r.pcBuilds; S.pcPlayer = r.pcPlayer; S.pcSync = r; S.planList = null;
    window.zzz.signalsGet().then((sg) => { S.signals = sg; });
    if (r.added.length || r.updated.length) toast(t('xfer.autoGot', r.added.length + r.updated.length));
    if (S.view === 'empty' && S.pcBuilds.length) S.view = 'builds';
    renderRoster(); if (!['settings', 'capture', 'compare'].includes(S.view)) render();
  });
  if (actAvailable()) {
    window.zzz.onNetLive?.((v) => renderNetLive(v));
    window.zzz.activityGet().then((a) => renderNetLive(a.live)).catch(() => renderNetLive(null));
    $('#netLive')?.addEventListener('click', () => { S.view = 'settings'; renderRoster(); render(); setTimeout(() => { const d = $('#actDetails'); if (d) d.open = true; $('#actSec')?.scrollIntoView({ block: 'start' }); }, 50); });
  }
  window.zzz.onNav((v) => { S.view = v; renderRoster(); render(); });
  window.zzz._ready?.(); // Android app: shared pictures can arrive now
  window.zzz.onCheckin((c) => { S.checkin = c; if (S.view === 'dailies') renderDailies(); if (window.__apk && S.view === 'home') render(); });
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
  // Once a minute, only while the window is visible (a minimized or tray app does no drawing).
  setInterval(() => { if (document.hidden) return; if (S.view === 'dailies') renderDailies({ soft: true }); else if (S.notes?.notes) renderHoyo(); }, 60_000);
  setInterval(() => { if (!document.hidden) renderUidStatusSoft(); }, 60_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { renderUidStatusSoft(); if (S.notes?.notes) renderHoyo(); } });
  window.zzz.uiReady?.();
}
function renderUidStatusSoft() {
  const scan = S.showcase || (window.__web ? S.store : null);
  const at = scan?.fetchedAt || scan?.lastFetch;
  $('#uidStatus').textContent = at
    ? `${scan.player?.name ? t('side.player', scan.player.name, scan.player.level) : ''}${t('side.lastScan', ago(at))}`
    : t('side.uidHint');
}
function renderAutoStatus() {
  $('#autoStatus').textContent = S.refreshAt ? t('side.nextScan', new Date(S.refreshAt).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' })) : '';
}

boot().catch((e) => { document.body.innerHTML = `<pre style="padding:20px;color:#ff6b6b">${h(e.stack || e)}</pre>`; });
