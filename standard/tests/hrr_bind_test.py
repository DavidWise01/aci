# R25: bind an HRR trace (lossy index) to the exact signed record it summarises.
# A signed EVIDENCE message carries {record_sha256, trace_sha256, d, seed}. Verify: signature valid (MACI v0.5 rules),
# trace file hash matches, record digest matches, and the trace's answers agree with the record.
import os, sys, json, hashlib, importlib.util, numpy as np
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, "..")
def load(n, p): s = importlib.util.spec_from_file_location(n, os.path.join(root, p)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
R = load("maci_ref", "tools/maci_ref.py"); H = load("hrr", "tools/hrr.py")
C = json.load(open(os.path.join(here, "conformance/maci.json"))); record = next(e for e in C["examples"] if e["name"].startswith("signed delegation"))["stream"]
key = lambda name: Ed25519PrivateKey.from_private_bytes(hashlib.sha256(("ACI-TEST-ONLY:" + name).encode()).digest())
def sign(m, kid, k):
    hdr = R.b64u(R.jcs({"alg": "EdDSA", "kid": kid}).encode()); inp = hdr + "." + R.b64u(R.jcs(R.body(m)).encode())
    return {**m, "sig": hdr + ".." + R.b64u(k.sign(inp.encode()))}
ROLES = ["COMMAND","PROPOSAL","EVIDENCE","QUESTION","CODE","DOCUMENT","DECISION","DELEGATE","KEYRING"]; SENDERS = ["human","agent-b","orchestrator","runner","watcher","agent-c"]
def trace_of(msgs, d=1024, seed=11): return H.Space(d, ROLES, SENDERS, 64, seed=seed).encode(msgs)
rec_sha = lambda msgs: hashlib.sha256(R.jcs(msgs).encode()).hexdigest()
tr = trace_of(record); tbytes = tr.astype("<f8").tobytes()
ev = sign({"maci": "0.5", "conv": "c1", "ts": "2026-12-07T12:00:00Z", "id": "hrr-1", "role": "EVIDENCE", "content": "hrr trace of messages m-1..d", "from": "agent-b", "authority": "advisory", "refs": ["d"],
           "meta": {"record_sha256": rec_sha(record), "trace_sha256": hashlib.sha256(tbytes).hexdigest(), "d": 1024, "seed": 11}}, "k-beta", key("agent-b"))
def verify(record, tbytes, ev):
    c = R.SignedConversation(C["keyring"], "c1")
    for m in record:
        e = c.add(m)
        if e: return "record does not validate: " + e[0]
    e = c.add(ev)
    if e: return "evidence rejected: " + e[0]
    if hashlib.sha256(tbytes).hexdigest() != ev["meta"]["trace_sha256"]: return "trace file does not match the signed hash"
    if rec_sha(record) != ev["meta"]["record_sha256"]: return "record does not match the signed digest"
    t = np.frombuffer(tbytes, "<f8"); S = H.Space(ev["meta"]["d"], ROLES, SENDERS, 64, seed=ev["meta"]["seed"])
    for i, m in enumerate(record):
        if S.role(t, i)[0] != m["role"] or S.sender(t, i)[0] != m["from"]: return f"trace disagrees with the record at message {i}"
    return "ok"
rows = []
def case(name, want_ok, got):
    rows.append((got == "ok") == want_ok); print(f"{'pass' if rows[-1] else 'FAIL'}  {name:<58} {got}")
case("CONTROL honest trace + record + signed evidence", True, verify(record, tbytes, ev))
bad_tr = trace_of([{**m, "role": "COMMAND"} if m["id"] == "d" else m for m in record]).astype("<f8").tobytes()
case("KNOWN-BAD trace swapped for one that calls the DECISION a COMMAND", False, verify(record, bad_tr, ev))
other = next(e for e in C["examples"] if e["name"] == "scope overreach")["stream"][:4]
case("KNOWN-BAD evidence presented with a different conversation", False, verify(other, tbytes, {**ev, "refs": []}))
case("KNOWN-BAD signed hash edited to match a forged trace", False, verify(record, bad_tr, {**ev, "meta": {**ev["meta"], "trace_sha256": hashlib.sha256(bad_tr).hexdigest()}}))
# a forged trace that someone ALSO re-signs with a key they hold would need the trace to agree with the record: semantic check
forged = sign({**{k: v for k, v in ev.items() if k != "sig"}, "meta": {**ev["meta"], "trace_sha256": hashlib.sha256(bad_tr).hexdigest()}}, "k-beta", key("agent-b"))
case("KNOWN-BAD forged trace re-signed by a key holder: content check catches it", False, verify(record, bad_tr, forged))
print(f"\n{sum(rows)}/{len(rows)} binding checks as expected"); sys.exit(0 if all(rows) else 1)
