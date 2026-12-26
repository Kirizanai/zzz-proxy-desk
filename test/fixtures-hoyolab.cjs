// Shapes mirror what batch_avatar_detail_v2 returned for Nano's account (values partly invented).
const P = (property_id, property_name, base, level, system_id) => ({ property_name, property_id, base, level, valid: true, system_id, add: Math.max(0, level - 1) });
const E = (id, slot, suit_id, suitName, main, subs) => ({ id, level: 15, name: suitName, rarity: 'S', properties: subs, main_properties: [main], equip_suit: { suit_id, name: suitName, own: 4 }, equipment_type: slot });
module.exports = {
  retcode: 0, data: { list: [{
    avatar: { id: 1601, level: 60, name_mi18n: 'Dama del Albor', rank: 2, promotes: 6, avatar_profession: 7, element_type: 201,
      properties: [[1, 'PV', '9081'], [3, 'Defensa', '2632'], [4, 'Impacto', '93'], [5, 'Probabilidad de Crítico', '127.2%'], [6, 'Daño Crítico', '141.2%'], [7, 'Tasa de Anomalía', '78'], [8, 'Maestría de Anomalía', '86'], [9, 'Tasa de Perforación', '0.0%'], [232, 'Perforación', '0'], [316, 'Bono de daño ígneo', '30.0%']].map(([property_id, property_name, final]) => ({ property_id, property_name, final })),
      skills: [[0, 12], [2, 12], [6, 12], [1, 12], [3, 12], [5, 7]].map(([skill_type, level]) => ({ skill_type, level, items: [] })) },
    equip: [
      E(34341, 1, 34300, 'Monumento de la estrella', P(11103, 'PV', '2200', 1, 111), [P(13102, 'Defensa', '9.6%', 2, 131), P(20103, 'Probabilidad de Crítico', '7.2%', 3, 201), P(21103, 'Daño Crítico', '9.6%', 2, 211), P(12103, 'Ataque', '19', 1, 121)]),
      E(34342, 2, 34300, 'Monumento de la estrella', P(12103, 'Ataque', '316', 1, 121), [P(13102, 'Defensa', '14.4%', 3, 131), P(20103, 'Probabilidad de Crítico', '4.8%', 2, 201), P(21103, 'Daño Crítico', '4.8%', 1, 211), P(11103, 'PV', '224', 2, 111)]),
      E(34343, 3, 34300, 'Monumento de la estrella', P(13103, 'Defensa', '184', 1, 131), [P(20103, 'Probabilidad de Crítico', '9.6%', 4, 201), P(21103, 'Daño Crítico', '9.6%', 2, 211), P(12102, 'Ataque', '3%', 1, 121), P(31203, 'Maestría de Anomalía', '18', 2, 312)]),
      E(34344, 4, 34300, 'Monumento de la estrella', P(21103, 'Daño Crítico', '48%', 1, 211), [P(13102, 'Defensa', '9.6%', 2, 131), P(20103, 'Probabilidad de Crítico', '7.2%', 3, 201), P(11102, 'PV', '3%', 1, 111), P(23203, 'Perforación', '18', 2, 232)]),
      E(31045, 5, 31000, 'Tecno pícido', P(31603, 'Bono de daño ígneo', '30%', 1, 316), [P(13102, 'Defensa', '4.8%', 1, 131), P(20103, 'Probabilidad de Crítico', '4.8%', 2, 201), P(21103, 'Daño Crítico', '14.4%', 3, 211), P(13103, 'Defensa', '30', 2, 131)]),
      E(31046, 6, 31000, 'Tecno pícido', P(13102, 'Defensa', '48%', 1, 131), [P(20103, 'Probabilidad de Crítico', '7.2%', 3, 201), P(21103, 'Daño Crítico', '9.6%', 2, 211), P(12103, 'Ataque', '38', 2, 121), P(11103, 'PV', '112', 1, 111)]),
    ],
    weapon: { id: 14160, level: 60, name: 'Miraje draconiano', star: 1, rarity: 'S', profession: 7 },
    plan: { id: '24066', name: 'Sunbringer', item: {
      avatar: [{ property_name: 'Defensa', property_id: 3, low: '0', mid: '0', high: '2500' }, { property_name: 'Probabilidad de Crítico', property_id: 5, low: '0', mid: '0', high: '128' }],
      weapon: { main: { id: 14160, name: 'Miraje draconiano', rarity: 'S' }, backup: { id: 14161, name: 'Sed escarlata', rarity: 'S' } },
      equip: { equip: [{ suit_id: 34300, name: 'Monumento de la estrella', cnt: 4 }, { suit_id: 31000, name: 'Tecno pícido', cnt: 2 }], equip_suit_kind: 1,
        main_properties_4: [{ property_name: 'Probabilidad de Crítico', property_id: 20103, system_id: 201 }],
        main_properties_5: [{ property_name: 'Bono de daño ígneo', property_id: 316, system_id: 316 }, { property_name: 'Defensa', property_id: 13103, system_id: 131 }],
        main_properties_6: [{ property_name: 'Defensa', property_id: 13103, system_id: 131 }],
        sub_properties: [{ property_name: 'Probabilidad de Crítico', property_id: 20103, system_id: 201 }, { property_name: 'Porcentaje de Defensa', property_id: 13102, system_id: 131 }, { property_name: 'Daño Crítico', property_id: 21103, system_id: 211 }] },
      skill: [[5, 7], [0, 12], [3, 12], [1, 12], [6, 11], [2, 11]].map(([skill_type, level]) => ({ skill_type, level, items: [] })),
      team: { main: { avatar_list: [{ id: 1601, name_mi18n: 'Dama del Albor' }, { id: 1621, name_mi18n: 'Roxy' }, { id: 1661, name_mi18n: 'Robin' }],
        buddy_list: [{ id: 54024, name: 'Sonambulabú' }, { id: 54001, name: 'Bangbú' }],
        team_avatar_ext_info: [{ backup_avatar_list: [], pos_type: 7 }, { backup_avatar_list: [{ id: 1571, name_mi18n: 'Norma' }], pos_type: 12 }, { backup_avatar_list: [], pos_type: 17 }] },
        backup: { avatar_list: [], buddy_list: [], team_avatar_ext_info: [] } } } },
  }] },
};
