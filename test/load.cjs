const fs = require('fs'), path = require('path');
const { createEngine } = require('../engine/dist/engine.cjs');
const DATA = path.join(__dirname, '../app/data');
module.exports = () => createEngine(async (p) => {
  const f = path.join(DATA, p);
  if (!fs.existsSync(f)) throw Object.assign(new Error('404 ' + p), { status: 404 });
  return JSON.parse(fs.readFileSync(f, 'utf8'));
});
