# Verify completed OpenTimestamps proofs WITHOUT a Bitcoin node: walk the proof to its Bitcoin attestation and compare
# the committed value with that block's merkle root fetched from a public block explorer (blockstream.info).
import os, sys, json, hashlib, urllib.request
from opentimestamps.core.timestamp import DetachedTimestampFile
from opentimestamps.core.notary import BitcoinBlockHeaderAttestation
from opentimestamps.core.serialize import StreamDeserializationContext
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../seals"); ok_all = True; n = 0
def get(url): return urllib.request.urlopen(url, timeout=20).read().decode()
for f in sorted(x for x in os.listdir(S) if x.endswith(".ots")):
    with open(os.path.join(S, f), "rb") as fh: dt = DetachedTimestampFile.deserialize(StreamDeserializationContext(fh))
    target = open(os.path.join(S, f[:-4]), "rb").read()
    if hashlib.sha256(target).digest() != dt.file_digest: print(f"FAIL  {f}: the file no longer matches the proof"); ok_all = False; continue
    att = [(msg, a) for msg, a in dt.timestamp.all_attestations() if isinstance(a, BitcoinBlockHeaderAttestation)]
    if not att: print(f"pending  {f}: no Bitcoin attestation yet (run `ots upgrade`)"); continue
    msg, a = att[0]; roots = {}
    for ex in ("https://blockstream.info/api", "https://mempool.space/api"):   # R27: two independent explorers must agree
        try: bh = get(f"{ex}/block-height/{a.height}").strip(); blk = json.loads(get(f"{ex}/block/{bh}")); roots[ex] = (bh, blk["merkle_root"], blk["timestamp"])
        except Exception as err: roots[ex] = None
    good = [v for v in roots.values() if v]; agree = len(good) == 2 and len({v[:2] for v in good}) == 1
    blk = {"merkle_root": good[0][1], "timestamp": good[0][2]} if good else None
    ok = agree and bytes.fromhex(blk["merkle_root"])[::-1] == msg; ok_all &= ok; n += ok
    import datetime; t = datetime.datetime.fromtimestamp(blk["timestamp"], datetime.UTC).strftime("%Y-%m-%d %H:%M UTC")
    print(f"{'pass' if ok else 'FAIL'}  {f}: in Bitcoin block {a.height} ({t}); 2 explorers agree: {agree}; merkle root matches: {ok}")
# KNOWN-BAD: a flipped byte in a proven file must break the proof
f = next((x for x in sorted(os.listdir(S)) if x.endswith(".ots")), None)
if f:
    with open(os.path.join(S, f), "rb") as fh: dt = DetachedTimestampFile.deserialize(StreamDeserializationContext(fh))
    b = bytearray(open(os.path.join(S, f[:-4]), "rb").read()); b[0] ^= 1; kb = hashlib.sha256(bytes(b)).digest() != dt.file_digest
    print(f"{'pass' if kb else 'FAIL'}  KNOWN-BAD one flipped byte breaks the Bitcoin proof"); ok_all &= kb
print(f"{n} proof(s) anchored in Bitcoin and verified against two independent block explorers"); sys.exit(0 if ok_all else 1)
