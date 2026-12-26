const P = require('../app/src/ocr-parse.js');
const loc = require('../app/data/assets/data/locale.json');
const cases = ['CRIT Rate +2 7.2%', 'CRIT DMG 9.6%', 'ATK 6%', 'ATK +1 38', 'HP 2,200', 'Daño Crítico +3 19,2 %', 'Probabilidad de Crítico 4,8%',
  'Porcentaje de Ataque 9%', 'Ataque 316', 'Defensa +1 30', 'Maestría de Anomalía 18', 'Perforación +2 27', 'Bono de daño glacial 30%',
  'Ice DMG Bonus 30%', 'PEN Ratio 24%', 'Tasa de Anomalía 30%', 'Impact 18%', 'Energy Regen 60%', 'CRlT Rote 4.8%', 'PV 2200', 'Anomaly Proficiency 92', 'Lv. 15/15'];
for (const c of cases) { const p = P.parseStatLine(c); console.log(c.padEnd(32), JSON.stringify(p && { f: p.family, v: p.value, pct: p.percent, up: p.upgrades }), p && P.resolveSub(p) ? JSON.stringify(P.resolveSub(p)) : ''); }
const ms = P.buildSetMatcher(loc);
for (const t of ['Woodpecker Electro', 'Tecno pícido', 'Balada de la rama y la espada', 'Branch & Blade Song', 'Woodpeckr Electr0', 'Metal colmilludo']) console.log(t, '->', JSON.stringify(ms(t)));
