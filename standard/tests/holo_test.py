# Exhaustive: every 3-of-9 subset rebuilds the sealed whole (84 subsets); every 2-shard subset fails (36, known-bad);
# a corrupted shard is detected and skipped; the rebuilt digest equals the sealed manifest that the TSAs timestamped.
import os, sys, itertools, json, importlib.util, subprocess
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, "..")
s = importlib.util.spec_from_file_location("holo", os.path.join(root, "tools/holo.py")); H = importlib.util.module_from_spec(s); s.loader.exec_module(H)
dates = sorted(os.listdir(os.path.join(root, "holo"))); d = os.path.join(root, "holo", dates[-1]); shards = [os.path.join(d, f"shard-{i}.holo") for i in range(9)]
sealed = json.load(open(os.path.join(root, "seals", f"{dates[-1]}-manifest.json"))); want = H.jcs_manifest_digest(sealed)
ok3 = sum(1 for c in itertools.combinations(shards, 3) if H.decode(list(c))[1] == want)
bad2 = 0
for c in itertools.combinations(shards, 2):
    try: H.decode(list(c))
    except ValueError: bad2 += 1
# corrupt one shard's body in memory: write a copy with a flipped byte, decode with it plus 3 good ones
import tempfile; t = tempfile.mkdtemp(); raw = open(shards[0], "rb").read(); i = raw.index(b"\n") + 5
bad = os.path.join(t, "shard-0.holo"); open(bad, "wb").write(raw[:i] + bytes([raw[i] ^ 1]) + raw[i+1:])
corrupt_skipped = H.decode([bad] + shards[1:4])[1] == want
try: H.decode([bad] + shards[1:3]); only2 = False
except ValueError: only2 = True
# the TSA tokens vouch for this exact digest
tsr = [f for f in os.listdir(os.path.join(root, "seals")) if f.startswith(dates[-1]) and "-manifest-" in f and f.endswith(".tsr")]
tsa = sum(1 for f in tsr if subprocess.run(["openssl", "ts", "-verify", "-digest", want, "-in", os.path.join(root, "seals", f), "-CAfile", "/etc/ssl/certs/ca-certificates.crt"], capture_output=True).returncode == 0)
print(f"{'pass' if ok3==84 else 'FAIL'}  every 3-of-9 subset rebuilds the sealed whole: {ok3}/84")
print(f"{'pass' if bad2==36 else 'FAIL'}  KNOWN-BAD every 2-shard subset fails: {bad2}/36")
print(f"{'pass' if corrupt_skipped else 'FAIL'}  a corrupted shard is detected and skipped (3 good remain)")
print(f"{'pass' if only2 else 'FAIL'}  KNOWN-BAD corrupted + 2 good is refused, not silently wrong")
print(f"{'pass' if tsa>=2 else 'FAIL'}  the rebuilt digest {want[:12]}... is the one {tsa} TSAs timestamped")
sys.exit(0 if ok3==84 and bad2==36 and corrupt_skipped and only2 and tsa>=2 else 1)
