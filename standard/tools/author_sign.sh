#!/bin/sh
# Authorship (R18): YOU sign the sealed manifest with your own SSH key, the same key GitHub shows at
# https://github.com/<you>.keys. Nobody else can make this signature, so it ties the sealed files to you.
#   sh tools/author_sign.sh ~/.ssh/id_ed25519        -> writes seals/<newest>-manifest.json.sig
# Verify on any machine:
#   curl -s https://github.com/DavidWise01.keys | sed 's/^/DavidWise01 /' > /tmp/allowed_signers
#   ssh-keygen -Y verify -f /tmp/allowed_signers -I DavidWise01 -n aci-seal -s seals/<date>-manifest.json.sig < seals/<date>-manifest.json
set -e; cd "$(dirname "$0")/.."; KEY=${1:-$HOME/.ssh/id_ed25519}
M=$(ls seals/*-manifest.json | sort | tail -1); ssh-keygen -Y sign -f "$KEY" -n aci-seal "$M" && echo "signed: $M.sig"
