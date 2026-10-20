#!/usr/bin/env bash
# Refresh vendor/geo/dbip-country-lite.mmdb.gz from DB-IP's free monthly file (CC BY 4.0; vendor/geo/README.md).
set -euo pipefail
month=${1:-$(date -u +%Y-%m)}
url="https://download.db-ip.com/free/dbip-country-lite-${month}.mmdb.gz"
out="$(dirname "$0")/../vendor/geo/dbip-country-lite.mmdb.gz"
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
curl -fsS -o "$tmp" "$url"
gzip -t "$tmp"
mv "$tmp" "$out"
trap - EXIT
echo "updated $out from $url"
