// Shapes of hadal_info_v2 (v2 and v1) and hadal_mem_detail_v2, following genshin.py's ZZZ models.
const T = (y, mo, d, h = 4) => ({ year: y, month: mo, day: d, hour: h, minute: 0, second: 0 });
const av = (id, rank = 0) => ({ id, level: 60, rarity: 'S', element_type: 203, rank, role_square_url: '' });
module.exports = {
  shiyuV2: {
    hadal_ver: 'v2', nick_name: 'Proxy', icon: '',
    hadal_info_v2: {
      zone_id: 62, hadal_begin_time: T(2026, 11, 28), hadal_end_time: T(2026, 12, 12), pass_fifth_floor: true,
      brief: { score: 52480, max_score: 65535, rating: 'S', rank_percent: '12.34', battle_time: 431 },
      fitfh_layer_detail: { layer_challenge_info_list: [
        { layer_id: 1, rating: 'S', score: 18240, max_score: 21845, battle_time: 151, buffer: { title: 'Ráfaga', text: '' }, avatar_list: [av(1091), av(1191), av(1401)], buddy: { id: 54008, level: 60, rarity: 'S' } },
        { layer_id: 2, rating: 'A', score: 16110, max_score: 21845, battle_time: 160, buffer: { title: 'Choque', text: '' }, avatar_list: [av(1601, 2), av(1221)], buddy: null },
        { layer_id: 3, rating: 'S', score: 18130, max_score: 21845, battle_time: 120, buffer: { title: 'Fuego', text: '' }, avatar_list: [av(1191), av(1601)] },
      ] },
      fourth_layer_detail: { buffer: { title: 'x', text: '' }, challenge_time: T(2026, 11, 29), rating: 'S', layer_challenge_info_list: [
        { layer_id: 1, battle_time: 82, avatar_list: [av(1091), av(1221)] },
        { layer_id: 2, battle_time: 95, avatar_list: [av(1601), av(1191)] },
      ] },
    },
  },
  shiyuV1: {
    hadal_ver: 'v1',
    hadal_info_v1: {
      schedule_id: 30, hadal_begin_time: T(2025, 6, 1), hadal_end_time: T(2025, 6, 15), has_data: true, max_layer: 7,
      rating_list: [{ rating: 'S', times: 6 }, { rating: 'A', times: 1 }],
      all_floor_detail: [
        { layer_index: 7, rating: 'A', layer_id: 7, zone_name: 'Piso 7', buffs: [], floor_challenge_time: T(2025, 6, 2),
          node_1: { avatars: [av(1091), av(1191)], buddy: null, element_type_list: [], monster_info: { list: [] }, battle_time: 140 },
          node_2: { avatars: [av(1601)], buddy: null, element_type_list: [], monster_info: { list: [] }, battle_time: 155 } },
      ],
    },
  },
  assault: {
    zone_id: 3, start_time: T(2026, 12, 1), end_time: T(2026, 12, 15), has_data: true, total_score: 30210, total_star: 7, rank_percent: '8.50', total_max_score: 60000,
    list: [
      { score: 12010, star: 3, total_star: 3, challenge_time: T(2026, 12, 2), boss: [{ name: 'Pompeyo', icon: '' }], buffer: [{ name: 'Fuego cruzado', desc: '', icon: '' }], avatar_list: [av(1091), av(1191), av(1401)], buddy: { id: 54008, level: 60, rarity: 'S' } },
      { score: 10200, star: 3, total_star: 3, challenge_time: T(2026, 12, 2), boss: [{ name: 'Nineveh', icon: '' }], buffer: [], avatar_list: [av(1601), av(1221)] },
      { score: 8000, star: 1, total_star: 3, challenge_time: T(2026, 12, 3), boss: [{ name: 'Dead End Butcher', icon: '' }], buffer: [], avatar_list: [av(1191), av(1601)] },
    ],
    nick_name: 'Proxy', avatar_icon: '',
  },
  checkinInfo: { info: { is_sign: false, total_sign_day: 4, sign_cnt_missed: 1, today: '2026-12-06' }, home: { month: 12, awards: Array.from({ length: 31 }, (_, i) => ({ name: i % 2 ? 'Polícromos' : 'Fichas de entrenamiento', cnt: i % 2 ? 20 : 3, icon: '' })) } },
};
