'use strict';
// ZZZ - Proxy Desk window, part of app.js split in 1.19.0: HoYoLAB box, Builds tab, Inicio, new version notice and the share picture.
// Plain scripts loaded in order (index.html): they share app.js's globals (S, h, t, render…).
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
      ${window.__web && !window.__apk ? `<p class="hint">${h(t('web.hoyoOnPc'))}</p>` : `<div class="row"><button class="btn primary" id="hoyoLogin">${h(t('hoyo.connect'))}</button></div>`}`;
    $('#hoyoLogin')?.addEventListener('click', hoyoLogin);
    return;
  }
  el.innerHTML = `<h2>HoYoLAB</h2><div><span class="who">${h(st.nickname || t('hoyo.connected'))}</span> <span class="hint">UID ${h(st.uid)}</span></div>
    <p class="hint">${h(st.lastSync ? t('hoyo.synced', ago(st.lastSync)) : t('hoyo.notSynced'))}</p>
    ${st.lastError ? `<p class="err">${h(t('hoyo.lastTry', ago(st.lastError.t), st.lastError.msg))}</p>` : ''}
    ${batteryMini()}
    <div class="row"><button class="btn primary small" id="hoyoSync">${h(t('hoyo.sync'))}</button>${window.__web && !window.__apk ? '' : `<button class="btn ghost small" id="hoyoOut">${h(t('hoyo.disconnect'))}</button>`}</div>`;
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

/**
 * What connecting HoYoLAB means, shown every time before the sign-in window opens (connecting is rare: the
 * session lasts months). Resolves to { checkin } when the person continues, or null when they cancel.
 */
function hoyoNotice() {
  return new Promise((resolve) => {
    const opener = document.activeElement;
    let modal = $('#hoyoNotice');
    if (!modal) { modal = document.createElement('div'); modal.id = 'hoyoNotice'; modal.className = 'modal'; document.body.appendChild(modal); }
    modal.hidden = false;
    modal.innerHTML = `<div class="modal-inner why-inner hn-inner" role="dialog" aria-modal="true" aria-labelledby="hnTitle">
      <h3 id="hnTitle">${h(t('hn.title'))}</h3>
      ${window.__apk && S.store.hoyolab?.pcHoyo ? `<p class="notice warn-txt" id="hnPc">${h(t('hn.a.pc'))}</p>` : ''}
      <ul class="hn-list">${(window.__apk ? ['hn.fan', 'hn.a.login', 'hn.a.own', 'hn.a.reads', 'hn.a.one', 'hn.a.google', 'hn.a.close'] : ['hn.fan', 'hn.login', 'hn.reads', 'hn.writes', 'hn.source', 'hn.safety']).map((k) => `<li>${h(t(k))}</li>`).join('')}</ul>
      ${window.__apk ? '' : `<label class="check"><input type="checkbox" id="hnCheckin" ${S.store.settings?.checkin?.auto ? 'checked' : ''}> ${h(t('hn.checkin'))}</label>`}
      <div class="modal-actions"><button class="btn ghost" id="hnCancel">${h(t('hn.cancel'))}</button><button class="btn primary" id="hnGo">${h(t('hn.go'))}</button></div></div>`;
    const done = (v) => { modal.hidden = true; modal.onclick = null; document.removeEventListener('keydown', esc); opener?.focus?.(); resolve(v); };
    const esc = (e) => { if (e.key === 'Escape') done(null); };
    document.addEventListener('keydown', esc);
    modal.onclick = (e) => { if (e.target === modal) done(null); };
    $('#hnCancel').addEventListener('click', () => done(null));
    $('#hnGo').addEventListener('click', () => done({ checkin: !!$('#hnCheckin')?.checked }));
    $('#hnGo').focus();
  });
}

async function hoyoLogin() {
  if (S.hoyoBusy) return;
  const choice = await hoyoNotice();
  if (!choice) return;
  S.hoyoBusy = t('hoyo.loginBusy');
  renderHoyo();
  try {
    const st = await window.zzz.hoyoLogin(choice);
    S.hoyoBusy = null;
    if (st.connected) {
      S.store.settings = { ...S.store.settings, checkin: { ...S.store.settings?.checkin, auto: choice.checkin } };
      S.store.hoyolab = { ...st, connected: true }; renderHoyo(); await hoyoSync();
      if (window.__apk && ['settings', 'home'].includes(S.view)) render();
    }
    else { renderHoyo(); if (st.reason) toast(st.reason, 'warn'); else if (window.__apk) toast(t('hoyo.a.notIn'), 'warn'); }
  } catch (e) { S.hoyoBusy = null; renderHoyo(); toast(cleanErr(e), 'err'); }
}

async function hoyoSync() {
  S.hoyoBusy = t('hoyo.reading'); renderHoyo();
  try {
    const r = await window.zzz.hoyoSync();
    S.store.hoyolab = r.status;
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
      src: ['enka', 'hoyolab', 'uid'].includes(b.source) ? b.source : 'ocr', origin: window.__apk ? 'local' : null, time: Date.parse(b.updatedAt) || 0 };
  });
}
/** Builds in the order and with the filters of the Builds tab (filtered = false: every build, same order). */
function blList({ filtered = true, items = blItems() } = {}) {
  const f = S.bl || {}; const q = blFold(f.q);
  const sort = blPrefs().sort;
  let list = items;
  if (filtered) {
    list = list.filter((x) => (!q || blFold(x.name).includes(q))
      && (!f.el?.length || f.el.includes(x.a.element)) && (!f.sp?.length || f.sp.includes(x.a.specialty))
      && (!f.rk?.length || f.rk.includes(x.grade)) && (!f.src?.length || f.src.includes(x.origin || x.src)));
  }
  const byName = (x, y) => x.name.localeCompare(y.name, loc());
  return list.sort(sort === 'name' ? byName : sort === 'recent' ? (x, y) => y.time - x.time || byName(x, y) : (x, y) => y.score - x.score || byName(x, y));
}
function blCard(x, { source = 'local' } = {}) {
  const r = x.b.result; const a = x.a;
  const inc = x.grade === 'INCOMPLETE';
  return `<button type="button" class="hb-card bl-card ${holoCls(x.grade)}" ${source === 'enka' ? 'data-showcase-agent' : source === 'pc' ? 'data-pc-agent' : 'data-open-agent'}="${h(x.id)}" style="${ELEMENT_COLOR[a.element] ? `--el:${h(ELEMENT_COLOR[a.element])}` : ''}" aria-label="${h(`${x.name}, ${inc ? t('roster.incomplete') : `${x.score} ${t('grade.rank', x.grade)}`}`)}">
    ${(r?.agent?.icon || a.icon) ? `<img class="hb-art" src="${h(img(r?.agent?.icon || a.icon))}" alt="">` : ''}
    ${a.elementIcon ? `<img class="bl-el" src="${h(img(a.elementIcon))}" alt="">` : ''}
    <span class="hb-name">${h(x.name)}</span>
    <span class="bl-foot"><span class="hb-score">${inc ? `<span class="bl-inc">${h(t('grade.incomplete'))}</span>` : `<b>${h(x.score)}</b>${medal(x.grade, 'md')}`}</span>
    <span class="bl-src">${h(t(`src.${x.src}`))} · ${h(ago(x.b.updatedAt))}</span></span>
    ${x.b.inShowcase === false ? `<span class="bl-tag">${h(t('sc.outShort'))}</span>` : ''}
  </button>`;
}
function emptyBuildResults() {
  return `<div class="notice bl-none"><p>${h(t('bl.none'))}</p><div><button type="button" class="btn small" data-bl-clear>${h(t('bl.clear'))}</button></div></div>`;
}
function buildCardGrid(items, source = 'local') {
  return `<div class="bl-grid size-${h(blPrefs().size)}">${items.map((item) => blCard(item, { source })).join('')}</div>`;
}
function clearShowcaseButton() {
  return `<button type="button" class="btn small ghost" data-showcase-clear>${h(t('uid.clearShowcase'))}</button>`;
}
function mineButton(showcase = S.showcase) {
  if (!showcase) return '';
  return showcase.mine
    ? `<button type="button" class="btn small ghost" data-showcase-mine="0">${h(t('uid.notMine'))}</button>`
    : `<button type="button" class="btn small" data-showcase-mine="1">${h(t('uid.mine'))}</button>`;
}

function showcaseHTML() {
  const showcase = S.showcase;
  if (!showcase) return '';
  const owner = [showcase.player?.name, `UID ${showcase.uid}`].filter(Boolean).join(' · ');
  // Your own account: its agents are already in your builds, so the showcase only says so.
  if (showcase.mine) {
    return `<section class="bl-showcase mine" aria-labelledby="showcaseTitle">
    <div class="bl-showcase-heading"><h2 id="showcaseTitle">${h(t('uid.showcaseMine'))}</h2>${mineButton(showcase)}${clearShowcaseButton()}</div>
    <p class="cap-steps">${h(owner)} · ${h(t('sc.read', ago(showcase.fetchedAt)))}</p>
    <p class="hint">${h(t(showcase.builds.length ? 'uid.mineNote' : 'uid.emptyShowcase', showcase.builds.length))}</p>
  </section>`;
  }
  const cards = readOnlyBuildItems(showcase.builds, 'enka', showcase.fetchedAt);
  return `<section class="bl-showcase" aria-labelledby="showcaseTitle">
    <div class="bl-showcase-heading"><h2 id="showcaseTitle">${h(t('uid.showcase'))}</h2>${mineButton(showcase)}${clearShowcaseButton()}</div>
    <p class="cap-steps">${h(owner)}</p>
    ${cards.length ? `<p class="hint">${h(t('uid.mineHint'))}</p>${buildCardGrid(cards, 'enka')}` : `<p class="notice">${h(t('uid.emptyShowcase'))}</p>`}
  </section>`;
}

function readOnlyBuildItems(builds, source, fetchedAt) {
  return builds.map((build) => {
    const updatedAt = build.updatedAt || fetchedAt;
    const grade = build.score == null ? 'INCOMPLETE' : build.grade || 'INCOMPLETE';
    return {
      b: { updatedAt },
      id: build.agentId,
      a: S.agentsById.get(String(build.agentId)) || {},
      name: build.name,
      grade,
      score: grade === 'INCOMPLETE' ? -1 : build.score,
      src: source === 'pc' ? build.source : 'enka',
      origin: source,
      time: Date.parse(updatedAt) || 0,
    };
  });
}

function androidBuildGroups() {
  const showcase = S.showcase;
  return [
    { source: 'pc', title: t('xfer.pcBuilds'), note: S.pcSync?.at ? t('xfer.lastSync', ago(S.pcSync.at)) : '',
      items: readOnlyBuildItems(S.pcBuilds || [], 'pc', S.pcSync?.at) },
    { source: 'local', title: t('xfer.localBuilds'), items: blItems() },
    { source: 'enka', title: t('uid.showcase'),
      note: showcase ? [showcase.player?.name, `UID ${showcase.uid}`].filter(Boolean).join(' · ') : '',
      items: showcase && !showcase.mine ? readOnlyBuildItems(showcase.builds, 'enka', showcase.fetchedAt) : [] },
  ].filter((group) => group.items.length);
}

function androidBuildGrid(groups) {
  return groups.map(({ group, list }) => !list.length ? '' :
    `<section class="bl-mobile-section" aria-labelledby="buildGroup-${group.source}">
      <header><h3 id="buildGroup-${group.source}">${h(group.title)}</h3>${group.source === 'enka' ? mineButton() + clearShowcaseButton() : ''}<span class="hint">${h(t('bl.mobileCount', list.length))}</span></header>
      ${group.note ? `<p class="hint">${h(group.note)}</p>` : ''}
      ${buildCardGrid(list, group.source)}
    </section>`).join('');
}

async function openReadOnlyBuild(button, kind, id) {
  const from = S.view;
  const snapshot = S.showcase;
  button.disabled = true;
  try {
    const build = kind === 'pc' ? await window.zzz.pcBuild(id) : await window.zzz.showcaseBuild(snapshot.uid, id);
    if (!build || S.view !== from || !button.isConnected || (kind === 'enka' && S.showcase !== snapshot)) return;
    const player = kind === 'enka' ? snapshot.player : build.source === 'hoyolab' ? S.pcPlayer : null;
    S.showcaseDetail = { kind, from, uid: kind === 'enka' ? snapshot.uid : player?.uid, player, build, at: kind === 'enka' ? snapshot.fetchedAt : S.pcSync?.at };
    S.view = 'showcase';
    render();
  } catch (error) {
    toast(cleanErr(error), 'err');
  } finally {
    button.disabled = false;
  }
}

function bindReadOnlyBuilds(root = $('#main')) {
  root.querySelectorAll('[data-showcase-agent], [data-pc-agent]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.pcAgent;
      return id ? openReadOnlyBuild(button, 'pc', id) : openReadOnlyBuild(button, 'enka', button.dataset.showcaseAgent);
    });
  });
}

async function clearShowcase(button) {
  button.disabled = true;
  try {
    await window.zzz.clearShowcase();
    S.showcase = null;
    S.store.uid = '';
    if (window.__apk && S.bl) S.bl.src = S.bl.src.filter((source) => source !== 'enka');
    renderUidStatus();
    render();
  } catch (error) {
    toast(cleanErr(error), 'err');
  } finally {
    button.disabled = false;
  }
}

// "Es mi cuenta" / "No es mi cuenta". Taking it back removes the builds that came only from that showcase,
// so it asks once more on the button itself.
let mineConfirm = null;
async function setMine(button) {
  const sc = S.showcase; if (!sc) return;
  const on = button.dataset.showcaseMine === '1';
  if (!on) {
    const n = [...S.builds.values()].filter((b) => b.source === 'uid').length;
    if (n && mineConfirm !== button) {
      mineConfirm = button; button.textContent = t('uid.notMineConfirm', n); button.classList.add('danger');
      setTimeout(() => { if (mineConfirm === button && button.isConnected) { mineConfirm = null; button.textContent = t('uid.notMine'); button.classList.remove('danger'); } }, 6000);
      return;
    }
  }
  mineConfirm = null;
  button.disabled = true;
  try {
    const r = await window.zzz.showcaseMine(sc.uid, on);
    if (r?.showcase) S.showcase = r.showcase;
    await reloadBuilds();
    toast(on ? t('uid.mineDone', r?.moved || 0) : t('uid.notMineDone', r?.removed || 0));
    render();
  } catch (error) {
    toast(cleanErr(error), 'err');
  } finally {
    if (button.isConnected) button.disabled = false;
  }
}

function renderBuilds() {
  const mobileGroups = window.__apk ? androidBuildGroups() : null;
  const items = mobileGroups ? mobileGroups.flatMap((group) => group.items) : blItems();
  if (!items.length) {
    if (!S.showcase) return renderEmpty();
    $('#main').innerHTML = showcaseHTML();
    bindReadOnlyBuilds();
    return;
  }
  S.bl = { q: '', el: [], sp: [], rk: [], src: [], ...(S.bl || {}) };
  const f = S.bl; const p = blPrefs();
  const nHoyo = [...S.builds.values()].filter((b) => b.source === 'hoyolab').length; // your own, never the PC's on the phone
  const uniq = (fn) => [...new Set(items.map(fn).filter(Boolean))];
  const chipBtn = (grp, v, label, on) => `<button type="button" class="chip bl-chip ${on ? 'on' : ''}" aria-pressed="${on}" data-bl="${grp}" data-v="${h(v)}">${label}</button>`;
  const els = uniq((x) => x.a.element).sort((a2, b2) => elementName(a2).localeCompare(elementName(b2), loc()));
  const elIcon = (e) => items.find((x) => x.a.element === e)?.a.elementIcon;
  const sps = uniq((x) => x.a.specialty).sort((a2, b2) => roleName(a2).localeCompare(roleName(b2), loc()));
  const rks = RANK_ORDER.filter((g) => items.some((x) => x.grade === g));
  const srcs = mobileGroups ? mobileGroups.map((group) => [group.source, group.title])
    : ['hoyolab', 'uid', 'enka', 'ocr'].filter((v) => items.some((x) => x.src === v)).map((v) => [v, t(`src.${v}`)]);
  const group = (label, chips) => `<div class="bl-group" role="group" aria-label="${h(label)}">${mobileGroups ? `<span class="bl-group-label">${h(label)}</span>` : ''}${chips}</div>`;
  const any = f.q || f.el.length || f.sp.length || f.rk.length || f.src.length;
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(t('bl.title'))}</h2><p class="cap-steps" id="blCount"></p></div>
      <div class="seg" role="group" aria-label="${h(t('bl.size'))}">${['s', 'm', 'l'].map((k) => `<button type="button" class="btn small ${p.size === k ? 'primary' : ''}" aria-pressed="${p.size === k}" data-bl-size="${k}">${h(t(`bl.size.${k}`))}</button>`).join('')}</div></section>
    ${window.__web ? `<div id="blUpd">${updCard()}</div>` : ''}
    <div class="bl-tools">
      <div class="bl-row"><input type="search" id="blSearch" placeholder="${h(t('bl.search'))}" aria-label="${h(t('bl.search'))}" value="${h(f.q)}">
        <label class="sg-sort"><span>${h(t('sg.sortLabel'))}</span><select id="blSort">${['score', 'name', 'recent'].map((k) => `<option value="${k}" ${p.sort === k ? 'selected' : ''}>${h(t(`bl.sort.${k}`))}</option>`).join('')}</select></label>
        <button type="button" class="btn small ghost" id="blClear" data-bl-clear ${any ? '' : 'hidden'}>${h(t('bl.clear'))}</button>
        ${nHoyo ? `<button type="button" class="btn small ghost" id="blDelHoyo">${h(t(window.__apk ? 'bl.delHoyoApk' : 'bl.delHoyo', nHoyo))}</button>` : ''}</div>
      <details class="bl-filters" ${(S.blOpen ?? !window.matchMedia('(max-width: 820px)').matches) ? 'open' : ''}><summary>${h(t('bl.filters'))}${any ? ` <span class="cnt">${h(f.el.length + f.sp.length + f.rk.length + f.src.length + (f.q ? 1 : 0))}</span>` : ''}</summary>
      <div class="bl-groups">
        ${els.length > 1 ? group(t('bl.element'), els.map((e) => chipBtn('el', e, `${elIcon(e) ? `<img src="${h(img(elIcon(e)))}" alt="">` : ''}${h(elementName(e))}`, f.el.includes(e))).join('')) : ''}
        ${sps.length > 1 ? group(t('bl.specialty'), sps.map((v) => chipBtn('sp', v, h(roleName(v)), f.sp.includes(v))).join('')) : ''}
        ${rks.length > 1 ? group(t('bl.rank'), rks.map((g) => chipBtn('rk', g, g === 'INCOMPLETE' ? h(t('grade.incomplete')) : medal(g, 'sm'), f.rk.includes(g))).join('')) : ''}
        ${srcs.length > 1 ? group(t('bl.origin'), srcs.map(([v, title]) => chipBtn('src', v, h(title), f.src.includes(v))).join('')) : ''}
      </div></details>
    </div>
    <div id="blGrid"></div>${!mobileGroups || S.showcase?.builds.length === 0 || S.showcase?.mine ? showcaseHTML() : ''}`;
  if (!mobileGroups) bindReadOnlyBuilds();
  const grid = () => {
    const target = $('#blGrid');
    const grouped = mobileGroups?.map((group) => ({ group, list: blList({ items: group.items }) }));
    const list = grouped ? grouped.flatMap((entry) => entry.list) : blList();
    const n = list.length;
    target.innerHTML = n ? (grouped ? androidBuildGrid(grouped) : buildCardGrid(list)) : emptyBuildResults();
    const fl = S.bl; $('#blClear').hidden = !(fl.q || fl.el.length || fl.sp.length || fl.rk.length || fl.src.length);
    $('#blCount').textContent = n === items.length
      ? t(grouped ? 'bl.mobileCount' : 'bl.count', n)
      : t(grouped ? 'bl.mobileCountOf' : 'bl.countOf', n, items.length);
    target.querySelectorAll('[data-open-agent]').forEach((b) => b.addEventListener('click', () => { S.selected = b.dataset.openAgent; S.view = 'build'; renderRoster(); render(); }));
    target.querySelectorAll('[data-bl-clear]').forEach((b) => b.addEventListener('click', clear));
    if (grouped) bindReadOnlyBuilds(target);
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
  // Delete every HoYoLAB build: asks once more on the button itself; Sincronizar brings them back.
  $('#blDelHoyo')?.addEventListener('click', async (e) => {
    const b = e.currentTarget;
    if (b.dataset.sure !== '1') {
      b.dataset.sure = '1'; b.textContent = t('bl.delHoyoSure', nHoyo); b.classList.add('danger');
      setTimeout(() => { if (b.isConnected && b.dataset.sure === '1') { b.dataset.sure = ''; b.textContent = t(window.__apk ? 'bl.delHoyoApk' : 'bl.delHoyo', nHoyo); b.classList.remove('danger'); } }, 6000);
      return;
    }
    b.disabled = true;
    try {
      const n = await window.zzz.deleteHoyolabBuilds();
      await reloadBuilds();
      toast(t('bl.delHoyoDone', n));
      if (S.builds.size || S.showcase || (window.__apk && S.pcBuilds?.length)) renderBuilds(); else render();
    } catch (error) { toast(cleanErr(error), 'err'); b.disabled = false; }
  });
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
// Greeting by the time of day, plus quick chips: battery, exclusive-channel pity and days left.
function homeGreet(view) {
  const hr = new Date().getHours();
  const part = hr >= 5 && hr < 12 ? 'morning' : hr >= 12 && hr < 19 ? 'afternoon' : 'night';
  const who = S.signals?.player?.nickname || S.store.hoyolab?.nickname || '';
  const chips = [];
  const n = S.notes?.notes;
  const ch0 = view?.channels.find((c) => c.key === 'CHARACTER_UP');
  // With a channel on, the banner already shows its pity and end, and the battery card its number: the chips show
  // other things then (1.23.1): when the battery is full, today's activity and when Shiyu Defense ends.
  if (ch0?.pools.some((p) => p.state === 'live' && p.featured.some((f) => f.kind === 'agent'))) {
    if (S.notes?.connected && n?.battery) {
      const cur = batteryNow(n), full = cur >= n.battery.max, at = n.fetchedAt + n.battery.restore * 1000;
      chips.push(`<span class="hg-chip ${full ? 'hot' : ''}"><small>${h(t('home.chipBattFull'))}</small><b>${h(full ? t('home.chipFullNow') : relIn(at))}</b></span>`);
    }
    if (S.notes?.connected && n?.engagement) { const done = n.engagement.current >= n.engagement.max; chips.push(`<span class="hg-chip ${done ? 'lo' : 'mid'}"><small>${h(t('dl.engagement'))}</small><b>${h(n.engagement.current)}/${h(n.engagement.max)}</b></span>`); }
    chips.push(`<span class="hg-chip" id="hgShiyu" hidden><small>${h(t('home.chipShiyu'))}</small><b></b></span>`);
    setTimeout(async () => {
      let end = null; try { end = await window.zzz.shiyuEnds?.(); } catch { end = null; }
      const el = document.getElementById('hgShiyu'); if (!el || !end || end <= Date.now()) return;
      el.querySelector('b').textContent = relIn(end); el.hidden = false;
    }, 0);
    return `<div class="home-greet"><h2 class="hg-hi">${h(t(`home.hi.${part}`, who))}</h2><div class="hg-chips">${chips.join('')}</div></div>`;
  }
  if (S.notes?.connected && n?.battery) { const cur = batteryNow(n), full = cur >= n.battery.max; chips.push(`<span class="hg-chip ${full ? 'hot' : ''}"><small>${h(t('dl.battery'))}</small><b>${h(cur)}/${h(n.battery.max)}</b></span>`); }
  const ch = ch0;
  if (ch && ch.pity != null) chips.push(`<span class="hg-chip ${h(pityTone(ch.pity, ch.hard))}"><small>${h(t('home.chipPity'))}</small><b>${h(ch.pity)}/${h(ch.hard)}</b></span>`);
  const live = ch ? ch.pools.filter((p) => p.state === 'live' && Number.isFinite(p.endsIn)) : [];
  if (live.length) { const d = Math.max(0, Math.ceil(Math.min(...live.map((p) => p.endsIn)) / 86400000)); chips.push(`<span class="hg-chip"><small>${h(t('home.chipEnds'))}</small><b>${h(t('home.days', d))}</b></span>`); }
  return `<div class="home-greet"><h2 class="hg-hi">${h(t(`home.hi.${part}`, who))}</h2>${chips.length ? `<div class="hg-chips">${chips.join('')}</div>` : ''}</div>`;
}
// Agent of the day: one of your best builds, changing each day (same pick all day).
function homeDayPick() {
  const top = homeTopBuilds(6);
  if (!top.length) return null;
  const d = new Date(); const day = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
  return top[day % top.length];
}
function homeHeroBuild() {
  const best = homeDayPick();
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
      <p class="hh-kicker"><b>${h(t('home.dayAgent'))}</b></p>
      <h2><span>${h(r.agent.name)}</span></h2>
      <div class="hh-score"><b data-count="${h(r.composite.score)}">${h(r.composite.score)}</b>${medal(r.composite.rating.grade, 'lg')}</div>
      <div class="row-btns"><button class="btn primary" data-open-agent="${h(r.agent.id)}">${h(t('home.openBuild'))}</button></div>
    </div>
  </section>`;
}
function homeTopBuilds(n) {
  return [...S.builds.values()].filter((b) => b.result?.composite && b.result.composite.rating?.grade !== 'INCOMPLETE')
    .sort((a, b) => b.result.composite.score - a.result.composite.score).slice(0, n);
}
// On the phone the battery and "Hoy" come from the PC's last read (there is no Diarias view to open).
const homeLink = () => (window.__apk ? '' : 'data-nav-to="dailies" role="link" tabindex="0"');
const homeFromPc = (n) => (window.__apk && n?.fetchedAt ? `<p class="hint home-src">${h(t(S.notes?.fromPc === false ? 'home.fromPhone' : 'home.fromPc', agoOn(new Date(n.fetchedAt).toISOString())))}</p>` : '');
function homeBattery() {
  const P = S.notes || {}; const n = P.notes;
  // Phone: from its own HoYoLAB session, or from the PC.
  if (!P.connected && window.__apk && P.phone) return `<section class="gcard home-card"><h4>${h(t('dl.battery'))}</h4><p class="hint">${h(S.store.hoyolab?.notesError || t('dl.refreshing'))}</p><div><button class="btn small" data-go="hoyoNotes">${h(t('home.readNow'))}</button></div></section>`;
  if (!P.connected && window.__apk) return `<section class="gcard home-card"><h4>${h(t('dl.battery'))}</h4><p class="hint">${h(t('home.needApk'))}</p><div class="row-btns" style="justify-content:flex-start"><button class="btn small primary" data-go="hoyo">${h(t('empty.hoyo'))}</button><button class="btn small" data-go="xfer">${h(t('xfer.fromPc'))}</button></div></section>`;
  if (!P.connected) return `<section class="gcard home-card"><h4>${h(t('dl.battery'))}</h4><p class="hint">${h(t('home.connectHoyo'))}</p><div><button class="btn small" data-go="hoyo">${h(t('empty.hoyo'))}</button></div></section>`;
  if (!n?.battery) return `<section class="gcard home-card"><h4>${h(t('dl.battery'))}</h4><p class="hint">${h(P.lastError?.msg || t('dl.refreshing'))}</p></section>`;
  const b = n.battery, cur = batteryNow(n), full = cur >= b.max, fullAt = n.fetchedAt + b.restore * 1000;
  return `<section class="gcard home-card dl-batt ${full ? 'full' : ''}" ${homeLink()}>
    <h4>${h(t('dl.battery'))}</h4>
    <div class="batt-num">${h(cur)}<small>/${h(b.max)}</small></div>
    ${meterHTML(cur, b.max, full ? 'full' : 'batt')}
    <p class="${full ? 'warn-txt' : 'hint'}">${h(full ? t('dl.full') : t('dl.fullAt', clock(fullAt), relIn(fullAt)))}</p>${homeFromPc(n)}</section>`;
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
  // Orange until everything for today is done.
  const pending = rows.some(([, v, done]) => (typeof done === 'boolean' ? !done : /state todo/.test(v)));
  return `<section class="gcard home-card home-today ${pending ? 'pending' : 'all-done'}" ${homeLink()}><h4>${h(t('home.today'))}</h4>
    <ul class="dl-rows">${rows.map(([k, v, done]) => `<li class="${done ? 'done' : ''}"><span>${h(k)}</span>${v}</li>`).join('')}</ul>${homeFromPc(n)}</section>`;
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
  // Your own builds, and on the phone also the ones that came from the PC (opened read-only).
  const own = homeTopBuilds(4).map((b) => ({ id: String(b.result.agent.id), name: b.result.agent.name, icon: b.result.agent.icon, score: b.result.composite.score, grade: b.result.composite.rating.grade, attr: 'data-open-agent' }));
  const fromPc = window.__apk ? (S.pcBuilds || []).filter((c) => c.grade && c.grade !== 'INCOMPLETE' && !own.some((o) => o.id === String(c.agentId)))
    .map((c) => { const a = S.agentsById.get(String(c.agentId)) || {}; return { id: String(c.agentId), name: a.name || c.name, icon: a.icon, score: c.score, grade: c.grade, attr: 'data-pc-agent' }; }) : [];
  const top = [...own, ...fromPc].sort((x, y) => y.score - x.score).slice(0, 4);
  const builds = top.length ? `<h3 class="section-title">${h(t('home.builds'))}</h3><div class="home-builds">${top.map((b) => {
    const a = S.agentsById.get(b.id) || {};
    return `<button type="button" class="hb-card ${holoCls(b.grade)}" ${b.attr}="${h(b.id)}" style="${ELEMENT_COLOR[a.element] ? `--el:${h(ELEMENT_COLOR[a.element])}` : ''}">
      ${b.icon ? `<img class="hb-art" src="${h(img(b.icon))}" alt="">` : ''}
      <span class="hb-name">${h(b.name)}</span><span class="hb-score"><b data-count="${h(b.score)}">${h(b.score)}</b>${medal(b.grade, 'md')}</span></button>`;
  }).join('')}</div>` : '';
  const soon = view ? sgUpcoming(view) : '';
  $('#main').innerHTML = `<div class="home">
    <div id="homeUpd">${updCard()}</div>
    <div id="homeNews">${newsHomeCard()}</div>
    ${homeGreet(view)}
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
  bindNews($('#homeNews'));
  bindReadOnlyBuilds(main);
}

// ------------------------------------------------------------ new version notice
// Both apps ask GitHub's public Releases for a newer version (main process on the PC, apk-bridge on the phone):
// on start and every 6 h. The notice only links to the release page; the app never downloads anything.
// PC: card at the top of Inicio (plus one Windows notification per version). Phone: card at the top of Builds.
const updShown = () => { const u = S.update; return !!(u && u.enabled && u.newer && !u.skipped && u.latest); };
function updCard() {
  if (!updShown()) return '';
  const u = S.update, L = u.latest;
  const notes = ((window.__lang === 'en' && L.notesEn?.length ? L.notesEn : L.notes) || []).slice(0, 6);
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
    // A manual check always answers, so "Buscar ahora" never looks like it did nothing.
    const u = S.update || {};
    if (u.error) toast(t('upd.stError'), 'err');
    else if (u.newer && u.latest) toast(t('upd.title', u.latest.version));
    else toast(t('upd.toastLatest', u.current || '—'));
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
// instead of the app's art. The picture and its crop are kept per agent.
const SHARE_DEF = { nick: true, uid: 'hidden', profile: true, weapon: true, stats: true, discs: true, date: true };
const SHARE_ART_DEF = { use: true, x: 0.5, y: 0.3, z: 1 };
const CARD_W = 960, CARD_H = 540;
async function openShare(agentId, build = S.builds.get(agentId), showcase = null, opener = null) {
  if (!build?.result) return;
  const apk = !!window.__apk;
  const sh = { agentId, build, readOnly: !!showcase, url: null, art: null, ims: null, opener: apk ? opener : null };
  if (apk) {
    sh.uidMode = 'hidden';
    sh.identity = { nick: showcase?.player?.name || showcase?.player?.nickname || '', uid: String(showcase?.uid || showcase?.player?.uid || '') };
  }
  S.share = sh;
  sh.url = await window.zzz.shareArtGet?.(agentId).catch(() => null) || null;
  if (S.share !== sh) return;
  if (sh.url) sh.art = { ...SHARE_ART_DEF, ...S.store.shareArt?.[agentId] };
  const modal = $('#shareModal');
  modal.hidden = false;
  modal.scrollTop = 0;
  if (apk) fitSharePreview();
  drawShareOpts(); await drawShareCard();
  if (!modal.hidden && S.share === sh) $(apk ? '#shareSend' : '#shareSave').focus({ preventScroll: apk });
}
const sharePrefs = () => ({ ...SHARE_DEF, ...(S.store.settings?.share || {}), ...(window.__apk ? { uid: S.share?.uidMode || 'hidden' } : {}) });
function setSharePref(patch) { S.store.settings = { ...S.store.settings, share: { ...sharePrefs(), ...patch } }; window.zzz.setSettings({ settings: { share: patch } }); }
const artSaveTimers = new Map();
function saveShareArt(sh, delayed = false) {
  const { agentId } = sh;
  const art = sh.art && { ...sh.art };
  S.store.shareArt = { ...(S.store.shareArt || {}), [agentId]: art };
  clearTimeout(artSaveTimers.get(agentId));
  const save = () => {
    artSaveTimers.delete(agentId);
    window.zzz.setSettings({ shareArt: { [agentId]: art } });
  };
  if (delayed) artSaveTimers.set(agentId, setTimeout(save, 300));
  else save();
}
function drawShareOpts() {
  const p = sharePrefs(); const sh = S.share; const own = !!(sh.url && sh.art?.use);
  const canNick = !window.__apk || !!sh.identity.nick;
  const canUid = !window.__apk || !!sh.identity.uid;
  const tog = (k) => {
    const enabled = k !== 'nick' || canNick;
    const active = enabled && !!p[k];
    return `<button type="button" class="chip bl-chip ${active ? 'on' : ''}" aria-pressed="${active}" data-so="${k}" ${enabled ? '' : 'disabled'}>${h(t(`so.${k}`))}</button>`;
  };
  const uidOptions = `<span class="so-lab so-sub">UID</span><div class="seg" role="group" aria-label="UID">${['hidden', 'partial', 'full'].map((k) => `<button type="button" class="btn small ${p.uid === k ? 'primary' : ''}" aria-pressed="${p.uid === k}" data-so-uid="${k}" ${canUid ? '' : 'disabled'}>${h(t(`so.uid.${k}`))}</button>`).join('')}</div>`;
  $('#shareOpts').innerHTML = `<div class="so-row" role="group" aria-label="${h(t('so.show'))}"><span class="so-lab">${h(t('so.show'))}</span>
      ${['nick', 'profile', 'weapon', 'stats', 'discs', 'date'].map(tog).join('')}
      ${uidOptions}</div>
    ${!canNick && !canUid ? `<span class="hint">${h(t('so.noOwner'))}</span>` : ''}
    <div class="so-row" role="group" aria-label="${h(t('so.picture'))}"><span class="so-lab">${h(t('so.picture'))}</span>
      <div class="seg" role="group" aria-label="${h(t('so.picture'))}"><button type="button" class="btn small ${own ? '' : 'primary'}" aria-pressed="${!own}" data-so-art="app">${h(t('so.appArt'))}</button><button type="button" class="btn small ${own ? 'primary' : ''}" aria-pressed="${own}" data-so-art="own">${h(t('so.ownArt'))}</button></div>
      <button type="button" class="btn small" id="soPick">${h(sh.url ? t('so.change') : t('so.upload'))}</button>
      ${own ? `<label class="so-zoom"><span>${h(t('so.zoom'))}</span><input type="range" id="soZoom" min="1" max="4" step="0.05" value="${h(sh.art.z)}"></label>
        <button type="button" class="btn small ghost" id="soReset">${h(t('so.reset'))}</button><span class="hint">${h(t(window.__apk ? 'so.dragApk' : 'so.drag'))}</span>` : ''}
      ${sh.url ? `<button type="button" class="btn small ghost" id="soRemove">${h(t('so.remove'))}</button>` : ''}</div>`;
  const box = $('#shareOpts');
  box.querySelectorAll('[data-so]').forEach((x) => x.addEventListener('click', () => { const k = x.dataset.so; setSharePref({ [k]: !sharePrefs()[k] }); drawShareOpts(); drawShareCard(); box.querySelector(`[data-so="${k}"]`)?.focus(); }));
  box.querySelectorAll('[data-so-uid]').forEach((x) => x.addEventListener('click', () => {
    if (window.__apk) sh.uidMode = x.dataset.soUid;
    else setSharePref({ uid: x.dataset.soUid });
    drawShareOpts(); drawShareCard();
    box.querySelector(`[data-so-uid="${x.dataset.soUid}"]`)?.focus({ preventScroll: true });
  }));
  box.querySelectorAll('[data-so-art]').forEach((x) => x.addEventListener('click', () => {
    if (x.dataset.soArt === 'own' && !sh.url) return pickShareArt();
    if (!sh.art) return;
    sh.art.use = x.dataset.soArt === 'own'; saveShareArt(sh); drawShareOpts(); drawShareCard();
  }));
  $('#soPick')?.addEventListener('click', pickShareArt);
  $('#soZoom')?.addEventListener('input', (e) => { sh.art.z = Number(e.target.value); placeShareArt(); saveShareArt(sh, true); });
  $('#soZoom')?.addEventListener('change', () => saveShareArt(sh));
  $('#soReset')?.addEventListener('click', () => { sh.art = { ...SHARE_ART_DEF }; saveShareArt(sh); drawShareOpts(); placeShareArt(); });
  $('#soRemove')?.addEventListener('click', async () => {
    try {
      await window.zzz.shareArtClear(sh.agentId);
      sh.url = null; sh.art = null; saveShareArt(sh);
      if (S.share === sh) { drawShareOpts(); drawShareCard(); }
    } catch (e) { toast(window.__apk ? t('so.artError') : cleanErr(e), 'warn'); }
  });
}
async function pickShareArt() {
  const sh = S.share;
  if (sh.picking) return;
  sh.picking = true;
  try {
    const url = await window.zzz.shareArtPick(sh.agentId);
    if (!url) return;
    sh.url = url; sh.art = { ...SHARE_ART_DEF }; saveShareArt(sh);
    if (S.share === sh) { drawShareOpts(); await drawShareCard(); }
  } catch (e) { toast(window.__apk ? t('so.artError') : cleanErr(e), 'warn'); }
  finally { sh.picking = false; }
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
  const sh = S.share; const b = sh.build; const r = b.result;
  const p = sharePrefs(); const own = !!(sh.url && sh.art?.use);
  const st = statValues(b, sh.readOnly ? { battle: false } : statsView()) || r.screenStats || r.stats;
  const up = Object.fromEntries(r.upgrades.map((u) => [u.slot, u]));
  const statline = [[STAT.ATK, st.atk], [STAT.HP, st.hp], [STAT.DEF, st.def], [t('share.crit'), `${Math.round(st.critRate * 10) / 10}% / ${Math.round(st.critDmg * 10) / 10}%`], [t('share.ap'), st.anomalyProficiency], [STAT.PEN_Ratio, `${Math.round(st.penRatio * 10) / 10}%`]]
    .map(([k, v]) => `<span>${k}<b>${h(typeof v === 'number' ? Math.round(v) : v)}</b></span>`).join('');
  const a = S.agentsById.get(String(r.agent.id)) || r.agent;
  const nick = sh.identity?.nick ?? (S.store.hoyolab?.nickname || (window.__web ? S.store.player?.name : '') || '');
  const uid = sh.identity?.uid ?? (S.store.hoyolab?.uid || (window.__web ? S.store.uid : '') || '');
  const maskedUid = window.__apk && uid.length <= 6 ? uid.slice(-2).padStart(uid.length, '•') : maskUid(uid);
  const uidText = p.uid === 'full' ? uid : p.uid === 'partial' ? maskedUid : '';
  const card = $('#shareCard');
  card.className = `share-card v2${own ? ' custom' : ''}${p.discs ? '' : ' no-discs'}`;
  card.style.setProperty('--el', ELEMENT_COLOR[a.element] || '#ffb800');
  const kick = [p.nick && nick ? `<b>${h(nick)}</b>` : '', uidText ? `<span>UID ${h(uidText)}</span>` : '', p.profile && r.buildType ? `<span>${h(t('build.profile'))} ${h(profileName(r.buildType))}</span>` : ''].filter(Boolean).join('');
  card.innerHTML = `${own ? `<div class="sc-custom"><img src="${h(sh.url)}" alt="" draggable="false"></div>` : `<div class="sc-glow"></div><div class="sc-band"></div>
    ${r.agent.icon ? `<img class="sc-art" src="${h(img(r.agent.icon))}" alt="">` : ''}`}
    <div class="sc-id">
      ${kick ? `<p class="sc-kick">${kick}</p>` : ''}
      <h3>${h(r.agent.name)}</h3>
      <p class="sc-sub">${a.elementIcon ? `<img src="${h(img(a.elementIcon))}" alt="">` : ''}${a.element ? `<span>${h(elementName(a.element))}${a.specialty ? `, ${h(roleName(a.specialty))}` : ''}</span>` : ''}</p>
      ${p.weapon ? `<p class="sc-sub"><span>${h(r.wEngine ? wLoc(r.wEngine) : t('share.noW'))}${r.wEngine ? ` <b>R${h(r.wEngineRefinement)}</b>` : ''}</span><span>Mindscape <b>M${h(r.mindscapeLevel)}</b></span></p>` : ''}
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
    await imgsReady(card);
    if (S.share !== sh || !im.isConnected) return;
    placeShareArt();
    let drag = null;
    card.onpointerdown = (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      const scale = card.getBoundingClientRect().width / CARD_W;
      drag = { x: e.clientX, y: e.clientY, scale };
      card.setPointerCapture(e.pointerId); card.classList.add('dragging');
    };
    card.onpointermove = (e) => {
      if (!drag || !sh.ims || !e.isPrimary) return;
      const dx = (e.clientX - drag.x) / drag.scale, dy = (e.clientY - drag.y) / drag.scale;
      drag.x = e.clientX; drag.y = e.clientY;
      const ox = sh.ims.w - CARD_W, oy = sh.ims.h - CARD_H;
      if (ox > 0) sh.art.x = Math.min(1, Math.max(0, sh.art.x - dx / ox));
      if (oy > 0) sh.art.y = Math.min(1, Math.max(0, sh.art.y - dy / oy));
      placeShareArt();
    };
    card.onpointerup = card.onpointercancel = (e) => { if (drag && e.isPrimary) { drag = null; card.classList.remove('dragging'); saveShareArt(sh); } };
    card.onwheel = (e) => { e.preventDefault(); sh.art.z = Math.min(4, Math.max(1, Math.round((sh.art.z - Math.sign(e.deltaY) * 0.1) * 100) / 100)); placeShareArt(); saveShareArt(sh, true); const zr = $('#soZoom'); if (zr) zr.value = sh.art.z; };
  } else { card.onpointerdown = card.onpointermove = card.onpointerup = card.onpointercancel = card.onwheel = null; }
  await imgsReady(card);
  await document.fonts.ready;
}
async function shareShot() {
  await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  const rect = $('#shareCard').getBoundingClientRect();
  return window.zzz.shareCapture({ x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) });
}
function fitSharePreview() {
  if ($('#shareModal').hidden) return;
  const preview = $('#sharePreview');
  const scale = Math.min(1, preview.clientWidth / CARD_W, Math.max(1, innerHeight - 24) / CARD_H);
  preview.style.setProperty('--share-scale', scale);
  preview.style.height = `${CARD_H * scale}px`;
}
function closeShare() {
  const modal = $('#shareModal');
  if (modal.hidden) return;
  modal.hidden = true;
  S.share?.opener?.focus({ preventScroll: true });
}
async function exportBuildImage(action) {
  const sh = S.share;
  const modal = $('#shareModal');
  const opts = $('#shareOpts');
  const save = $('#shareSave'); const send = $('#shareSend');
  if (save.disabled || modal.hidden) return;
  save.disabled = send.disabled = opts.inert = true;
  try {
    const card = $('#shareCard');
    await imgsReady(card);
    await document.fonts.ready;
    if (modal.hidden || sh !== S.share) return;
    // Capture the preview without the controls or the modal's scroll position affecting its bounds.
    modal.classList.add('exporting');
    fitSharePreview();
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    if (modal.hidden || sh !== S.share) return;
    const { x, y, width, height } = card.getBoundingClientRect();
    const saved = await window.zzz.exportBuildImage(action, S.shareName, { x, y, width, height });
    if (saved) toast(t('share.savedApk'));
  } catch {
    toast(t('share.exportFailed'), 'warn');
  } finally {
    modal.classList.remove('exporting');
    save.disabled = send.disabled = opts.inert = false;
  }
}
