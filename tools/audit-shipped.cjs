// Fails when a package that ends up inside the app has a known vulnerability (moderate or worse).
// Build-only tools (electron-builder and friends) are not part of what users run, so they do not fail it.
// Usage: node tools/audit-shipped.cjs <dir> [--also=pkg1,pkg2]
//   Production dependencies are always checked; --also adds dev dependencies that ship anyway
//   (Electron is the app's runtime; rxjs/tslib are bundled into the engine).
const { execFileSync } = require('child_process');
const path = require('path');

const dir = path.resolve(process.argv[2] || '.');
const also = (process.argv.find((a) => a.startsWith('--also=')) || '--also=').slice(7).split(',').filter(Boolean);
const LEVEL = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };

function audit(extra) {
  try {
    return JSON.parse(execFileSync('npm', ['audit', '--json', ...extra], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], shell: process.platform === 'win32' }));
  } catch (e) {
    // npm audit exits with 1 when it finds something; the report is still on stdout
    try { return JSON.parse(e.stdout || ''); } catch { throw new Error(`npm audit failed in ${dir}`); }
  }
}

const shipped = audit(['--omit=dev']).vulnerabilities || {};
const all = also.length ? audit([]).vulnerabilities || {} : {};
const found = [];
for (const [name, v] of Object.entries(shipped)) if (LEVEL[v.severity] >= LEVEL.moderate) found.push([name, v]);
for (const name of also) if (all[name] && LEVEL[all[name].severity] >= LEVEL.moderate) found.push([name, all[name]]);

if (!found.length) {
  console.log(`audit ok: no known moderate+ vulnerabilities in what ships from ${path.basename(dir)}${also.length ? ` (also checked: ${also.join(', ')})` : ''}`);
  process.exit(0);
}
for (const [name, v] of found) {
  const titles = (v.via || []).map((x) => (typeof x === 'string' ? x : x.title)).join('; ');
  console.log(`::error::${name} (${v.severity}): ${titles}`);
}
process.exit(1);
