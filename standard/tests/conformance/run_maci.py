# The same hand-written MACI sheet, graded against the Python reference (tools/maci_ref.py).
import json, sys, os, importlib.util
here = os.path.dirname(os.path.abspath(__file__))
s = importlib.util.spec_from_file_location("maci_ref", os.path.join(here, "../../tools/maci_ref.py")); R = importlib.util.module_from_spec(s); s.loader.exec_module(R)
C = json.load(open(os.path.join(here, "maci.json"))); ok = 0
for e in C["examples"]:
    c = R.SignedConversation(C["keyring"], "c1") if e["mode"] == "signed" else R.Conversation()
    got = [(lambda r: r[0][:4] if r else "")(c.add(m)) for m in e["stream"]]
    p = got == e["expect"]
    if p and e.get("qcd"):
        q = R.confinement(c, e["stream"][-1]); x = e["qcd"]
        p = q["neutral"] == x["neutral"] and (not x.get("glyph") or q.get("glyph") == x["glyph"]) and (not x.get("missing") or q.get("missing") == x["missing"])
    ok += p
    if not p: print(f"FAIL {e['name']}: expected {e['expect']} got {got}")
print(f"MACI conformance (Python reference): {ok}/{len(C['examples'])}"); sys.exit(0 if ok == len(C["examples"]) else 1)
