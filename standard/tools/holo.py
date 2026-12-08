"""Holographic copy of a sealed version of the standard: a 9-way erasure code in which ANY 3 shards rebuild every file,
byte for byte, and the rebuilt files reproduce the sealed manifest digest. Every shard carries the fingerprint of the whole.
Uses zfec (an MDS Reed-Solomon erasure code).   python3 tools/holo.py encode seals/<date>-manifest.json
                                                  python3 tools/holo.py decode holo/<date> <outdir> [shard files...]"""
import sys, os, json, hashlib, base64, zfec
K, N = 3, 9
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
def jcs_manifest_digest(man):
    # same canonical digest as tools/seal.js (RFC 8785 on {format, files:[{path, sha256}]}): keys are ASCII, so sort_keys matches
    return hashlib.sha256(json.dumps(man, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()).hexdigest()
def archive(man):
    files = [{"path": f["path"], "b64": base64.b64encode(open(os.path.join(ROOT, f["path"]), "rb").read()).decode()} for f in man["files"]]
    return json.dumps({"manifest": man, "files": files}, sort_keys=True, separators=(",", ":")).encode()
def encode(manpath):
    man = json.load(open(manpath)); date = os.path.basename(manpath)[:16]; digest = jcs_manifest_digest(man)
    for f in man["files"]:
        if hashlib.sha256(open(os.path.join(ROOT, f["path"]), "rb").read()).hexdigest() != f["sha256"]: sys.exit(f"file changed since this seal: {f['path']}")
    data = archive(man); L = len(data); size = -(-L // K); data += b"\0" * (size * K - L)
    blocks = [data[i*size:(i+1)*size] for i in range(K)]; shares = zfec.Encoder(K, N).encode(blocks, list(range(N)))
    out = os.path.join(ROOT, "holo", date); os.makedirs(out, exist_ok=True)
    for i, s in enumerate(shares):
        hdr = {"whole_manifest_digest": digest, "seal": os.path.basename(manpath), "k": K, "n": N, "index": i, "length": L, "shard_sha256": hashlib.sha256(s).hexdigest()}
        open(os.path.join(out, f"shard-{i}.holo"), "wb").write(json.dumps(hdr).encode() + b"\n" + bytes(s))
    import shutil
    for old in sorted(os.listdir(os.path.join(ROOT, "holo"))):
        if old != date and os.path.isdir(os.path.join(ROOT, "holo", old)): shutil.rmtree(os.path.join(ROOT, "holo", old)); print("pruned older shard set", old, "(it stays in git history)")
    print(date, digest, f"{N} shards, any {K} rebuild", L, "bytes")
def read_shard(p):
    raw = open(p, "rb").read(); i = raw.index(b"\n"); hdr = json.loads(raw[:i]); body = raw[i+1:]
    return hdr, body, hashlib.sha256(body).hexdigest() == hdr["shard_sha256"]
def decode(paths):
    good = [(h, b) for h, b, ok in map(read_shard, paths) if ok]
    if len({h["whole_manifest_digest"] for h, _ in good}) > 1: raise ValueError("shards from different wholes")
    if len(good) < K: raise ValueError(f"need {K} intact shards, have {len(good)}")
    use = good[:K]; h0 = use[0][0]
    blocks = zfec.Decoder(K, N).decode([b for _, b in use], [h["index"] for h, _ in use])
    data = b"".join(bytes(x) for x in blocks)[:h0["length"]]; arc = json.loads(data)
    if jcs_manifest_digest(arc["manifest"]) != h0["whole_manifest_digest"]: raise ValueError("rebuilt manifest does not match the whole's fingerprint")
    for f in arc["files"]:
        if hashlib.sha256(base64.b64decode(f["b64"])).hexdigest() != next(x["sha256"] for x in arc["manifest"]["files"] if x["path"] == f["path"]): raise ValueError("file hash mismatch: " + f["path"])
    return arc, h0["whole_manifest_digest"]
if __name__ == "__main__":
    if sys.argv[1] == "encode": encode(sys.argv[2])
    elif sys.argv[1] == "decode":
        d = sys.argv[2]; outdir = sys.argv[3]; paths = sys.argv[4:] or [os.path.join(d, f) for f in sorted(os.listdir(d))]
        arc, dg = decode(paths)
        for f in arc["files"]:
            p = os.path.join(outdir, f["path"]); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "wb").write(base64.b64decode(f["b64"]))
        print("rebuilt", len(arc["files"]), "files; manifest digest", dg)
