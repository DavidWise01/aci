#!/bin/sh
# Seal the standard with several independent RFC 3161 TSAs, plus OpenTimestamps if the `ots` client is installed.
# Each seal gets its own dated manifest, so older seals keep verifying. Re-run after every release.
set -e; cd "$(dirname "$0")/.."; D=$(date -u +%Y%m%dT%H%M%SZ)
TSAS=${TSAS:-"http://timestamp.digicert.com http://timestamp.sectigo.com http://timestamp.globalsign.com/tsa/r6advanced1 http://ts.ssl.com http://timestamp.entrust.net/TSS/RFC3161sha2TS"}
M=$(node tools/seal.js --write "$D"); R=$(cat registry/HEAD)
openssl ts -query -digest "$M" -sha256 -cert -out "seals/$D-manifest.tsq" 2>/dev/null
openssl ts -query -digest "$R" -sha256 -cert -out "seals/$D-registry.tsq" 2>/dev/null
for u in $TSAS; do n=$(echo "$u" | sed 's#https*://##;s#/.*##')
  curl -sf -H "Content-Type: application/timestamp-query" --data-binary "@seals/$D-manifest.tsq" "$u" -o "seals/$D-manifest-$n.tsr" || echo "skip $n"
  curl -sf -H "Content-Type: application/timestamp-query" --data-binary "@seals/$D-registry.tsq" "$u" -o "seals/$D-registry-$n.tsr" || true; done
command -v ots >/dev/null && ots stamp "seals/$D-manifest.json" || echo "ots client not installed: OpenTimestamps skipped"
python3 tools/holo.py encode "seals/$D-manifest.json"   # shards are part of every seal (graveyard 007)
echo "$D manifest $M"; echo "$D registry $R"
