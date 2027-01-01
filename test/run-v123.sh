#!/usr/bin/env bash
# PC 1.23.0: Inicio vivo, calendar, look, Tu año (test/devshots-v123.cjs)
set -u
cd "$(dirname "$0")/.."
U=$(mktemp -d); S=${ZZZ_SHOTDIR:-$(mktemp -d)}; mkdir -p "$S"
node test/seed-store.cjs "$U" >/dev/null && node test/seed-hoyo.cjs "$U" >/dev/null && node test/seed-home.cjs "$U" >/dev/null || { echo "seed failed"; exit 1; }
ZZZ_USERDATA="$U" ZZZ_FACES="${ZZZ_FACES:-/nonexistent}" ZZZ_SHOTDIR="$S" ZZZ_DEVSCRIPT="$PWD/test/devshots-v123.cjs" \
  xvfb-run -a -s "-screen 0 1920x3000x24" app/node_modules/.bin/electron app --no-sandbox 2>&1 | grep -E "^(PASS|FAIL|ERR|ALL PASSED|[0-9]+ FAILED)|\[renderer\]"
code=${PIPESTATUS[0]}
rm -rf "$U"
exit "$code"
