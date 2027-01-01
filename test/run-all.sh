#!/usr/bin/env bash
# Every automated test of ZZZ - Proxy Desk, one after another, with a one-line result each.
#   test/run-all.sh           unit tests + PC window tests (Electron, xvfb-run) + phone tests
#   test/run-all.sh --unit    unit tests only (what GitHub runs on every change)
# Phone tests need /tmp/apkweb/pages.json (mobile/test/make-pages.cjs on real screenshots) and
# /tmp/apkweb/transfer.json (a PC export); without them they are skipped and said so.
set -u
cd "$(dirname "$0")/.."
LOG=$(mktemp -d)
fails=0; passed=0
run() {
  local name=$1; shift
  if "$@" >"$LOG/$name.log" 2>&1; then echo "ok     $name"; passed=$((passed + 1));
  else echo "FALLA  $name  (detalle: $LOG/$name.log)"; fails=$((fails + 1)); fi
}
echo "== motor"
run engine-build bash -c 'cd engine && node build.mjs && cp dist/engine.cjs ../app/src/engine.cjs'
echo "== pruebas unitarias"
for t in notes challenges parse codes gacha rename safe-input lan-port update challenge-snapshot support provisional why prydwen; do run "$t" node "test/$t-unit.cjs"; done
run apk-hoyo-static node mobile/test/apk-hoyo-static.cjs
run icon-shrink xvfb-run -a app/node_modules/.bin/electron test/icon-shrink.cjs --no-sandbox
command -v javac >/dev/null && run transfer node test/transfer.cjs || echo "salta  transfer (necesita Java)"
if [ "${1:-}" != "--unit" ]; then
  echo "== ventana de la PC"
  for s in run-v12 run-v14 run-desync run-guides run-v119 run-trust run-security run-update run-mine run-review run-v123; do run "$s" "test/$s.sh"; done
  echo "== celular"
  if [ -f /tmp/apkweb/pages.json ] && [ -f /tmp/apkweb/transfer.json ]; then
    W=$(mktemp -d)
    run www-build node mobile/build.mjs "$W"
    for t in apk-art apk-hoyolab apk-signals apk-transfer apk-update apk-web apk-guides apk-trust apk-hoyo apk-gamedata apk-mine apk-review; do
      mkdir -p "$LOG/$t"
      run "$t" env WWW="$W" OUT="$LOG/$t" xvfb-run -a -s "-screen 0 1600x2400x24" app/node_modules/.bin/electron "mobile/test/$t.cjs" --no-sandbox
    done
  else echo "salta  celular (faltan /tmp/apkweb/pages.json y transfer.json)"; fi
fi
echo "== $passed bien, $fails con fallas"
exit $(( fails > 0 ))
