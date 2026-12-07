#!/bin/sh
# Timestamp the standard with an external RFC 3161 TSA. Default TSA: DigiCert (http://timestamp.digicert.com).
# Writes seals/<UTC date>-manifest.tsr and seals/<UTC date>-registry.tsr. Re-run after every release.
set -e; cd "$(dirname "$0")/.."; TSA=${TSA:-http://timestamp.digicert.com}; D=$(date -u +%Y%m%dT%H%M%SZ)
M=$(node tools/seal.js --write); R=$(cat registry/HEAD)
for pair in "manifest:$M" "registry:$R"; do n=${pair%%:*}; h=${pair#*:}
  openssl ts -query -digest "$h" -sha256 -cert -out "seals/$D-$n.tsq" 2>/dev/null
  curl -sf -H "Content-Type: application/timestamp-query" --data-binary "@seals/$D-$n.tsq" "$TSA" -o "seals/$D-$n.tsr"
  echo "$D $n $h"; done
