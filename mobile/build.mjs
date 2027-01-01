// Builds the Android app's web part (assets/www) from the PC app: same interface, local engine,
// phone OCR glue. Run: node mobile/build.mjs [outDir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url)); // works on Windows paths too
const root = path.resolve(here, '..');
const app = path.join(root, 'app');
const eng = path.join(root, 'engine');
const esbuild = createRequire(path.join(eng, 'package.json'))('esbuild'); // the engine's own build tool
const out = path.resolve(process.argv[2] || path.join(here, 'repo/app/src/main/assets/www'));
const version = JSON.parse(fs.readFileSync(path.join(here, 'version.json'), 'utf8')).version;

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'renderer'), { recursive: true });

// 1) interface (shared with the PC)
const copy = (src, dst) => { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); };
// app.js and its parts (app-*.js, loaded in order by index.html), the language table and the styles
const shared = fs.readdirSync(path.join(app, 'renderer')).filter((f) => /^app(-[a-z]+)?\.js$/.test(f) || f === 'i18n.js' || f === 'styles.css');
for (const f of shared) copy(path.join(app, 'renderer', f), path.join(out, 'renderer', f));
for (const f of fs.readdirSync(path.join(app, 'renderer/fonts'))) copy(path.join(app, 'renderer/fonts', f), path.join(out, 'renderer/fonts', f));
for (const f of fs.readdirSync(path.join(app, 'renderer/vendor'))) copy(path.join(app, 'renderer/vendor', f), path.join(out, 'renderer/vendor', f));
let html = fs.readFileSync(path.join(app, 'renderer/index.html'), 'utf8');
const inject = (a, b) => { if (!html.includes(a)) throw new Error(`index.html: missing ${a}`); html = html.replace(a, b); };
inject('<meta charset="utf-8">', '<meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n  <meta name="theme-color" content="#0d0d10">');
inject('<script src="i18n.js"></script>', '<script src="apk-bridge.js"></script>\n  <script src="i18n.js"></script>');
inject('data-nav="newagents" data-i18n="nav.newagents"', 'data-nav="newagents" data-i18n="nav.materialsApk"');
fs.writeFileSync(path.join(out, 'renderer/index.html'), html);

// 2) local bridge = engine + disc parser + phone OCR glue
const alias = {
  name: 'ng-shims',
  setup(b) {
    b.onResolve({ filter: /^@angular\/core$/ }, () => ({ path: path.join(eng, 'shims/angular-core.ts') }));
    b.onResolve({ filter: /^@angular\/common\/http$/ }, () => ({ path: path.join(eng, 'shims/http.ts') }));
    b.onResolve({ filter: /^@angular\/common$/ }, () => ({ path: path.join(eng, 'shims/angular-common.ts') }));
    b.onResolve({ filter: /\/db\.service$/ }, () => ({ path: path.join(eng, 'shims/db.service.ts') }));
  },
};
await esbuild.build({
  entryPoints: [path.join(here, 'src/apk-bridge.js')], bundle: true, platform: 'browser', format: 'iife',
  target: ['chrome80'], outfile: path.join(out, 'renderer/apk-bridge.js'), plugins: [alias],
  tsconfig: path.join(eng, 'tsconfig.json'), nodePaths: [path.join(eng, 'node_modules')], minify: true, legalComments: 'none', logLevel: 'warning',
});

// 3) game data (small portraits only; the full-size art is the bulk of the PC download)
const dataSrc = path.join(app, 'data/assets/data');
const dataDst = path.join(out, 'data/assets/data');
for (const f of fs.readdirSync(dataSrc)) if (f.endsWith('.json')) copy(path.join(dataSrc, f), path.join(dataDst, f));
const copyDir = (rel) => {
  const s = path.join(dataSrc, rel);
  for (const f of fs.readdirSync(s)) if (fs.statSync(path.join(s, f)).isFile()) copy(path.join(s, f), path.join(dataDst, rel, f));
};
for (const d of ['equipment', 'images/discs', 'images/elements', 'images/roles', 'images/wengines', 'images/agents/thumbs']) copyDir(d);
const equipmentIds = fs.readdirSync(path.join(dataSrc, 'equipment')).map((f) => f.match(/^(\d+)\.json$/)?.[1]).filter(Boolean);
fs.writeFileSync(path.join(out, 'data/build-info.json'), JSON.stringify({ version, dataDate: new Date().toISOString().slice(0, 10), equipmentIds }));

// size report
let bytes = 0, files = 0;
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); const st = fs.statSync(p); if (st.isDirectory()) walk(p); else { bytes += st.size; files++; } } };
walk(out);
console.log(`www built: ${files} files, ${(bytes / 1048576).toFixed(1)} MB -> ${out}`);
