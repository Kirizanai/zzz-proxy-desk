const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const st = JSON.parse(fs.readFileSync(path.join(dir, 'store.json'), 'utf8'));
const day = 86400000, now = Date.now();
st.history = { 1091: [[-20, 78.4, 'B'], [-14, 84.1, 'A'], [-9, 88.9, 'A+'], [-3, 95.2, 'S+'], [0, 101.4, 'X']].map(([d, score, grade]) => ({ t: new Date(now + d * day).toISOString(), score, grade, src: 'hoyolab' })) };
// little colored squares as stand-in bangboo icons (offline test)
const sq = (c) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" rx="12" fill="${c}"/><circle cx="20" cy="24" r="5" fill="#fff"/><circle cx="36" cy="24" r="5" fill="#fff"/></svg>`);
st.icons = { buddy: { 54024: sq('#7a6cff'), 54001: sq('#e65a5a') }, avatar: {} };
st.capture = { ...st.capture, hotkey: 'Ctrl+Alt+Z', hotkeyEnabled: true };
fs.writeFileSync(path.join(dir, 'store.json'), JSON.stringify(st));
console.log('extra seeded');
