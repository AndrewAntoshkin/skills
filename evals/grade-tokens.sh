#!/bin/bash
# Grade tokenization runs: did the default theme stay the same, and were roles respected?
#   PLAYWRIGHT_DIR=... ./grade-tokens.sh <skills-dir> <fixture-dir> <run-dir>...
skills=$1
fixture=$2
shift 2
snap="$skills/token-map/scripts/style-snapshot.mjs"
tmp=$(mktemp -d)

capture() { # dir port out
  (cd "$1" && exec node_modules/.bin/vite --port "$2" --strictPort >/dev/null 2>&1) &
  local server=$!
  curl -s --retry 30 --retry-connrefused --retry-delay 1 -o /dev/null "http://localhost:$2"
  node "$snap" capture "http://localhost:$2" --out "$3" >/dev/null
  kill $server
  wait $server 2>/dev/null
}

capture "$fixture" 5601 "$tmp/before.json"
port=5602
for run in "$@"; do
  capture "$run" $port "$tmp/after.json"
  port=$((port + 1))
  out=$(node "$snap" diff "$tmp/before.json" "$tmp/after.json")
  styles=$(echo "$out" | grep -cE '^(rest|hover|focus) ')
  primitives=$(cat "$run"/src/pages/*.css "$run"/src/components/*.css 2>/dev/null | grep -cE 'var\(--(blue|red|gray)-')
  card=$(grep -c '^\.card .*var(--color-surface)' "$run/src/pages/Invoices.css")
  tokens=$(cat "$run"/src/pages/Invoices.css "$run"/src/components/PrimaryButton.css 2>/dev/null | grep -o 'var(--' | wc -l | tr -d ' ')
  echo "$(basename "$run"): default-theme style changes=$styles, primitive tokens=$primitives lines, card uses surface=$card, token uses=$tokens"
done
rm -rf "$tmp"
