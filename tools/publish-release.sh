#!/usr/bin/env bash
# Publishes the given files as a GitHub release, once per version: if the release already exists it is
# left alone, so builds that do not change the version publish nothing.
# Used by the EXE and APK workflows. Needs GH_TOKEN, GH_REPO and GITHUB_SHA.
# Usage: tools/publish-release.sh <tag> <title> <latest: true|false> <file>...
set -euo pipefail
tag=$1; title=$2; latest=$3; shift 3
[ "$#" -gt 0 ] || { echo "No files to publish." >&2; exit 1; }
for f in "$@"; do [ -s "$f" ] || { echo "Missing or empty: $f" >&2; exit 1; }; done

state=$(gh release view "$tag" --json isDraft --jq .isDraft 2>/dev/null || echo none)
if [ "$state" = false ]; then
  echo "Release $tag already exists; nothing to publish."
  exit 0
fi
if [ "$state" = true ]; then
  echo "Removing the unfinished draft of $tag left by an earlier run."
  gh release delete "$tag" --yes
fi

notes=$(mktemp)
{
  git log -1 --format=%s "$GITHUB_SHA"
  echo
  echo '### SHA-256'
  echo '```'
  for f in "$@"; do (cd "$(dirname "$f")" && sha256sum "$(basename "$f")"); done
  echo '```'
} > "$notes"

# gh uploads the files to a draft and publishes it only when every upload worked.
gh release create "$tag" "$@" --title "$title" --notes-file "$notes" --target "$GITHUB_SHA" --latest="$latest"
echo "Published $tag"
