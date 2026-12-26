#!/usr/bin/env bash
# Main window hardening (test/security-pc.cjs): stays on the app page, opens nothing, gets no web permissions.
set -u
cd "$(dirname "$0")/.."
U=$(mktemp -d)
node test/seed-store.cjs "$U" >/dev/null || { echo "seed failed"; exit 1; }
out=$(ZZZ_USERDATA="$U" ZZZ_DEVSCRIPT="$PWD/test/security-pc.cjs" xvfb-run -a -s "-screen 0 1600x1200x24" app/node_modules/.bin/electron app --no-sandbox 2>/dev/null)
code=$?
echo "$out" | grep -vE "Enka|dbus"
rm -rf "$U"
exit "$code"
