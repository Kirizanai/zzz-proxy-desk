// Signal Search replies shaped like HoYoLAB's official tool (index, cur_pool_stat, hist_pool_stat), rebuilt
// from a real account's S-Rank list (fixtures-gacha-rows.txt: channel|cur/hist|version|item|rarity|up|new|pity|time|pull|type).
// No UID or personal details. Names come from the app's game data.
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, '../app/data/assets/data');
const agents = new Map(require(path.join(DATA, 'agents.json')).map((a) => [String(a.id), a.name]));
const wl = require(path.join(DATA, 'wengines.json')); const weng = new Map((Array.isArray(wl) ? wl : Object.values(wl)).map((w) => [String(w.Id), w.Name]));
const bb = require(path.join(DATA, 'bangboo.json'));
const NAME = (id, type) => (type === 'Avatar' ? agents.get(id) : type === 'Weapon' ? weng.get(id) : bb.names[id]) || `#${id}`;
const TYPE = { 1: 'GACHA_TYPE_PERMANENT', 2: 'GACHA_TYPE_CHARACTER_UP', 3: 'GACHA_TYPE_WEAPON_UP', 5: 'GACHA_TYPE_BANGBOO', 102: 'GACHA_TYPE_CHARACTER_RETURN', 103: 'GACHA_TYPE_WEAPON_RETURN' };
const ICON = 'https://act-webstatic.hoyoverse.com/game_record/zzzv2/role_square_avatar/role_square_avatar_';
const rows = fs.readFileSync(path.join(__dirname, 'fixtures-gacha-rows.txt'), 'utf8').trim().split('\n').map((l) => {
  const [n, src, ver, id, rarity, up, nw, pity, time, sort, type] = l.split('|');
  return { n: Number(n), src, ver, rec: { item_id: id, name: NAME(id, type), icon: type === 'Avatar' ? `${ICON}${id}.png` : '', item_type: `ItemType_${type}`, rarity, is_up: up === '1', up_tag: nw === 'N' ? 'UP_TAG_NEW' : 'UP_TAG_NONE', count: pity, record_time: time, sort } };
});
const NOW = 1796597000; // seconds, a few days into version 3.4
const pool = (n, ver, state, records, extra = {}) => ({ gacha_type: TYPE[n], gacha_state: state, start_ts: 0, end_ts: 0, sup_lock_show: false, left_start_ts: 0, left_end_ts: 0, version: ver, cur_item_list: [], cur_records: records, ...extra });
const feat = (id, type, isNew = true) => ({ item_id: id, name: NAME(id, type), icon: type === 'Avatar' ? `${ICON}${id}.png` : '', item_type: `ItemType_${type}`, rarity: 'S', is_up: true, up_tag: isNew ? 'UP_TAG_NEW' : 'UP_TAG_NONE', count: '0', record_time: '0', sort: '0' });
const curOf = (n) => rows.filter((r) => r.n === n && r.src === 'c').map((r) => r.rec);
const index = {
  type_stats: [
    { gacha_type: TYPE[2], total_count: '4926', up_count: '44', avr_up_count: '111.4', has_data_vers: ['3.4', '3.2', '3.1', '3.0', '2.7', '2.6', '2.5', '2.4', '2.3', '2.2', '2.1', '2.0', '1.7', '1.6', '1.5', '1.4', '1.3', '1.2', '1.1', '1.0'], new_s_max_times: 65, next_s_cur_times: 25, s_count: '73' },
    { gacha_type: TYPE[102], total_count: '20', up_count: '0', avr_up_count: '0', has_data_vers: ['3.1', '2.5'], new_s_max_times: 70, next_s_cur_times: 20, s_count: '0' },
    { gacha_type: TYPE[3], total_count: '1389', up_count: '25', avr_up_count: '55.2', has_data_vers: ['3.4', '3.3', '3.2', '3.1', '3.0', '2.7', '2.6', '2.5', '2.3', '2.2', '2.1', '2.0', '1.7', '1.6', '1.5', '1.4', '1.3', '1.2', '1.1', '1.0'], new_s_max_times: 71, next_s_cur_times: 9, s_count: '31' },
    { gacha_type: TYPE[103], total_count: '0', up_count: '0', avr_up_count: '', has_data_vers: [], new_s_max_times: 80, next_s_cur_times: 0, s_count: '0' },
    { gacha_type: TYPE[1], total_count: '396', up_count: '0', avr_up_count: '45.9', has_data_vers: ['3.4', '3.0', '2.5', '2.0', '1.7', '1.5', '1.3', '1.2', '1.1', '1.0'], new_s_max_times: 61, next_s_cur_times: 29, s_count: '8' },
    { gacha_type: TYPE[5], total_count: '1658', up_count: '31', avr_up_count: '53.2', has_data_vers: ['3.4', '3.2', '3.1', '3.0', '2.6', '2.5', '2.4', '2.2', '2.1', '2.0', '1.7', '1.5', '1.4', '1.3', '1.2', '1.1', '1.0'], new_s_max_times: 72, next_s_cur_times: 8, s_count: '31' },
  ],
  total_gacha_count: '6731', total_s_count: '112',
  cur_tickets: [
    { ticket_type: 'GACHA_TICKET_TYPE_RECHARGE_MONOCHROME', ticket_cnt: 2721 }, { ticket_type: 'GACHA_TICKET_TYPE_POLYCHROME', ticket_cnt: 2501 },
    { ticket_type: 'GACHA_TICKET_TYPE_ENCRYPTED_MASTER_TAPE', ticket_cnt: 7 }, { ticket_type: 'GACHA_TICKET_TYPE_MASTER_TAPE', ticket_cnt: 263 }, { ticket_type: 'GACHA_TICKET_TYPE_BOOPON', ticket_cnt: 150 },
  ],
  cur_ver: '3.4', show_resource_bubble: false, cur_head_icon_url: '',
};
const cur = {
  1: { cur_ver: '3.4', list: [] },
  2: { cur_ver: '3.4', list: [
    pool(2, '3.4', 'GACHA_STATE_IN_PROGRESS', curOf(2), { start_ts: 1796173200, end_ts: 1799783999, left_end_ts: 1799783999 - NOW, cur_item_list: [feat('1601', 'Avatar'), feat('1661', 'Avatar')] }),
    pool(2, '3.4~3.5', 'GACHA_STATE_NOT_START', [], { start_ts: 1798822800, end_ts: 1800561599, left_start_ts: 1798822800 - NOW, cur_item_list: [feat('1651', 'Avatar')] }),
    pool(2, '3.4', 'GACHA_STATE_NOT_START', [], { start_ts: 1798822800, end_ts: 1799783999, left_start_ts: 1798822800 - NOW, cur_item_list: [feat('1401', 'Avatar', false)] }),
  ] },
  3: { cur_ver: '3.4', list: [
    pool(3, '3.4', 'GACHA_STATE_IN_PROGRESS', curOf(3), { start_ts: 1796173200, end_ts: 1799783999, left_end_ts: 1799783999 - NOW, cur_item_list: [feat('14160', 'Weapon'), feat('14166', 'Weapon')] }),
    pool(3, '3.4~3.5', 'GACHA_STATE_NOT_START', [], { start_ts: 1798822800, end_ts: 1800561599, left_start_ts: 1798822800 - NOW, cur_item_list: [feat('14165', 'Weapon')] }),
  ] },
  5: { cur_ver: '3.4', list: [pool(5, '3.4', 'GACHA_STATE_IN_PROGRESS', curOf(5))] },
  102: { cur_ver: '3.4', list: [] },
  103: { cur_ver: '3.4', list: [] },
};
// hist_pool_stat: one entry per version that has S-Ranks, asked 8 versions at a time.
function hist(n, vers) {
  const list = vers.map((v) => { const recs = rows.filter((r) => r.n === n && r.src === 'h' && r.ver === v).map((r) => r.rec); return recs.length ? pool(n, v, 'GACHA_STATE_ENDED', recs) : null; }).filter(Boolean);
  return { list };
}
module.exports = { index, cur, hist, NOW: NOW * 1000, rows };
