// Run with Electron: a full-size agent portrait (several MB, as the public icon files are) is kept, shrunk to the
// app's own picture sizes (900 wide, thumbnail 400), instead of being skipped (Kafka had no picture in 1.20.0).
const { app, nativeImage } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path');
const updater = require('../app/src/data-updater.js');
let fails = 0;
const check = (name, ok, d = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${d ? `  ${d}` : ''}`); };
app.whenReady().then(async () => {
  try {
    const W = 1400, H = 2400, px = Buffer.alloc(W * H * 4);
    require('crypto').randomFillSync(px); // noise: a big PNG
    const big = nativeImage.createFromBitmap(px, { width: W, height: H }).toPNG();
    check('the test portrait is over the old 2 MB limit', big.length > 2 * 1024 * 1024, `${(big.length / 1048576).toFixed(1)} MB`);
    const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'shrink-')), bundled = fs.mkdtempSync(path.join(os.tmpdir(), 'shrinkb-'));
    fs.mkdirSync(path.join(cache, 'assets/data'), { recursive: true });
    fs.writeFileSync(path.join(cache, 'assets/data/provisional.json'), JSON.stringify({ agents: {}, wengines: {}, icons: [
      { url: 'https://enka.network/ui/zzz/IconRole1651.png', rel: 'assets/data/images/agents/Kafka.webp' },
      { url: 'https://enka.network/ui/zzz/IconRole1651.png', rel: 'assets/data/images/agents/thumbs/Kafka.webp' },
    ] }));
    const fakeFetch = async () => ({ ok: true, status: 200, arrayBuffer: async () => big.buffer.slice(big.byteOffset, big.byteOffset + big.length) });
    const got = await updater.ensureProvisionalIcons(fakeFetch, cache, bundled);
    check('both pictures kept', got === 2, String(got));
    const size = (rel) => { const p = path.join(cache, rel); return fs.existsSync(p) ? nativeImage.createFromPath(p).getSize() : null; };
    const full = size('assets/data/images/agents/Kafka.webp'), thumb = size('assets/data/images/agents/thumbs/Kafka.webp');
    check('portrait shrunk to at most 900 wide (smaller only if it would not fit)', full?.width <= 900 && full.width >= 400, JSON.stringify(full));
    check('thumbnail shrunk to 400 wide', thumb?.width === 400, JSON.stringify(thumb));
    check('kept files are small enough', fs.statSync(path.join(cache, 'assets/data/images/agents/thumbs/Kafka.webp')).size < 4 * 1024 * 1024);
  } catch (e) { fails++; console.log('FAIL crashed', e.stack); }
  console.log(fails ? `${fails} failed` : 'all passed');
  app.exit(fails ? 1 : 0);
});
