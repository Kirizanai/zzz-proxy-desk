#!/usr/bin/env bash
# PC 1.19.0: transparency, Apoyo profile and the other fixes (test/devshots-trust.cjs).
set -u
cd "$(dirname "$0")/.."
U=$(mktemp -d)
node test/seed-store.cjs "$U" >/dev/null && node test/seed-hoyo.cjs "$U" >/dev/null && node test/seed-home.cjs "$U" >/dev/null || { echo "seed failed"; exit 1; }
T=$(mktemp -d) # no game data from the internet: this test needs Kafka to still be new to the data
ZZZ_UPDATE_TREE_DIR="$T" ZZZ_USERDATA="$U" ZZZ_DEVSCRIPT="$PWD/test/devshots-trust.cjs" \
  xvfb-run -a -s "-screen 0 1600x2400x24" app/node_modules/.bin/electron app --no-sandbox 2>&1 | grep -E "^(PASS|FAIL|ERR|ALL PASSED|[0-9]+ FAILED)|\[renderer\]"
code=${PIPESTATUS[0]}
rm -rf "$U"
exit "$code"
