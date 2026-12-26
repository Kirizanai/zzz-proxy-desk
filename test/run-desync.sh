#!/usr/bin/env bash
# PC 1.18.2: runs test/devhoyo-desync.cjs on a fresh profile that is signed in to (mocked) HoYoLAB.
set -u
cd "$(dirname "$0")/.."
U=$(mktemp -d)
now=$(date +%s%3N)
printf '%s' "{\"settings\":{\"lang\":\"es\",\"checkin\":{\"auto\":false,\"notify\":false}},\"hoyolab\":{\"connected\":true,\"uid\":\"1000000001\",\"region\":\"prod_gf_us\",\"nickname\":\"Proxy\",\"level\":60},\"signals\":{\"fetchedAt\":$now},\"builds\":{},\"history\":{}}" > "$U/store.json"
ZZZ_USERDATA="$U" ZZZ_DEVSCRIPT="$PWD/test/devhoyo-desync.cjs" \
  xvfb-run -a -s "-screen 0 1600x1000x24" app/node_modules/.bin/electron app --no-sandbox 2>&1 | grep -E "^(PASS|FAIL|ERR|ALL PASSED|[0-9]+ FAILED)|\[renderer\]"
code=${PIPESTATUS[0]}
rm -rf "$U"
exit "$code"
