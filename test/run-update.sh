#!/usr/bin/env bash
# Update check on the PC: card, skip, turning it off, "Buscar ahora" and its toast (test/devshots-v13.cjs).
set -u
cd "$(dirname "$0")/.."
U=$(mktemp -d); S=$(mktemp -d)
node test/seed-store.cjs "$U" >/dev/null || { echo "seed failed"; exit 1; }
ZZZ_USERDATA="$U" ZZZ_SHOTDIR="$S" ZZZ_DEVSCRIPT="$PWD/test/devshots-v13.cjs" \
  xvfb-run -a -s "-screen 0 1600x2400x24" app/node_modules/.bin/electron app --no-sandbox 2>&1 | grep -E "^(PASS|FAIL|ERR|ALL PASSED|[0-9]+ FAILED)|\[renderer\]"
code=${PIPESTATUS[0]}
rm -rf "$U" "$S"
exit "$code"
