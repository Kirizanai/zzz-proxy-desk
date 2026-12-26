// Shape of game_record_zzz/api/zzz/note "data" (as documented by genshin.py's ZZZNotes model).
module.exports = {
  energy: { progress: { max: 240, current: 172 }, restore: 24480 },
  vitality: { max: 400, current: 200 },
  vhs_sale: { sale_state: 'SaleStateDone' },
  card_sign: 'CardSignNo',
  bounty_commission: { num: 2, total: 4, refresh_time: 300000 },
  survey_points: { num: 4000, total: 8000, is_max_level: false },
  abyss_refresh: 300000,
  coffee: null,
  weekly_task: { cur_point: 600, max_point: 1300, refresh_time: 300000 },
  member_card: { is_open: true, member_card_state: 'MemberCardStateACK', exp_time: '1000000' },
  temple_running: {
    bench_state: 'BenchStateCanProduce', currency_next_refresh_ts: '400000', current_currency: 3200,
    expedition_state: 'ExpeditionStateInProgress', level: 12, shelve_state: 'ShelveStateSelling', weekly_currency_max: 6000,
    auto_work: { is_auto_work_running: true, auto_work_ended: false, left_ts: 7200 },
  },
};
