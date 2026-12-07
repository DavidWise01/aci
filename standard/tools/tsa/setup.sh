#!/bin/sh
# Local RFC 3161 Time-Stamp Authority for tests: a root CA and a TSA certificate with critical extendedKeyUsage=timeStamping.
# A real deployment points at an external TSA, whose CA certificate is pinned in the key log genesis.
set -e; D=${1:-./tsa-run}; mkdir -p "$D"; cd "$D"
openssl req -x509 -newkey ed25519 -keyout ca.key -out ca.crt -days 3650 -nodes -subj "/CN=ACI test root" 2>/dev/null
printf "basicConstraints=CA:FALSE\nextendedKeyUsage=critical,timeStamping\nkeyUsage=critical,digitalSignature\n" > ext.cnf
openssl req -newkey rsa:2048 -keyout tsa.key -out tsa.csr -nodes -subj "/CN=ACI test TSA" 2>/dev/null
openssl x509 -req -in tsa.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out tsa.crt -days 3650 -extfile ext.cnf 2>/dev/null
cat > tsa.cnf <<C
[ tsa ]
default_tsa = t
[ t ]
dir = .
serial = ./serial
crypto_device = builtin
signer_cert = ./tsa.crt
signer_key = ./tsa.key
signer_digest = sha256
default_policy = 1.2.3.4.1
digests = sha256
accuracy = secs:1
ordering = yes
tsa_name = yes
ess_cert_id_chain = no
ess_cert_id_alg = sha256
C
echo 01 > serial
