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

# Spanish "what's new" lines for this version, if written (release-notes/<tag>.md, a "- " list). Both apps show
# them in their new version notice (app/src/update-check.js reads the "### Novedades" list).
whatsnew="release-notes/$tag.md"
[ -s "$whatsnew" ] || echo "::warning::No $whatsnew: the release will have no Novedades list."
# The same in English (release-notes/<tag>.en.md): the apps show it when they are in English.
whatsnew_en="release-notes/$tag.en.md"

notes=$(mktemp)
{
  if [ -s "$whatsnew" ]; then
    echo '### Novedades'
    grep -m 6 -E '^[-*] ' "$whatsnew" || true
    echo
  fi
  if [ -s "$whatsnew_en" ]; then
    echo "### What's new"
    grep -m 6 -E '^[-*] ' "$whatsnew_en" || true
    echo
  fi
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

# With PRUNE_OLDER=true, Releases keeps only the newest version of each app: once the new release is
# published, releases of the same app (same tag prefix, e.g. pc-v) with a LOWER version are deleted.
# Their git tags stay, so every version can still be rebuilt. A rerun of an older commit never deletes
# a newer release. A failure here only warns: the new release is already out.
prune_older() {
  local prefix ver list id old v
  prefix="${tag%%-v*}-v"; ver="${tag#"$prefix"}"
  list=$(gh api --paginate "repos/$GH_REPO/releases?per_page=100" --jq '.[] | "\(.id) \(.tag_name)"') || return 1
  while read -r id old; do
    case "$old" in "$prefix"*) ;; *) continue ;; esac
    v="${old#"$prefix"}"
    [ "$v" != "$ver" ] || continue
    [[ "$v" =~ ^[0-9]+(\.[0-9]+)*$ ]] || { echo "Skipping $old (not a plain version)."; continue; }
    [ "$(printf '%s\n%s\n' "$v" "$ver" | sort -V | head -n1)" = "$v" ] || continue
    if gh api -X DELETE "repos/$GH_REPO/releases/$id" >/dev/null; then
      echo "Removed older release $old"
    else
      echo "::warning::Could not remove the older release $old"
    fi
  done <<< "$list"
}
if [ "${PRUNE_OLDER:-false}" = true ]; then
  prune_older || echo "::warning::Could not list the releases to remove older versions."
fi
