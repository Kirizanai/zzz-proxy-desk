'use strict';
/**
 * ZZZ real-time notes from HoYoLAB, normalized, plus the time math for battery and daily resets.
 * Battery Charge refills 1 point every 6 minutes; `restore` is the seconds left until it is full.
 */
const UNIT = 360;

const VIDEO = { SaleStateDone: 'done', SaleStateNo: 'closed', SaleStateDoing: 'open' };
const BENCH = { BenchStateCanProduce: 'ready', BenchStateProducing: 'busy' };
const SHELF = { ShelveStateCanSell: 'ready', ShelveStateSelling: 'busy', ShelveStateSoldOut: 'soldout' };
const EXPED = { ExpeditionStateInCanSend: 'ready', ExpeditionStateInProgress: 'busy', ExpeditionStateEnd: 'done' };

const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
const ahead = (now, sec) => (num(sec) == null ? null : now + Number(sec) * 1000);

function parseNotes(d, now = Date.now()) {
  if (!d || typeof d !== 'object') throw new Error('empty notes');
  const e = d.energy || {};
  const prog = e.progress || {};
  const battery = num(prog.current) == null ? null : {
    current: Number(prog.current), max: Number(prog.max) || 240, restore: Math.max(0, Number(e.restore) || 0),
  };
  if (battery) battery.fullAt = now + battery.restore * 1000;
  const vit = d.vitality || {};
  const engagement = num(vit.current) == null ? null : { current: Number(vit.current), max: Number(vit.max) || 400 };
  const scratch = d.card_sign == null ? null : d.card_sign === 'CardSignDone';
  const video = d.vhs_sale?.sale_state ? VIDEO[d.vhs_sale.sale_state] || 'unknown' : null;
  const bc = d.bounty_commission;
  const bounty = bc && num(bc.total) ? { current: Number(bc.num) || 0, total: Number(bc.total), resetAt: ahead(now, bc.refresh_time) } : null;
  const sp = d.survey_points;
  const survey = sp && num(sp.total) ? { current: Number(sp.num) || 0, total: Number(sp.total), maxed: !!sp.is_max_level } : null;
  const wt = d.weekly_task;
  const ridu = wt && num(wt.max_point) ? { current: Number(wt.cur_point) || 0, max: Number(wt.max_point), resetAt: ahead(now, wt.refresh_time) } : null;
  const tr = d.temple_running;
  const temple = tr && typeof tr === 'object' ? {
    level: num(tr.level),
    currency: num(tr.current_currency), currencyMax: num(tr.weekly_currency_max), resetAt: ahead(now, tr.currency_next_refresh_ts),
    bench: BENCH[tr.bench_state] || 'unknown', shelf: SHELF[tr.shelve_state] || 'unknown', expedition: EXPED[tr.expedition_state] || 'unknown',
    autoWork: tr.auto_work ? { running: !!tr.auto_work.is_auto_work_running, ended: !!tr.auto_work.auto_work_ended, endsAt: ahead(now, tr.auto_work.left_ts) } : null,
  } : null;
  return { fetchedAt: now, battery, engagement, scratch, video, weekly: { ridu, bounty, survey }, temple };
}

/** Battery value at time t, assuming nothing was spent since the notes were read. */
function batteryAt(n, t = Date.now()) {
  const b = n?.battery; if (!b) return null;
  const left = b.restore - (t - n.fetchedAt) / 1000;
  if (left <= 0) return b.max;
  return Math.max(b.current, b.max - Math.ceil(left / UNIT));
}

/** When the battery reaches `level` (ms epoch). Returns fetchedAt if it is already there. */
function batteryReachesAt(n, level) {
  const b = n?.battery; if (!b) return null;
  const x = Math.min(Math.max(1, Math.round(level)), b.max);
  if (b.current >= x) return n.fetchedAt;
  return n.fetchedAt + Math.max(0, b.restore - (b.max - x) * UNIT) * 1000;
}

// Daily reset is 04:00 server time. prod_gf_us is UTC-5, prod_gf_eu UTC+1, Asia and TW/HK/MO UTC+8.
const RESET_UTC_HOUR = { prod_gf_us: 9, prod_gf_eu: 3, prod_gf_jp: 20, prod_gf_sg: 20 };
/** Identifies the game day (changes at the server's daily reset). */
function gameDayKey(region, t = Date.now()) {
  const h = RESET_UTC_HOUR[region] ?? 9;
  return new Date(t - h * 3600_000).toISOString().slice(0, 10);
}

module.exports = { parseNotes, batteryAt, batteryReachesAt, gameDayKey, UNIT };
