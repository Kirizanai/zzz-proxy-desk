import * as esbuild from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)); // works on Windows paths too
const alias = {
  name: 'ng-shims',
  setup(b) {
    b.onResolve({ filter: /^@angular\/core$/ }, () => ({ path: path.join(here, 'shims/angular-core.ts') }));
    b.onResolve({ filter: /^@angular\/common\/http$/ }, () => ({ path: path.join(here, 'shims/http.ts') }));
    b.onResolve({ filter: /^@angular\/common$/ }, () => ({ path: path.join(here, 'shims/angular-common.ts') }));
    b.onResolve({ filter: /\/db\.service$/ }, () => ({ path: path.join(here, 'shims/db.service.ts') }));
  },
};
await esbuild.build({
  entryPoints: [path.join(here, 'src/api.ts')], bundle: true, platform: 'node', format: 'cjs',
  target: 'node20', outfile: path.join(here, 'dist/engine.cjs'), plugins: [alias], tsconfig: path.join(here, 'tsconfig.json'),
  logLevel: 'warning',
});
console.log('engine built');
