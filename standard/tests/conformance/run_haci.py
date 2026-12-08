# The same 18-example HACI conformance sheet, graded against the Python v0.2 implementation (tools/haci2.py).
import json, os, sys, importlib.util
here = os.path.dirname(os.path.abspath(__file__)); s = importlib.util.spec_from_file_location("haci2", os.path.join(here, "../../tools/haci2.py")); H = importlib.util.module_from_spec(s); s.loader.exec_module(H)
ex = json.load(open(os.path.join(here, "haci.json")))["examples"]; ok = 0
for e in ex:
    r = H.parse(e["input"]); roles = [b["role"] for b in r["blocks"]]; p = r["version"] == e["version"] and roles == e["roles"] and len(r["warnings"]) == e["warnings"]; ok += p
    if not p: print(f"FAIL {e['name']}: got v{r['version']} {roles} ({len(r['warnings'])} warnings)")
print(f"HACI conformance (Python v0.2): {ok}/{len(ex)}"); sys.exit(0 if ok == len(ex) else 1)
