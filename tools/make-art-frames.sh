#!/usr/bin/env bash
# Regenerates app/renderer/app-artframes.js (see tools/make-art-frames.cjs). Needs xvfb-run on Linux.
set -eu
cd "$(dirname "$0")/.."
U=$(mktemp -d)
node test/seed-store.cjs "$U" >/dev/null
ZZZ_USERDATA="$U" ZZZ_DEVSCRIPT="$PWD/tools/make-art-frames.cjs" xvfb-run -a -s "-screen 0 1600x1200x24" app/node_modules/.bin/electron app --no-sandbox 2>&1 | grep -E "^pictures|Error" || true
rm -rf "$U"
