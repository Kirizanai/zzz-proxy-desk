#!/usr/bin/env bash
# PC 1.18 HoYoLAB safety: runs the phases of devshots-v14.cjs and checks store.json between them.
# Needs xvfb-run and the app's node_modules. Optional: ZZZ_SHOTDIR=/tmp/shots14 for screenshots.
set -u
cd "$(dirname "$0")/.."
E=app/node_modules/.bin/electron
fails=0
run() { # userData phase
  ZZZ_USERDATA="$1" ZZZ_T14="$2" ZZZ_DEVSCRIPT="$PWD/test/devshots-v14.cjs" \
    xvfb-run -a -s "-screen 0 1920x1200x24" "$E" app --no-sandbox 2>&1 | grep -E "^(PASS|FAIL|ERR|ALL PASSED|[0-9]+ FAILED)|\[renderer\]"
  [ "${PIPESTATUS[0]}" = 0 ] || fails=$((fails + 1))
}
expect() { # userData description js-condition-on-s
  if node -e "const fs=require('fs');const s=JSON.parse(fs.readFileSync(process.argv[1]+'/store.json','utf8'));const marker=fs.existsSync(process.argv[1]+'/logout-called');process.exit(($3)?0:1)" "$1"; then
    echo "PASS [runner] $2"; else echo "FAIL [runner] $2"; fails=$((fails + 1)); fi
}
seed() { mkdir -p "$1"; printf '%s' "$2" > "$1/store.json"; }
base=$(mktemp -d)
U="$base/fresh"; mkdir -p "$U"
run "$U" fresh
expect "$U" 'quitting with the setting on deleted the session' 'marker && s.hoyolab.connected === false && s.settings.signOutOnQuit === true'
expect "$U" 'the check-in choice survived the quit' 's.settings.checkin.auto === false'
run "$U" plant
run "$U" restart
expect "$U" 'the start saved the signed-out state' 's.hoyolab.connected === false'
L="$base/legacy"
seed "$L" '{"settings":{"lang":"es","battery":{"notify":true,"at":180},"codes":{"auto":false,"notify":true}},"hoyolab":{"connected":true,"uid":"1000000001","region":"prod_gf_us","nickname":"Proxy"},"builds":{},"history":{}}'
run "$L" legacy
K="$base/kept"
seed "$K" '{"settings":{"lang":"es","checkin":{"auto":false,"notify":false}},"builds":{},"history":{}}'
run "$K" kept
rm -rf "$base"
echo "run-v14: $([ $fails = 0 ] && echo 'ALL PASSED' || echo "$fails FAILED")"
exit $((fails > 0))
