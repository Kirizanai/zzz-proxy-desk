#!/usr/bin/env bash
# Layout review of the 1.22.0 screens in Spanish and English, wide and narrow (test/devshots-review.cjs).
set -u
cd "$(dirname "$0")/.."
U=$(mktemp -d)
node test/seed-store.cjs "$U" >/dev/null && node test/seed-hoyo.cjs "$U" >/dev/null || { echo "seed failed"; exit 1; }
ZZZ_USERDATA="$U" REVIEW_SIZES="${REVIEW_SIZES:-}" REVIEW_LANGS="${REVIEW_LANGS:-}" ZZZ_DEVSCRIPT="$PWD/test/devshots-review.cjs" \
  xvfb-run -a -s "-screen 0 1600x2400x24" app/node_modules/.bin/electron app --no-sandbox 2>&1 | grep -E "^(PASS|FAIL|ERR|INFO|ALL PASSED|[0-9]+ FAILED)|\[renderer\]"
code=${PIPESTATUS[0]}
rm -rf "$U"
exit "$code"
