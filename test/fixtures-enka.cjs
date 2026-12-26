// Synthetic Enka /api/zzz/uid response (shape per upstream EnkaResponse interface).
const sub = (id, perRoll, rolls) => ({ PropertyId: id, PropertyValue: perRoll, PropertyLevel: rolls });
const P = { HP: 11103, HPp: 11102, ATK: 12103, ATKp: 12102, DEF: 13103, DEFp: 13102, CR: 20103, CD: 21103, PEN: 23203, AP: 31203 };
const disc = (id, slot, mainId, subs) => ({ Slot: slot, Equipment: { Id: id, Level: 15, MainPropertyList: [{ PropertyId: mainId, PropertyValue: 0 }], RandomPropertyList: subs } });
module.exports = {
  PlayerInfo: {
    SocialDetail: { ProfileDetail: { Nickname: 'Proxy', Level: 60 } },
    ShowcaseDetail: { AvatarList: [
      { Id: 1091, Level: 60, TalentLevel: 0, CoreSkillEnhancement: 6,
        Weapon: { Id: 14109, Level: 60, Uid: 1, BreakLevel: 5, UpgradeLevel: 1 },
        EquippedList: [
          disc(32741, 1, 11103, [sub(P.CR, 240, 3), sub(P.CD, 480, 2), sub(P.ATKp, 300, 2), sub(P.PEN, 9, 2)]),
          disc(32742, 2, 12103, [sub(P.CR, 240, 2), sub(P.CD, 480, 4), sub(P.HP, 112, 1), sub(P.DEFp, 480, 2)]),
          disc(32743, 3, 13103, [sub(P.CR, 240, 1), sub(P.CD, 480, 3), sub(P.ATKp, 300, 3), sub(P.AP, 9, 2)]),
          disc(32744, 4, 21103, [sub(P.CR, 240, 4), sub(P.ATKp, 300, 1), sub(P.ATK, 19, 2), sub(P.HPp, 300, 2)]),
          disc(31045, 5, 31703, [sub(P.CR, 240, 2), sub(P.CD, 480, 2), sub(P.ATKp, 300, 2), sub(P.DEF, 15, 3)]),
          disc(31046, 6, 12102, [sub(P.CR, 240, 3), sub(P.CD, 480, 3), sub(P.PEN, 9, 1), sub(P.HP, 112, 2)]),
        ] },
      { Id: 1191, Level: 60, TalentLevel: 2, Weapon: { Id: 14102, Level: 60, Uid: 2, UpgradeLevel: 1 },
        EquippedList: [
          disc(32541, 1, 11103, [sub(P.CR, 240, 2), sub(P.CD, 480, 2), sub(P.ATKp, 300, 2), sub(P.DEF, 15, 3)]),
          disc(32542, 2, 12103, [sub(P.CR, 240, 3), sub(P.CD, 480, 3), sub(P.AP, 9, 1), sub(P.HP, 112, 2)]),
        ] },
      { Id: 9999, Level: 60, EquippedList: [] },
    ] },
  },
};
