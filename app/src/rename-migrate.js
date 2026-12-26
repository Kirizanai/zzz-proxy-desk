'use strict';
/**
 * The app was called "ZZZ Score" before "ZZZ - Proxy Desk". Its data folder (builds, settings, the HoYoLAB
 * session) is named after the app, so on the first start with the new name the old folder is renamed to the
 * new one, as a whole. Nothing inside it is read here.
 * If the old version is still open, Windows does not allow the rename: this start keeps using the old folder
 * (so the app finds the copy already open) and the move is tried again on the next start.
 */
const fs = require('fs');
const path = require('path');

const OLD_NAMES = ['ZZZ Score'];

/** Returns the data folder to use. appData = %APPDATA%, newName = current product name. */
function migrateUserData(appData, newName, oldNames = OLD_NAMES, fsx = fs) {
  const target = path.join(appData, newName);
  const used = (d) => fsx.existsSync(path.join(d, 'store.json'));
  if (used(target)) return target;
  for (const old of oldNames) {
    const src = path.join(appData, old);
    if (src === target || !used(src)) continue;
    try {
      if (fsx.existsSync(target)) {
        // Something else already made the new folder; only an empty one can be replaced.
        if (fsx.readdirSync(target).length) return src;
        fsx.rmdirSync(target);
      }
      fsx.renameSync(src, target);
      return target;
    } catch {
      return src;
    }
  }
  return target;
}

module.exports = { migrateUserData, OLD_NAMES };
