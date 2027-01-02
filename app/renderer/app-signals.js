'use strict';
// ZZZ - Proxy Desk window, part of app.js split in 1.19.0: battery and dailies, Señales, year summary, the new S-Rank moment, disc explanations and challenges.
// Plain scripts loaded in order (index.html): they share app.js's globals (S, h, t, render…).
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
// Savings: net Polychromes per week from the saved reads (gacha.js), and when each goal is reached at that rate.
const sgDate = (ms) => new Date(ms).toLocaleDateString(loc(), { day: 'numeric', month: 'short' });
function sgSavings(sv) {
  if (!sv) return '';
  if (sv.perWeek == null) {
    const d = Math.min(7, sv.days || 0);
    return `<div class="sg-save wait"><h5>${h(t('sg.saveTitle'))}</h5>
      <div class="meter" role="img" aria-label="${h(t('sg.saveDays', d))}"><span style="width:${Math.round((d / 7) * 100)}%"></span></div>
      <span class="hint">${h(t('sg.saveWait', sv.days || 0))}</span></div>`;
  }
  return `<div class="sg-save"><h5>${h(t('sg.saveTitle'))}</h5><div><b>${h(nf(Math.max(0, sv.perWeek)))}</b> <span>${h(t('sg.saveLab'))}</span></div>
    <span class="hint">${h(sv.perWeek > 0 ? t('sg.saveHint', sv.days) : t('sg.saveNone', sv.days))}</span></div>`;
}
function sgEta(eta, end, sv) {
  if (!sv || sv.perWeek == null) return '';
  if (eta == null) return `<small class="sg-eta">${h(t('sg.etaNo'))}</small>`;
  return `<small class="sg-eta${end && eta > end ? ' late' : ''}">${h(end && eta > end ? t('sg.etaLate', sgDate(eta), sgDate(end)) : t('sg.eta', sgDate(eta)))}</small>`;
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
    const end = live.map((x) => x.end).filter(Boolean).sort((a, b) => a - b)[0] || null;
    const sLine = p.enoughS ? `<span class="state ok">${h(t('sg.enough'))}</span>` : `<span class="sg-res"><span class="warn-txt">${h(t('sg.short', nf(p.shortS), nf(p.polyNeededS)))}</span>${sgEta(p.etaS, end, view.savings)}</span>`;
    const upLine = p.enoughUp ? `<span class="state ok">${h(t('sg.enough'))}</span>` : `<span class="sg-res"><span class="warn-txt">${h(t('sg.short', nf(p.short), nf(p.polyNeeded)))}</span>${sgEta(p.etaUp, end, view.savings)}</span>`;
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
    ${sgSavings(view.savings)}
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
// Channel calendar (1.23): current and announced channels on one time line, with how many pulls it takes at
// most to be sure of the featured S (from your pity and whether your next S is guaranteed). Only dates the
// game has announced; nothing is guessed.
function sgTimeline(view) {
  const now = Date.now();
  const rows = view.channels.flatMap((c) => c.pools.filter((p) => (p.state === 'live' || p.state === 'soon') && p.featured.length && p.start && p.end && p.end > now).map((p) => ({ ...p, c })));
  if (!rows.length) return '';
  const order = { CHARACTER_UP: 0, WEAPON_UP: 1, CHARACTER_RETURN: 2, WEAPON_RETURN: 3, BANGBOO: 4 };
  rows.sort((a, b) => (order[a.c.key] ?? 9) - (order[b.c.key] ?? 9) || a.start - b.start);
  const t0 = Math.min(now, ...rows.map((r) => r.start)), t1 = Math.max(...rows.map((r) => r.end));
  const span = Math.max(1, t1 - t0), pct = (x) => Math.min(100, Math.max(0, ((x - t0) / span) * 100));
  const day = (x) => new Date(x).toLocaleDateString(window.__lang === 'en' ? 'en-US' : 'es', { day: 'numeric', month: 'short' });
  const ticks = [0, 1, 2, 3].map((i) => t0 + (span * i) / 3);
  const need = (c) => {
    if (!c.limited || c.pity == null) return null;
    const left = Math.max(0, c.hard - c.pity);
    return c.guaranteed ? left : c.guaranteed === false ? left + c.hard : null;
  };
  return `<h3 class="section-title">${h(t('tl.title'))}</h3>
    <section class="gcard sg-tl" style="--now:${pct(now).toFixed(2)}%">
      <div class="tl-row tl-head"><span class="tl-who"></span><div class="tl-track">${ticks.map((x, i) => `<span class="tl-tick" style="left:${pct(x).toFixed(2)}%" data-edge="${i === 0 ? 'l' : i === 3 ? 'r' : ''}">${h(day(x))}</span>`).join('')}</div></div>
      ${rows.map((p) => {
        const live = p.state === 'live', n = need(p.c);
        const got = p.featured.every((f) => (p.gotIds || []).includes(f.id));
        const sure = got ? `<span class="tl-ok">✓ ${h(t('tl.got'))}</span>` : n != null ? `<span class="tl-need">${h(t('tl.need', n))}</span>` : '';
        return `<div class="tl-row ${live ? 'live' : 'soon'}">
          <div class="tl-who">${p.featured.map((f) => sgThumb(f, 'sm')).join('')}<div><b>${h(p.featured.map((f) => sgItem(f).name).join(', '))}</b><span class="hint">${h(sgCh(p.ch))}</span></div></div>
          <div class="tl-lane"><div class="tl-track"><span class="tl-bar" style="left:${pct(p.start).toFixed(2)}%;width:${Math.max(1.5, pct(p.end) - pct(p.start)).toFixed(2)}%"></span></div>
            <p class="tl-when"><span>${h(live ? t('sg.endsIn', relIn(p.end)) : t('sg.startsIn', relIn(p.start)))} · ${h(day(p.start))} – ${h(day(p.end))}</span>${sure}</p></div>
        </div>`;
      }).join('')}
      <p class="hint tl-foot">${h(t('tl.foot'))}</p>
    </section>`;
}
function renderSignals() {
  const P = S.signals || {};
  const view = P.view;
  const apk = !!window.__apk;
  const head = `<section class="cap-head"><div><h2>${h(t('sg.title'))}</h2><p class="cap-steps">${h(apk ? t('sg.stepsApk') : t('sg.steps'))}</p></div>
    <div class="row-btns">
      ${P.connected ? `<button class="btn" id="sgRefresh" ${P.busy ? 'disabled' : ''}>${h(P.busy ? t('dl.refreshing') : t('dl.refresh'))}</button>` : ''}
      ${view ? `<button class="btn primary" id="sgShare">${h(t('sg.share'))}</button>
      ${yearRecapYears(view).length ? `<button class="btn" id="sgYear">${h(t('yr.button'))}</button>` : ''}
      <button class="btn" data-sg-export="csv">${h(t('sg.csv'))}</button><button class="btn" data-sg-export="json">${h(t('sg.json'))}</button>` : ''}
      ${!apk && P.connected ? `<button class="btn ghost" id="sgOpen">${h(t('sg.open'))}</button>` : ''}
    </div></section>`;
  let body = '';
  if (!view) {
    if (apk && P.connected) body = P.lastError ? `<p class="notice">${h(P.lastError.msg)}</p>` : `<p class="hint" style="margin-top:18px">${h(t('sg.loading'))}</p>`;
    else if (apk) body = `<div class="notice dl-msg"><p>${h(t('sg.apkEmpty'))}</p><div class="row-btns" style="justify-content:flex-start"><button class="btn primary" data-go="hoyo">${h(t('empty.hoyo'))}</button><button class="btn" data-go="xfer">${h(t('xfer.fromPc'))}</button></div></div>`;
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
        <section class="gcard sg-totals"><div><b data-count="${h(view.totals?.pulls ?? '')}" data-count-fmt="nf">${h(nf(view.totals?.pulls))}</b><span>${h(t('sg.totalPulls'))}</span></div>
          <div><b data-count="${h(view.totals?.s ?? '')}" data-count-fmt="nf">${h(nf(view.totals?.s))}</b><span>${h(t('sg.totalS'))}</span></div><div><b data-count="${h(ups)}" data-count-fmt="nf">${h(nf(ups))}</b><span>${h(t('sg.totalUp'))}</span></div></section>
        <section class="gcard sg-wallet">${wallet}</section>
      </div>
      <h3 class="section-title">${h(t('sg.channels'))}</h3>
      <div class="sg-grid">${view.channels.filter((c) => c.total || c.records.length).map(sgChannelCard).join('')}</div>
      ${sgTimeline(view) || sgUpcoming(view)}
      <h3 class="section-title">${h(t('sg.plan'))}</h3>${sgPlanner(view)}
      <h3 class="section-title">${h(t('sg.history'))}</h3><div class="sg-hist" id="sgHist">${sgHistory(view)}</div>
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
  const W = Math.max(260, plot.clientWidth), H = 190, padL = 34, padR = 112, padT = 10, padB = 18;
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
// Filters for the year pictures, kept in settings: show pity or not, one channel or all, agents / W-Engines
// or everything, and which pictures go out.
const YR_SLIDES = ['cover', 'extremes', 'fifty', 'streak', 'months', 'versus', 'coll'];
const yrPrefs = () => { const p = sgPrefs(); return { guess: p.yrGuess !== false, pity: p.yrPity !== false, ch: p.yrCh || 'all', type: p.yrType || 'all', hide: Array.isArray(p.yrHide) ? p.yrHide.filter((k) => YR_SLIDES.includes(k)) : [] }; };
function yearRecapData(view, year, f = yrPrefs()) {
  const recs = yearRecs(view).filter((r) => new Date(r.time).getFullYear() === year)
    .filter((r) => f.ch === 'all' || r.ch === f.ch)
    .filter((r) => f.type === 'all' || r.kind === f.type)
    .sort((a, b) => a.time - b.time);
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
  // The collection: each agent, W-Engine or Bangboo once, how many times it came, and its fastest pity.
  const groups = new Map();
  for (const r of recs) {
    const k = `${r.kind}:${r.id}`;
    const g = groups.get(k) || { r, n: 0, best: null, last: 0 };
    g.n++; g.last = Math.max(g.last, r.time); if (r.pity && (g.best == null || r.pity < g.best)) { g.best = r.pity; g.r = r; }
    groups.set(k, g);
  }
  const coll = [...groups.values()].sort((a, b) => b.n - a.n || b.last - a.last);
  const count = (k) => coll.filter((g) => g.r.kind === k).length;
  // Streaks: most 50/50 won in a row (a guaranteed S doesn't count), and the longest wait between two S.
  let streak = 0, cur = 0;
  for (const r of marked) { if (r.mark === 'won') streak = Math.max(streak, ++cur); else if (r.mark === 'lost') cur = 0; }
  let drought = null;
  for (let i = 1; i < recs.length; i++) { const days = Math.floor((recs[i].time - recs[i - 1].time) / 86400000); if (!drought || days > drought.days) drought = { days, from: recs[i - 1], to: recs[i] }; }
  const avgPity = withPity.length ? pulls / withPity.length : null;
  return { year, f, recs, pulls, fast, slow, marked, won, lost, expected, months, best, favCh, coll, agents: count('agent'), wengines: count('wengine'), bangboos: count('bangboo'), streak, drought, avgPity };
}
const yrFace = (r, cls = '') => { const f = sgFace(r); return f.face ? `<img class="${cls} ${r.kind}" src="${h(f.face)}" data-fallback="${h(f.fallback)}" alt="">` : `<span class="${cls} noimg"></span>`; };
// Confetti along the edges of a picture, the same every time for the same year and picture.
function yrConfetti(seed) {
  let x = seed * 9301 + 49297; const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  const colors = ['#d7ff1e', '#ff4f8b', '#3aa8ff', '#ffcf5c', '#47e0a1', '#ffffff'];
  let out = '';
  for (let i = 0; i < 26; i++) {
    const band = i % 3; // top strip, left edge or right edge: away from the text
    const left = band === 0 ? rnd() * 100 : band === 1 ? rnd() * 4.5 : 95.5 + rnd() * 4.5;
    const top = band === 0 ? rnd() * 11 : 12 + rnd() * 74;
    const round = rnd() < 0.35;
    out += `<i style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%;background:${colors[Math.floor(rnd() * colors.length)]};transform:rotate(${Math.round(rnd() * 180)}deg);${round ? 'width:9px;height:9px;border-radius:50%' : ''}"></i>`;
  }
  return `<div class="yr-confetti" aria-hidden="true">${out}</div>`;
}
function yearSlides(d) {
  const who = S.signals?.player?.nickname || S.store.hoyolab?.nickname || '';
  const f = d.f;
  const scope = [f.ch !== 'all' ? sgCh(f.ch) : '', f.type !== 'all' ? t(`yr.type.${f.type}`) : ''].filter(Boolean).join(' · ');
  const foot = `<div class="yr-foot"><span>ZZZ - Proxy Desk</span><span>${h(scope || t('yr.footYear', d.year))}</span></div>`;
  const monthName = (m, style = 'long') => new Date(d.year, m, 1).toLocaleDateString(loc(), { month: style });
  const slide = (key, i, body) => (f.hide.includes(key) ? null : `<div class="yr-slide yr-${key}">${yrConfetti(d.year * 10 + i)}${body}${foot}</div>`);
  const slides = [];
  if (!d.recs.length) return [`<div class="yr-slide yr-cover">${yrConfetti(d.year)}<p class="yr-kick"><b>${h(t('yr.kicker'))}</b></p><h3 class="yr-title"><b>${h(d.year)}</b></h3><p class="yr-fun">${h(t('yr.none'))}</p>${foot}</div>`];
  slides.push(slide('cover', 1, `<div class="yr-mosaic">${d.recs.slice(-24).map((r) => yrFace(r, 'yr-m')).join('')}</div>
    <p class="yr-kick"><b>${h(t('yr.kicker'))}</b>${who ? `<span>${h(who)}</span>` : ''}</p>
    <h3 class="yr-title"><small>${h(t('yr.your'))}</small><b>${h(d.year)}</b><small>${h(t('yr.inSignals'))}</small></h3>
    <div class="yr-big"><div><b data-count="${h(d.recs.length)}" data-count-fmt="nf">${h(nf(d.recs.length))}</b><span>${h(t('yr.sCount'))}</span></div><div><b data-count="${h(d.pulls)}" data-count-fmt="nf">${h(nf(d.pulls))}</b><span>${h(t('yr.pulls'))}</span></div></div>
    <p class="yr-fun">${h(t(d.recs.length >= 40 ? 'yr.fun.lots' : d.recs.length >= 15 ? 'yr.fun.good' : 'yr.fun.few', d.recs.length))}</p>`));
  if (f.pity && d.fast && d.slow && d.fast !== d.slow) {
    const card = (r, k) => `<div class="yr-ext ${pityTone(r.pity, r.hard)}">${yrFace(r, 'yr-ext-face')}<div><p>${h(t(k))}</p><b class="yr-ext-name">${h(sgItem(r).name)}</b>
      <span class="yr-ext-pity"><b data-count="${h(r.pity)}">${h(r.pity)}</b> ${h(t(r.pity === 1 ? 'yr.pull1' : 'home.pulls'))}</span><span class="yr-ext-when">${h(sgCh(r.ch))} · ${h(new Date(r.time).toLocaleDateString(loc(), { day: 'numeric', month: 'long' }))}</span></div></div>`;
    slides.push(slide('extremes', 2, `<p class="yr-kick"><b>${h(t('yr.extremes'))}</b></p><p class="yr-fun">${h(t('yr.fun.extremes'))}</p>${card(d.fast, 'yr.fast')}${card(d.slow, 'yr.slow')}`));
  }
  const fifty = d.won + d.lost;
  if (fifty) {
    const rate = Math.round((d.won / fifty) * 100);
    const v = d.won > d.expected + 0.5 ? 'good' : d.won < d.expected - 0.5 ? 'bad' : 'avg';
    slides.push(slide('fifty', 3, `<p class="yr-kick"><b>${h(t('yr.fifty'))}</b></p><p class="yr-fun">${h(t('yr.fun.fifty'))}</p>
      <div class="yr-rate ${v}"><b data-count="${h(rate)}">${h(rate)}</b><span>%</span></div>
      <p class="yr-line">${h(t('yr.wonOf', d.won, fifty))}</p>
      <ol class="yr-strip">${d.marked.map((r, k) => `<li class="${h(r.mark)}" style="--k:${Math.min(k, 30)}" title="${h(sgItem(r).name)}">${r.mark === 'won' ? '✓' : r.mark === 'lost' ? '✕' : '★'}</li>`).join('')}</ol>
      <p class="yr-verdict ${v}">${h(t(`yr.v.${v}`, nf1(d.expected)))}</p>`));
  }
  // Streaks: 50/50 won in a row and the longest wait between two S.
  if (d.streak || (d.drought && d.recs.length > 1)) {
    const dd = d.drought, day = (r) => new Date(r.time).toLocaleDateString(loc(), { day: 'numeric', month: 'short' });
    slides.push(slide('streak', 6, `<p class="yr-kick"><b>${h(t('yr.streak'))}</b></p><p class="yr-fun">${h(t(d.streak >= 3 ? 'yr.fun.streakHot' : 'yr.fun.streak'))}</p>
      ${d.marked.length ? `<div class="yr-stk"><b data-count="${h(d.streak)}">${h(d.streak)}</b><div><span class="yr-stk-t">${h(t('yr.stkWon'))}</span><span class="yr-stk-s">${h(t('yr.stkWonSub'))}</span></div></div>` : ''}
      ${dd ? `<div class="yr-stk dry"><b data-count="${h(dd.days)}">${h(dd.days)}</b><div><span class="yr-stk-t">${h(t('yr.stkDry'))}</span><span class="yr-stk-s">${h(t('yr.stkDrySub', sgItem(dd.from).name, day(dd.from), sgItem(dd.to).name, day(dd.to)))}</span></div></div>` : ''}`));
  }
  // Month by month: one clean bar per month, its count on top, empty months as a grey line, the best one lit.
  const maxM = Math.max(1, ...d.months);
  slides.push(slide('months', 4, `<p class="yr-kick"><b>${h(t('yr.months'))}</b></p>
    <p class="yr-hero"><small>${h(t('yr.bestIs'))}</small><b>${h(monthName(d.best))}</b><span>${h(t('yr.bestCount', d.months[d.best]))}</span></p>
    <div class="yr-bars">${d.months.map((n, m) => `<div class="yr-bar ${n ? (m === d.best ? 'best' : '') : 'zero'}" style="--k:${m}"><div class="col"><i style="height:${n ? Math.max(6, Math.round((n / maxM) * 100)) : 0}%"><span class="n">${n}</span></i></div><span class="m">${h(monthName(m, 'short').replace('.', ''))}</span></div>`).join('')}</div>
    ${d.favCh ? `<p class="yr-line">${h(t('yr.favCh', sgCh(d.favCh[0]), nf(d.favCh[1])))}</p>` : ''}`));
  // This year against the one before (same filters), when there is one.
  if (d.prev && d.prev.recs.length) {
    const P = d.prev, rate = (x) => (x.won + x.lost ? Math.round((x.won / (x.won + x.lost)) * 100) : null);
    const row = (label, a, b, betterUp, fmtV = (v) => nf(v)) => {
      if (a == null || b == null) return '';
      const dir = a === b ? 'eq' : (a > b) === betterUp ? 'up' : 'down';
      return `<div class="yr-vs-row ${dir}"><span class="yr-vs-l">${h(label)}</span><span class="yr-vs-old">${h(fmtV(b))}</span><span class="yr-vs-arrow" aria-hidden="true">${a === b ? '=' : a > b ? '▲' : '▼'}</span><b class="yr-vs-new">${h(fmtV(a))}</b></div>`;
    };
    const rows = [row(t('yr.vs.s'), d.recs.length, P.recs.length, true), row(t('yr.vs.pulls'), d.pulls, P.pulls, true),
      row(t('yr.vs.rate'), rate(d), rate(P), true, (v) => `${v}%`), f.pity ? row(t('yr.vs.avg'), d.avgPity == null ? null : Math.round(d.avgPity), P.avgPity == null ? null : Math.round(P.avgPity), false) : ''].join('');
    const more = d.recs.length > P.recs.length ? 'more' : d.recs.length < P.recs.length ? 'less' : 'same';
    slides.push(slide('versus', 7, `<p class="yr-kick"><b>${h(t('yr.vs.kick', d.year, P.year))}</b></p><p class="yr-fun">${h(t(`yr.vs.fun.${more}`))}</p>
      <div class="yr-vs"><div class="yr-vs-row yr-vs-head"><span></span><span class="yr-vs-old">${h(P.year)}</span><span></span><b class="yr-vs-new">${h(d.year)}</b></div>${rows}</div>
      <p class="yr-note">${h(t('yr.vs.note'))}</p>`));
  }
  // The collection, grouped: every one fits, smaller when there are many; ×N in the corner for repeats.
  const n = d.coll.length, W = 468, H = 400, gap = 8;
  let cols = 1, size = 0;
  for (let c = 1; c <= 12; c++) { const rows = Math.ceil(n / c); const s2 = Math.min((W - (c - 1) * gap) / c, (H - (rows - 1) * gap) / rows); if (s2 > size) { size = s2; cols = c; } }
  size = Math.floor(Math.min(size, 120));
  const counts = [d.agents ? t('yr.nAgents', d.agents) : '', d.wengines ? t('yr.nWengines', d.wengines) : '', d.bangboos ? t('yr.nBangboos', d.bangboos) : ''].filter(Boolean).join(' · ');
  slides.push(slide('coll', 5, `<p class="yr-kick"><b>${h(t('yr.collection', d.year))}</b></p><p class="yr-fun">${h(counts)}</p>
    <ol class="yr-faces" style="grid-template-columns:repeat(${cols}, ${size}px);--tile:${size}px">${d.coll.map((g, k) => `<li class="${f.pity ? pityTone(g.best, g.r.hard) : ''}" style="--k:${Math.min(k, 40)}" title="${h(sgItem(g.r).name)}">${yrFace(g.r, 'yr-f')}${f.pity && g.best != null ? `<b class="pity">${h(g.best)}</b>` : ''}${g.n > 1 ? `<b class="dupes">×${h(g.n)}</b>` : ''}</li>`).join('')}</ol>
    ${f.pity ? `<p class="yr-note">${h(t('yr.collNote'))}</p>` : ''}`));
  const out = slides.filter(Boolean);
  return out.length ? out : [`<div class="yr-slide yr-cover">${yrConfetti(d.year)}<p class="yr-kick"><b>${h(t('yr.kicker'))}</b></p><p class="yr-fun">${h(t('yr.noSlides'))}</p>${foot}</div>`];
}
async function openYearRecap(opener = document.activeElement) {
  const view = S.signals?.view; if (!view) return;
  const years = yearRecapYears(view); if (!years.length) return;
  const apk = !!window.__apk;
  const st = { year: years[0], i: 0, slides: [], guessed: new Set(), story: false, paused: false, timer: null, t0: 0, left: 0 };
  const STORY_MS = 5000;
  let modal = $('#yrModal');
  if (!modal) { modal = document.createElement('div'); modal.id = 'yrModal'; modal.className = 'modal'; document.body.appendChild(modal); }
  modal.hidden = false;
  modal.innerHTML = `<div class="modal-inner yr-inner" role="dialog" aria-modal="true" aria-label="${h(t('yr.title'))}">
    <div class="yr-opts">${years.length > 1 ? `<div class="seg" role="group" aria-label="${h(t('yr.year'))}">${years.map((y) => `<button type="button" class="btn small" data-yr="${y}">${y}</button>`).join('')}</div>` : ''}
      ${apk ? `<details class="yr-more"><summary class="btn small">${h(t('yr.f.more'))}</summary>` : ''}
      <div class="yr-filters">
        <label class="yr-f-ch">${h(t('yr.f.ch'))} <select id="yrCh"><option value="all">${h(t('yr.f.allCh'))}</option>${[...new Set(yearRecs(view).map((r) => r.ch))].map((c) => `<option value="${h(c)}">${h(sgCh(c))}</option>`).join('')}</select></label>
        <div class="seg" role="group" aria-label="${h(t('yr.f.type'))}">${['all', 'agent', 'wengine'].map((k) => `<button type="button" class="btn small" data-yr-type="${k}">${h(t(`yr.f.type.${k}`))}</button>`).join('')}</div>
        <label class="chk"><input type="checkbox" id="yrPity"> ${h(t('yr.f.pity'))}</label>
        <label class="chk"><input type="checkbox" id="yrGuess"> ${h(t('yr.f.guess'))}</label>
      </div>
      <div class="yr-pick" role="group" aria-label="${h(t('yr.f.slides'))}"><span class="hint">${h(t('yr.f.slides'))}</span>${YR_SLIDES.map((k) => `<button type="button" class="yr-chip" data-yr-slide="${k}">${h(t(`yr.s.${k}`))}</button>`).join('')}</div>
      ${apk ? '</details>' : ''}
    </div>
    <div class="yr-story-top"><div class="yr-prog"></div><button type="button" class="yr-story-x" id="yrStoryX" aria-label="${h(t('yr.storyExit'))}">✕</button></div>
    <div class="yr-stage"><button type="button" class="yr-nav prev" aria-label="${h(t('yr.prev'))}">‹</button><div id="yrSlide" aria-live="polite"></div><button type="button" class="yr-nav next" aria-label="${h(t('yr.next'))}">›</button></div>
    <p class="yr-story-hint hint">${h(t('yr.storyHint'))}</p>
    <div class="yr-dots"></div>
    <div class="modal-actions">
      <button class="btn" id="yrStory">▶ ${h(t('yr.story'))}</button>
      <button class="btn" id="yrVideo">${h(t('yv.make'))}</button>
      <button class="btn primary" id="yrSave">${h(apk ? t('sg.sh.send') : t('yr.save'))}</button>
      ${apk ? '' : `<button class="btn" id="yrSaveAll">${h(t('yr.saveAll'))}</button><button class="btn" id="yrCopy">${h(t('share.copy'))}</button>`}
      <button class="btn ghost" id="yrClose">${h(t('share.close'))}</button></div>
    <div class="yr-vpanel" id="yrVPanel" hidden role="dialog" aria-modal="true" aria-labelledby="yrVTitle"></div></div>`;
  const settle = async () => {
    await imgsReady($('#yrSlide'));
    await document.fonts.ready;
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  };
  // Slides are drawn at 540×675 and scaled down to fit small windows and phones.
  const fit = () => {
    const narrow = window.matchMedia('(max-width: 620px)').matches;
    // Room left after the filters, the dots and the buttons above and below the picture.
    const around = st.story ? (modal.querySelector('.yr-story-top')?.offsetHeight || 0) + (modal.querySelector('.yr-story-hint')?.offsetHeight || 0) + (narrow ? 70 : 60)
      : (modal.querySelector('.yr-opts')?.offsetHeight || 0) + (modal.querySelector('.yr-dots')?.offsetHeight || 0) + (modal.querySelector('.modal-actions')?.offsetHeight || 0) + (narrow ? 130 : 90);
    const w = window.innerWidth - (narrow || st.story ? 24 : 150), hgt = window.innerHeight - around;
    $('#yrSlide').style.zoom = String(Math.min(1, w / 540, hgt / 675));
  };
  const keyOf = (k) => (/yr-slide yr-(\w+)/.exec(st.slides[k] || '') || [])[1] || '';
  // "Guess before you see": a question on top of the month and 50/50 pictures, once per year and picture.
  // It is drawn over the picture, never inside it, so saved pictures never show it.
  const guessHTML = (key) => {
    const d = st.data;
    if (key === 'months') {
      const others = d.months.map((n, m) => [n, m]).filter(([, m]) => m !== d.best).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 3).map(([, m]) => m);
      const opts = [d.best, ...others].sort((a, b) => ((a * 7 + d.year) % 12) - ((b * 7 + d.year) % 12));
      return { q: t('yr.g.month'), opts: opts.map((m) => [String(m), new Date(d.year, m, 1).toLocaleDateString(loc(), { month: 'long' })]), ok: (v) => Number(v) === d.best, exact: false };
    }
    if (key === 'fifty') {
      const n = d.won + d.lost, r = n ? d.won / n : 0.5;
      return { q: t('yr.g.fifty'), opts: [['yes', t('yr.g.yes')], ['no', t('yr.g.no')]], ok: (v) => (r > 0.5 ? v === 'yes' : r < 0.5 ? v === 'no' : true), exact: r === 0.5 };
    }
    return null;
  };
  const needsGuess = (k) => st.data?.f.guess && !!guessHTML(keyOf(k)) && !st.guessed.has(`${st.year}:${keyOf(k)}`);
  const animate = () => {
    const sl = $('#yrSlide').firstElementChild; if (!sl || lessMotion()) return;
    sl.classList.add('anim');
    sl.querySelectorAll('[data-count]').forEach((el) => countUp(el, el.dataset.count, 900, 250, el.dataset.countFmt === 'nf' ? nf : null));
  };
  // Freezes the picture in its final state (for saving): no animation half way, numbers at their value.
  const still = () => { const sl = $('#yrSlide').firstElementChild; if (sl) { sl.classList.remove('anim'); sl.classList.add('still'); } $('#yrSlide .yr-guess')?.remove(); };
  const askGuess = () => {
    const key = keyOf(st.i), g = guessHTML(key);
    const box = document.createElement('div'); box.className = 'yr-guess';
    box.innerHTML = `<p class="yr-g-kick">${h(t('yr.g.kick'))}</p><p class="yr-g-q">${h(g.q)}</p><div class="yr-g-opts">${g.opts.map(([v, l]) => `<button type="button" class="yr-g-opt" data-g="${h(v)}">${h(l)}</button>`).join('')}</div>
      <button type="button" class="yr-g-skip">${h(t('yr.g.skip'))}</button>`;
    $('#yrSlide').appendChild(box);
    const reveal = (txt, cls) => {
      st.guessed.add(`${st.year}:${key}`);
      box.innerHTML = txt ? `<p class="yr-g-res ${cls}">${h(txt)}</p>` : '';
      box.classList.add('done');
      setTimeout(() => { box.remove(); animate(); if (st.story) storyRun(STORY_MS); }, txt ? 1100 : 0);
    };
    box.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const ok = g.ok(b.dataset.g); reveal(g.exact ? t('yr.g.half') : ok ? t('yr.g.right') : t('yr.g.wrong'), ok ? 'ok' : 'no'); }));
    box.querySelector('.yr-g-skip').addEventListener('click', (e) => { e.stopPropagation(); reveal('', ''); });
    box.addEventListener('pointerdown', (e) => e.stopPropagation());
    box.querySelector('[data-g]')?.focus({ preventScroll: true });
  };
  // Story mode: full screen, each picture on its own for 5 s with bars on top; tap the right side for the
  // next one, the left side to go back, hold to pause.
  const storyBars = () => { modal.querySelector('.yr-prog').innerHTML = st.slides.map((_, k) => `<span class="${k < st.i ? 'done' : k === st.i ? 'now' : ''}"><i></i></span>`).join(''); };
  const storyRun = (ms) => {
    clearTimeout(st.timer); if (!st.story) return;
    const bar = modal.querySelector('.yr-prog .now i');
    if (needsGuess(st.i) || $('#yrSlide .yr-guess')) { if (bar) bar.style.width = '0%'; return; }
    st.left = ms; st.t0 = performance.now();
    if (bar) { bar.style.transition = 'none'; bar.style.width = `${(1 - ms / STORY_MS) * 100}%`; void bar.offsetWidth; bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%'; }
    st.timer = setTimeout(() => { if (st.i < st.slides.length - 1) show(st.i + 1); else { const b2 = modal.querySelector('.yr-prog .now'); b2?.classList.replace('now', 'done'); } }, ms);
  };
  const storyPause = (on) => {
    if (!st.story || st.paused === on) return;
    st.paused = on; modal.classList.toggle('paused', on);
    const bar = modal.querySelector('.yr-prog .now i');
    if (on) { clearTimeout(st.timer); st.left = Math.max(0, st.left - (performance.now() - st.t0)); if (bar) { bar.style.transition = 'none'; bar.style.width = `${(1 - st.left / STORY_MS) * 100}%`; } } else storyRun(st.left);
  };
  const storyToggle = (on) => {
    st.story = on; st.paused = false; clearTimeout(st.timer);
    modal.classList.toggle('story', on); modal.classList.remove('paused');
    fit();
    if (on) { storyBars(); storyRun(STORY_MS); $('#yrStoryX').focus({ preventScroll: true }); } else $('#yrStory').focus({ preventScroll: true });
  };
  const show = async (i, { quiet = false } = {}) => {
    st.i = Math.max(0, Math.min(st.slides.length - 1, i));
    $('#yrSlide').innerHTML = st.slides[st.i];
    fit();
    if (st.story) storyBars();
    modal.querySelector('.yr-dots').innerHTML = st.slides.map((_, k) => `<button type="button" class="${k === st.i ? 'on' : ''}" data-yr-i="${k}" aria-label="${h(t('yr.slideN', k + 1, st.slides.length))}" aria-current="${k === st.i}"></button>`).join('');
    modal.querySelector('.prev').disabled = st.i === 0; modal.querySelector('.next').disabled = st.i === st.slides.length - 1;
    modal.querySelectorAll('[data-yr]').forEach((b) => { const on = Number(b.dataset.yr) === st.year; b.classList.toggle('primary', on); b.setAttribute('aria-pressed', String(on)); });
    if (quiet) { still(); await settle(); return; }
    if (needsGuess(st.i)) askGuess(); else animate();
    if (st.story) storyRun(STORY_MS);
    await settle();
  };
  // Filters: the controls show the saved choice; each change is saved and the pictures are made again.
  const syncOpts = () => {
    const f = yrPrefs();
    $('#yrCh').value = [...$('#yrCh').options].some((o) => o.value === f.ch) ? f.ch : 'all';
    modal.querySelectorAll('[data-yr-type]').forEach((b) => { const on = b.dataset.yrType === f.type; b.classList.toggle('primary', on); b.setAttribute('aria-pressed', String(on)); });
    $('#yrPity').checked = f.pity;
    $('#yrGuess').checked = f.guess;
    modal.querySelectorAll('[data-yr-slide]').forEach((b) => { const on = !f.hide.includes(b.dataset.yrSlide); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  };
  const load = async (year, keep = false) => {
    st.year = year; syncOpts();
    const d = yearRecapData(view, year);
    if (years.includes(year - 1)) d.prev = yearRecapData(view, year - 1, d.f);
    st.data = d; st.slides = yearSlides(d); await show(keep ? st.i : 0);
  };
  const setF = (patch) => { sgSetPref(patch); void load(st.year, true); };
  const capture = async () => { still(); await settle(); const r = $('#yrSlide').firstElementChild.getBoundingClientRect(); return window.zzz.shareCapture({ x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }); };
  const name = (k) => `ZZZ-${t('yr.file')}-${st.year}-${k + 1}`;
  await load(st.year);
  modal.querySelector('.prev').addEventListener('click', () => show(st.i - 1));
  modal.querySelector('.next').addEventListener('click', () => show(st.i + 1));
  modal.querySelector('.yr-dots').addEventListener('click', (e) => { const b = e.target.closest('[data-yr-i]'); if (b) show(Number(b.dataset.yrI)); });
  modal.querySelectorAll('[data-yr]').forEach((b) => b.addEventListener('click', () => load(Number(b.dataset.yr))));
  $('#yrCh').addEventListener('change', (e) => setF({ yrCh: e.target.value }));
  modal.querySelectorAll('[data-yr-type]').forEach((b) => b.addEventListener('click', () => setF({ yrType: b.dataset.yrType })));
  modal.querySelector('.yr-more')?.addEventListener('toggle', () => fit());
  $('#yrPity').addEventListener('change', (e) => setF({ yrPity: e.target.checked }));
  $('#yrGuess').addEventListener('change', (e) => setF({ yrGuess: e.target.checked }));
  $('#yrStory').addEventListener('click', () => storyToggle(true));
  $('#yrStoryX').addEventListener('click', () => storyToggle(false));
  let downAt = 0, holdT = null;
  $('#yrSlide').addEventListener('pointerdown', (e) => { if (!st.story) return; downAt = performance.now(); holdT = setTimeout(() => storyPause(true), 250); e.preventDefault(); });
  $('#yrSlide').addEventListener('pointerup', (e) => {
    if (!st.story || !downAt) return;
    clearTimeout(holdT); const held = performance.now() - downAt; downAt = 0;
    if (st.paused) { storyPause(false); return; }
    if (held > 250) return;
    const r = $('#yrSlide').getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.35) show(st.i - 1); else if (st.i < st.slides.length - 1) show(st.i + 1);
  });
  $('#yrSlide').addEventListener('pointerleave', () => { clearTimeout(holdT); downAt = 0; if (st.paused) storyPause(false); });
  modal.querySelectorAll('[data-yr-slide]').forEach((b) => b.addEventListener('click', () => {
    const f = yrPrefs(); const k = b.dataset.yrSlide;
    const hide = f.hide.includes(k) ? f.hide.filter((x) => x !== k) : [...f.hide, k];
    if (hide.length >= YR_SLIDES.length) { toast(t('yr.keepOne'), 'warn'); return; }
    setF({ yrHide: hide });
  }));
  $('#yrSave').addEventListener('click', async () => { try { const p = await window.zzz.shareSave(await capture(), name(st.i)); if (p && !apk) toast(t('share.saved', p)); } catch (e) { toast(cleanErr(e), 'warn'); } });
  $('#yrCopy')?.addEventListener('click', async () => { await window.zzz.shareCopy(await capture()); toast(t('share.copied')); });
  $('#yrSaveAll')?.addEventListener('click', async () => {
    const keep = st.i; const items = [];
    for (let k = 0; k < st.slides.length; k++) { await show(k, { quiet: true }); items.push({ dataUrl: await capture(), name: name(k) }); }
    await show(keep, { quiet: true });
    try { const dir = await window.zzz.shareSaveMany(items); if (dir) toast(t('yr.savedAll', items.length, dir)); } catch (e) { toast(cleanErr(e), 'warn'); }
  });
  // Video for reels (app-video.js): the pictures as they are now (filters, hidden ones, guess on or off).
  const vp = $('#yrVPanel');
  const vState = { busy: false, cancel: false };
  const vPanel = async () => {
    let info = null; try { info = await window.zzz.yrAudioInfo?.(); } catch { info = null; }
    const secs = Math.round(yvTimeline(st.slides.map((_, k) => ({ guess: needsGuessVideo(k) }))).dur);
    vp.innerHTML = `<div class="yr-vbox"><h4 id="yrVTitle">${h(t('yv.title'))}</h4><p class="hint">${h(t('yv.intro', secs))}</p>
      <fieldset class="yr-vaudio"><legend>${h(t('yv.audio'))}</legend>
        <label class="check"><input type="radio" name="yvA" value="app" ${info ? '' : 'checked'}> ${h(t('yv.appSound'))}</label>
        <label class="check"><input type="radio" name="yvA" value="mine" ${info ? 'checked' : ''} ${info ? '' : 'disabled'}> ${h(info ? t('yv.mine', info.name) : t('yv.mineNone'))}</label>
        <label class="check"><input type="radio" name="yvA" value="none"> ${h(t('yv.silent'))}</label>
        <div class="row-btns" style="justify-content:flex-start"><button type="button" class="btn small" id="yvPick">${h(t(info ? 'yv.change' : 'yv.pick'))}</button>${info ? `<button type="button" class="btn small ghost" id="yvClear">${h(t('yv.clear'))}</button>` : ''}</div>
        <p class="hint">${h(t('yv.audioHint'))}</p></fieldset>
      <div class="yr-vprog" hidden><div class="yr-vbar"><i></i></div><p class="hint" aria-live="polite"></p></div>
      <div class="modal-actions"><button class="btn primary" id="yvGo">${h(t('yv.go'))}</button><button class="btn ghost" id="yvCancel">${h(t('share.close'))}</button></div></div>`;
    vp.hidden = false;
    $('#yvPick').addEventListener('click', async () => { try { const r = await window.zzz.yrAudioPick(); if (r) await vPanel(); } catch (e) { toast(cleanErr(e), 'warn'); } });
    $('#yvClear')?.addEventListener('click', async () => { await window.zzz.yrAudioClear(); await vPanel(); });
    $('#yvCancel').addEventListener('click', () => { if (vState.busy) vState.cancel = true; else { vp.hidden = true; $('#yrVideo').focus(); } });
    $('#yvGo').addEventListener('click', vMake);
    $('#yvGo').focus();
  };
  const needsGuessVideo = (k) => !!(st.data?.f.guess && guessHTML(keyOf(k)));
  const vMake = async () => {
    if (vState.busy) return;
    vState.busy = true; vState.cancel = false;
    const prog = vp.querySelector('.yr-vprog'), bar = prog.querySelector('i'), txt = prog.querySelector('p');
    prog.hidden = false; $('#yvGo').disabled = true; vp.querySelectorAll('.yr-vaudio input, .yr-vaudio button').forEach((x) => { x.disabled = true; });
    $('#yvCancel').textContent = t('yv.stop');
    try {
      const pick = vp.querySelector('input[name="yvA"]:checked')?.value || 'app';
      const userAudio = pick === 'mine' ? await window.zzz.yrAudioGet() : null;
      const slides = st.slides.map((html, k) => {
        const key = keyOf(k), g = needsGuessVideo(k) ? guessHTML(key) : null;
        return { html, key, guess: g ? { q: g.q, opts: g.opts, right: g.opts.filter(([v]) => g.ok(v)).map(([v]) => v), half: g.exact } : null };
      });
      const res = await yrMakeVideo({ slides, year: st.year, userAudio, silent: pick === 'none', cancelled: () => vState.cancel,
        onProgress: (p) => { bar.style.width = `${Math.round(p * 100)}%`; txt.textContent = t(p < 0.25 ? 'yv.stepPics' : p < 0.3 ? 'yv.stepSound' : 'yv.stepVideo', Math.round(p * 100)); } });
      txt.textContent = t('yv.saving');
      const saved = await window.zzz.yrSaveVideo(res.bytes, `ZZZ-${t('yr.file')}-${st.year}`);
      txt.textContent = pick === 'none' ? t('yv.doneSilent') : res.audio === 'opus' ? t(apk ? 'yv.doneOpusApk' : 'yv.doneOpus') : t('yv.done');
      if (saved === 'gallery') { txt.textContent = `${txt.textContent} ${t('yv.inGallery')}`; toast(t('yv.inGallery')); } else if (saved && !apk) toast(t('share.saved', saved));
    } catch (e) {
      txt.textContent = String(e?.message) === 'cancel' ? t('yv.cancelled') : t('yv.failed', cleanErr(e));
    } finally {
      vState.busy = false;
      if (vp.isConnected) {
        $('#yvGo').disabled = false; $('#yvCancel').textContent = t('share.close');
        vp.querySelectorAll('.yr-vaudio input, .yr-vaudio button').forEach((x) => { x.disabled = false; });
        const mineR = vp.querySelector('input[value="mine"]'); if (mineR && !$('#yvClear')) mineR.disabled = true; // no audio picked yet
      }
    }
  };
  $('#yrVideo').addEventListener('click', () => { if (!yvSupport()) { toast(t('yv.noSupport'), 'warn'); return; } clearTimeout(st.timer); void vPanel(); });
  const close = () => { if (vState.busy) vState.cancel = true; vp.hidden = true; clearTimeout(st.timer); st.story = false; modal.classList.remove('story', 'paused'); modal.hidden = true; document.removeEventListener('keydown', key); window.removeEventListener('resize', fit); opener?.focus?.(); };
  const key = (e) => { if (!vp.hidden) { if (e.key === 'Escape' && !vState.busy) { vp.hidden = true; $('#yrVideo').focus(); } return; } if (e.key === 'Escape') { if (st.story) storyToggle(false); else close(); } else if (e.key === ' ' && st.story) { e.preventDefault(); storyPause(!st.paused); } else if (e.key === 'ArrowRight') show(st.i + 1); else if (e.key === 'ArrowLeft') show(st.i - 1); };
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
  // Sparks in the element's colour, flying out from behind the art.
  const sparks = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 360 + (i % 3) * 7, d = 18 + ((i * 37) % 26), z = 6 + ((i * 11) % 9); return `<i style="--a:${a}deg;--d:${d}vmin;--z:${z}px;--t:${(i % 5) * 0.06}s"></i>`; }).join('');
  el.innerHTML = `<div class="nsx-flash"></div><div class="nsx-burst"></div><div class="nsx-sparks" aria-hidden="true">${sparks}</div><div class="nsx-slash a"></div><div class="nsx-slash b"></div>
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
  if (r.pity != null) countUp(el.querySelector('.nsx-pity b'), r.pity, 900, 850);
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
function openWhy(agentId, slot, opener, b = S.builds.get(agentId)) {
  const r = b?.result; const ds = r?.discScores?.[slot]; const disc = r?.discs?.[slot];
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
  const pcOf = (id) => S.pcBuilds?.find((build) => build.agentId === id);
  const scoreOf = (id) => {
    const c = S.builds.get(id)?.result?.composite;
    if (c) return c.rating?.grade !== 'INCOMPLETE' ? c.score : null;
    const pc = pcOf(id);
    return pc?.grade !== 'INCOMPLETE' ? pc?.score ?? null : null;
  };
  let weakest = null;
  for (const a of team.agents) { const s = scoreOf(a.id); if (s != null && (!weakest || s < weakest.score)) weakest = { id: a.id, score: s }; }
  const withBuilds = team.agents.filter((a) => scoreOf(a.id) != null).length;
  const ag = team.agents.map((a) => {
    const info = S.agentsById.get(a.id);
    const b = S.builds.get(a.id);
    const pc = b ? null : pcOf(a.id);
    const rating = b?.result?.composite?.rating;
    const weak = weakest && weakest.id === a.id && withBuilds > 1;
    const score = scoreOf(a.id);
    return `<button type="button" class="ch-agent ${weak ? 'weak' : ''}" ${pc ? 'data-pc-agent' : 'data-open-agent'}="${h(a.id)}" ${b || pc ? '' : 'disabled'}>
      ${info?.icon ? `<img src="${h(img(info.icon))}" alt="">` : '<span class="noimg"></span>'}
      <span class="nm">${h(info?.name || t('agent.n', a.id))}</span>
      <span class="sc">${score != null ? `${h(score)} ${rating ? chip(rating) : medal(pc.grade, 'sm')}` : `<span class="hint">${h(b || pc ? t('roster.incomplete') : t('ch.noBuild'))}</span>`}</span></button>`;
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
  $('#main').innerHTML = `<section class="cap-head"><div><h2>${h(t('ch.title'))}</h2><p class="cap-steps">${h(t(window.__apk ? 'ch.apkSteps' : 'ch.steps'))}</p></div>
    <div class="row-btns"><div class="seg"><button class="btn small ${prev ? '' : 'primary'}" data-period="cur">${h(t('ch.current'))}</button><button class="btn small ${prev ? 'primary' : ''}" data-period="prev">${h(t('ch.previous'))}</button></div>
    ${window.__apk && !S.store.hoyolab?.connected ? '' : `<button class="btn small" id="chRefresh">${h(t('dl.refresh'))}</button>`}</div></section><div id="chBody"><p class="hint" style="margin-top:18px">${h(t('dl.refreshing'))}</p></div>`;
  $('#main').querySelectorAll('[data-period]').forEach((b) => b.addEventListener('click', () => { S.chPrev = b.dataset.period === 'prev'; renderChallenges(); }));
  $('#chRefresh')?.addEventListener('click', () => renderChallenges({ force: true }));
  let d;
  try { d = await window.zzz.getChallenges({ previous: prev, force }); } catch (e) { d = { errors: { all: cleanErr(e) } }; }
  if (S.view !== 'challenges' || !!S.chPrev !== prev) return;
  const body = $('#chBody'); if (!body) return;
  if (!d) { body.innerHTML = `<p class="notice">${h(t('ch.apkEmpty'))}</p>`; return; }
  if (d.errors?.all) { body.innerHTML = `<p class="notice">${h(d.errors.all)}</p>`; return; }
  body.innerHTML = challengeSection('shiyu', d.shiyu, d.errors?.shiyu) + challengeSection('assault', d.assault, d.errors?.assault)
    + `<p class="hint dl-foot">${h(t('dl.updated', ago(new Date(d.at).toISOString())))}</p>`;
  body.querySelectorAll('[data-open-agent]').forEach((b) => b.addEventListener('click', () => { S.selected = b.dataset.openAgent; S.view = 'build'; renderRoster(); render(); }));
  bindReadOnlyBuilds();
}
