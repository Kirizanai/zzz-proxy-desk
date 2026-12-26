#!/usr/bin/env node
// Writes app/data/assets/data/provisional.json (agents/W-Engines the bundled game data does not have yet) from the
// public name/stat files, so a fresh install already knows them. The PC refreshes it on each data update.
// usage: node tools/make-provisional.cjs [avatars.json weapons.json]   (without paths it downloads them with curl)
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { buildProvisional } = require('../app/src/provisional');

const BASE = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/zzz/';
const get = (arg, name) => JSON.parse(arg ? fs.readFileSync(arg, 'utf8') : execFileSync('curl', ['-sfL', BASE + name], { maxBuffer: 64 << 20 }).toString('utf8'));
const data = path.join(__dirname, '../app/data/assets/data');
const p = buildProvisional({
  avatars: get(process.argv[2], 'avatars.json'),
  weapons: get(process.argv[3], 'weapons.json'),
  locale: JSON.parse(fs.readFileSync(path.join(data, 'locale.json'), 'utf8')),
  agents: JSON.parse(fs.readFileSync(path.join(data, 'agents.json'), 'utf8')),
  wengines: JSON.parse(fs.readFileSync(path.join(data, 'wengines.json'), 'utf8')),
});
fs.writeFileSync(path.join(data, 'provisional.json'), JSON.stringify({ agents: p.agents, wengines: p.wengines, icons: p.icons }));
console.log(`agents: ${Object.values(p.agents).map((a) => a.name).join(', ') || '-'} · W-Engines: ${Object.values(p.wengines).map((w) => w.Name).join(', ') || '-'} · icons: ${p.icons.length}`);
