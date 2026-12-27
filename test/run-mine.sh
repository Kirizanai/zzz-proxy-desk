#!/usr/bin/env bash
# PC 1.22.0: "Es mi cuenta" on the UID showcase (test/devshots-mine.cjs).
set -u
cd "$(dirname "$0")/.."
U=$(mktemp -d)
node test/seed-store.cjs "$U" >/dev/null || { echo "seed failed"; exit 1; }
ZZZ_USERDATA="$U" ZZZ_DEVSCRIPT="$PWD/test/devshots-mine.cjs" \
  xvfb-run -a -s "-screen 0 1600x2400x24" app/node_modules/.bin/electron app --no-sandbox 2>&1 | grep -E "^(PASS|FAIL|ERR|ALL PASSED|[0-9]+ FAILED)|\[renderer\]"
code=${PIPESTATUS[0]}
rm -rf "$U"
exit "$code"
