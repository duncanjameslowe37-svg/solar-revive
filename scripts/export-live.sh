#!/usr/bin/env bash
# Copies the live solarrevive.co.uk files (here.now slug divine-island-ndvy)
# into site/. Read-only on here.now: it only lists and downloads files.
set -euo pipefail
SLUG="divine-island-ndvy"
API="https://here.now/api/v1/publish/$SLUG"
: "${HERENOW_API_KEY:?HERENOW_API_KEY secret is missing}"
AUTH=(-H "authorization: Bearer $HERENOW_API_KEY" -H "x-herenow-client: solar-revive-github/export")

details=$(curl -fsS "${AUTH[@]}" "$API")
version=$(echo "$details" | jq -r '.currentVersionId // empty')
[[ -n "$version" ]] || { echo "No currentVersionId in site details" >&2; echo "$details" | jq 'del(.. | .url? // empty)' | head -c 2000 >&2; exit 1; }
echo "Live version: $version"

listing=$(curl -fsS "${AUTH[@]}" "$API/files")
echo "Listing shape (keys): $(echo "$listing" | jq -c 'if type=="object" then keys else "array" end')"
paths=$(echo "$listing" | jq -r '(if type=="array" then . else (.files // .manifest // []) end)[] | .path')
count=$(echo "$paths" | grep -c . || true)
[[ "$count" -gt 0 ]] || { echo "No files listed" >&2; exit 1; }

rm -rf site && mkdir -p site
while IFS= read -r p; do
  [[ -n "$p" ]] || continue
  case "$p" in /*|*..*) echo "Refusing odd path: $p" >&2; exit 1;; esac
  mkdir -p "site/$(dirname "$p")"
  enc=$(jq -rn --arg p "$p" '$p | split("/") | map(@uri) | join("/")')
  curl -fsS "${AUTH[@]}" "$API/files/$enc" -o "site/$p"
done <<< "$paths"
echo "Downloaded $count files"

mkdir -p .herenow
jq -n --arg s "$SLUG" --arg v "$version" --arg p "$GITHUB_WORKSPACE/site" \
  '{publishes: {($s): {versionId: $v, path: $p}}}' > .herenow/state.json
