# HRR measurements: capacity, graceful degradation (the true hologram property), and a known-bad query that must come back "unknown".
import os, sys, json, importlib.util, numpy as np
here = os.path.dirname(os.path.abspath(__file__)); s = importlib.util.spec_from_file_location("hrr", os.path.join(here, "../tools/hrr.py")); H = importlib.util.module_from_spec(s); s.loader.exec_module(H)
ROLES = ["COMMAND","PROPOSAL","EVIDENCE","QUESTION","CODE","DOCUMENT","DECISION","DELEGATE","KEYRING"]; SENDERS = ["human","agent-b","orchestrator","runner","watcher","agent-c"]
def synth(rng, L):
    conv = []
    for i in range(L):
        refs = [f"m{j}" for j in sorted(set(rng.integers(0, i, size=min(i, 2)).tolist()))] if i else []
        conv.append({"id": f"m{i}", "role": ROLES[rng.integers(9)], "from": SENDERS[rng.integers(6)], "refs": refs})
    return conv
def acc(d, L, trials, drop=0.0, seed=1):
    rng = np.random.default_rng(seed); ok = n = 0
    for t in range(trials):
        S = H.Space(d, ROLES, SENDERS, 128, seed=1000 + t); c = synth(rng, L); v = S.encode(c)
        if drop: v = v * (rng.random(d) >= drop)
        for i, m in enumerate(c): ok += (S.role(v, i)[0] == m["role"]) + (S.sender(v, i)[0] == m["from"]); n += 2
    return ok / n
out = {"capacity": {}, "degradation": {}}
for d in (256, 512, 1024, 2048):
    out["capacity"][d] = {L: round(acc(d, L, 10), 4) for L in (4, 8, 16, 32, 64)}
for f in (0, .1, .25, .5, .75, .9):
    out["degradation"][f] = round(acc(1024, 16, 10, drop=f), 4)
# known-bad: ask about a position that was never written. Threshold chosen on TRAIN conversations, scored on TEST ones.
def conf_scores(seed, trials):
    rng = np.random.default_rng(seed); real, ghost = [], []
    for t in range(trials):
        S = H.Space(1024, ROLES, SENDERS, 128, seed=5000 + seed * 100 + t); c = synth(rng, 16); v = S.encode(c)
        conf = lambda i: min(S.role(v, i)[1], S.sender(v, i)[1])   # v2: both slots must answer (v1 used the role slot alone: 91.2% rejected, FAILED)
        real += [conf(i) for i in range(16)]; ghost += [conf(i) for i in range(64, 80)]
    return np.array(real), np.array(ghost)
rtr, gtr = conf_scores(1, 10); thr = float((np.percentile(rtr, 1) + np.percentile(gtr, 99)) / 2)
# fresh test seed: seed 2 was spent on the failed v1 statistic
rte, gte = conf_scores(3, 10); kept = float((rte >= thr).mean()); rejected = float((gte < thr).mean())
out["known_bad"] = {"threshold": round(thr, 3), "real_kept": kept, "ghost_rejected": rejected}
# the design-document chain, decoded
S = H.Space(1024, ROLES, SENDERS, 16, seed=7)
chain = [{"id":"m-1","role":"COMMAND","from":"human"},{"id":"m-2","role":"PROPOSAL","from":"agent-b","refs":["m-1"]},{"id":"m-3","role":"EVIDENCE","from":"runner","refs":["m-2"]},{"id":"m-4","role":"DECISION","from":"human","refs":["m-2","m-3"]}]
v = S.encode(chain); out["chain"] = [{"i": i, "role": S.role(v, i)[0], "from": S.sender(v, i)[0], "refs": [j for j, c in enumerate(S.refs(v, i, 4)) if c > .15]} for i in range(4)]
out["chain_ok"] = all(r["role"] == m["role"] and r["from"] == m["from"] and r["refs"] == [int(x[2:]) - 1 for x in m.get("refs", [])] for r, m in zip(out["chain"], chain))
json.dump(out, open(os.path.join(here, "hrr_results.json"), "w"), indent=1)
cap = out["capacity"]; deg = out["degradation"]
print("capacity (role+sender accuracy):"); [print(f"  d={d:<5}", "  ".join(f"L={L}:{v:.3f}" for L, v in cap[d].items())) for d in cap]
print("graceful degradation, d=1024 L=16, fraction of the vector erased:", "  ".join(f"{f}:{v:.3f}" for f, v in deg.items()))
mono = all(deg[a] >= deg[b] - 0.02 for a, b in zip(list(deg)[:-1], list(deg)[1:]))
checks = [("d=1024 holds 16 messages at >= 99%", cap[1024][16] >= .99), ("accuracy falls as the conversation outgrows d (d=256, L=64 < 90%)", cap[256][64] < .9),
          ("degrades gradually: no cliff, half erased still >= 60%", mono and deg[.5] >= .6), ("KNOWN-BAD unwritten positions rejected >= 95% (threshold from train)", rejected >= .95),
          ("real positions kept >= 95% at that threshold", kept >= .95), ("design-document chain decodes exactly (roles, senders, refs)", out["chain_ok"])]
for n, ok in checks: print(f"{'pass' if ok else 'FAIL'}  {n}")
print(f"known-bad: threshold {thr:.3f} · real kept {kept:.1%} · ghosts rejected {rejected:.1%}")
sys.exit(0 if all(o for _, o in checks) else 1)
