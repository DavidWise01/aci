"""MACI v0.2–v0.5 (PROPOSED) reference checker in Python, next to the author's maci.py (R21).
Graded by the same hand-written sheet as the JavaScript checker: python3 tests/conformance/run_maci.py"""
import json, re, base64, hashlib, datetime
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
ROLES = {"COMMAND","PROPOSAL","EVIDENCE","QUESTION","CODE","DOCUMENT","DECISION","DELEGATE","KEYRING"}
RANK = {"observer":0,"advisory":1,"delegated":2,"sovereign":3}
STATUS = {"pending","approved","rejected","executed","superseded"}
RFC3339 = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$")

def jcs(v):
    """RFC 8785 for the value types MACI uses: objects (keys sorted by UTF-16 code units), arrays, strings, integers, booleans, null."""
    if v is None or isinstance(v, bool): return json.dumps(v)
    if isinstance(v, int): return str(v)
    if isinstance(v, float):
        if v.is_integer() and abs(v) < 1e21: return str(int(v))
        raise ValueError("JCS: non-integer numbers are outside this port (MACI messages carry none)")
    if isinstance(v, str): return json.dumps(v, ensure_ascii=False)
    if isinstance(v, list): return "[" + ",".join(jcs(x) for x in v) + "]"
    if isinstance(v, dict):
        ks = sorted(v.keys(), key=lambda k: k.encode("utf-16-be"))
        return "{" + ",".join(json.dumps(k, ensure_ascii=False) + ":" + jcs(v[k]) for k in ks) + "}"
    raise ValueError("JCS: unsupported type")
b64u = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()
unb64u = lambda s: base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))
body = lambda m: {k: v for k, v in m.items() if k not in ("sig", "tst")}
def ts_ok(ts):
    if not isinstance(ts, str) or not RFC3339.match(ts): return False
    try: datetime.datetime.fromisoformat(ts.replace("Z", "+00:00")); return True
    except ValueError: return False

class Conversation:
    def __init__(self): self.messages, self.index, self.decided = [], {}, {}
    def validate(self, m):
        e, refs = [], m.get("refs") or []
        if m.get("id") in self.index: e.append("V001 duplicate id")
        if m.get("role") not in ROLES: e.append("V002 invalid role")
        if m.get("authority") not in RANK: e.append("V011 authority is required")
        if m.get("status") is not None and m.get("status") not in STATUS: e.append("V004 invalid status")
        if m.get("role") == "DECISION" and not refs: e.append("V005 DECISION needs refs")
        if m.get("role") == "DECISION" and m.get("status") not in ("approved", "rejected"): e.append("V006 DECISION status")
        for r in refs:
            if r not in self.index: e.append(f"V007 ref {r} not found")
        if m.get("role") == "DELEGATE" and not m.get("content"): e.append("V008 DELEGATE needs a scope")
        if m.get("role") == "DECISION" and m.get("status") == "approved" and not any(r in self.index and self.index[r]["role"] in ("PROPOSAL", "QUESTION") for r in refs):
            e.append("V009 an approval must reference a PROPOSAL or QUESTION")
        if not ts_ok(m.get("ts")): e.append("V010 ts must be RFC 3339")
        if m.get("role") in ("COMMAND", "DECISION", "DELEGATE") and RANK.get(m.get("authority"), -1) < RANK["delegated"]: e.append("V012 needs delegated or sovereign")
        meta = m.get("meta") or {}
        if m.get("role") == "DELEGATE" and meta.get("grant") and RANK.get(meta["grant"], 9) > RANK.get(m.get("authority"), -1): e.append("V013 cannot delegate more than held")
        if m.get("role") == "DECISION":
            for r in refs:
                if r in self.decided and self.decided[r] != m.get("status"): e.append(f"V014 {r} already decided")
        if isinstance(m.get("content"), str) and "\n" in m["content"] and m.get("role") != "CODE": e.append("V015 single line")
        return e
    def add(self, m):
        e = self.validate(m)
        if not e:
            self.messages.append(m); self.index[m["id"]] = m
            if m["role"] == "DECISION":
                for r in m["refs"]: self.decided[r] = m["status"]
        return e

class SignedConversation(Conversation):
    def __init__(self, keyring, conv):
        super().__init__(); self.keys = json.loads(json.dumps(keyring["keys"])); self.conv = conv; self.grants = {}; self.revoked = {}
    def verify(self, m):
        sig = m.get("sig")
        if not isinstance(sig, str): return ["V017 not signed"], None
        p = sig.split(".")
        if len(p) != 3 or p[1] != "": return ["V017 not a detached JWS"], None
        try: h = json.loads(unb64u(p[0]))
        except Exception: return ["V017 unreadable header"], None
        if h.get("alg") != "EdDSA": return ["V017 alg"], h.get("kid")
        k = self.keys.get(h.get("kid"))
        if not k: return [f"V018 unknown key {h.get('kid')}"], h.get("kid")
        e = []
        try: Ed25519PublicKey.from_public_bytes(unb64u(k["x"])).verify(unb64u(p[2]), (p[0] + "." + b64u(jcs(body(m)).encode())).encode())
        except Exception: e.append("V017 signature does not verify")
        if k["id"] != m.get("from"): e.append("V019 from is not the key holder")
        return e, h.get("kid")
    def under(self, i, targets):
        seen, st = set(), [i]
        while st:
            x = st.pop()
            if x in targets: return True
            if x in seen: continue
            seen.add(x); st += (self.index.get(x) or {}).get("refs") or []
        return False
    def in_scope(self, sc, m):
        if not sc: return False
        if isinstance(sc.get("roles"), list) and m.get("role") not in sc["roles"]: return False
        if isinstance(sc.get("targets"), list):
            refs = m.get("refs") or []
            if not refs or not all(self.under(r, sc["targets"]) for r in refs): return False
        return True
    def effective(self, who, m=None):
        base = next((v for v in self.keys.values() if v["id"] == who), None); r = RANK[base["max"]] if base else -1
        for g in self.grants.get(who, []):
            if m is None or self.in_scope(g["scope"], m): r = max(r, g["rank"])
        return r
    def live_sovereign(self): return [k for k, v in self.keys.items() if v["max"] == "sovereign" and k not in self.revoked]
    def validate(self, m):
        e, kid = self.verify(m); meta = m.get("meta") or {}
        if kid and kid in self.revoked: e.append(f"V027 key {kid} revoked")
        if m.get("role") == "KEYRING":
            op = meta.get("op")
            if self.effective(m.get("from")) < RANK["sovereign"]: e.append("V026 KEYRING needs sovereign")
            if op not in ("add", "revoke", "rotate"): e.append("V026 bad op")
            if op == "add" and (not meta.get("kid") or not meta.get("id") or meta.get("max") not in RANK or not meta.get("x") or meta.get("kid") in self.keys): e.append("V028 bad add")
            if op in ("revoke", "rotate") and meta.get("kid") not in self.keys: e.append("V028 unknown key")
            if op == "rotate" and (not meta.get("newKid") or not meta.get("x") or meta.get("newKid") in self.keys): e.append("V028 bad rotate")
            if op == "revoke" and meta.get("kid") in self.keys and self.keys[meta["kid"]]["max"] == "sovereign" and not [k for k in self.live_sovereign() if k != meta["kid"]]: e.append("V030 last sovereign key")
            if op == "add" and meta.get("max") and RANK.get(meta["max"], 9) > self.effective(m.get("from")): e.append("V026 add above signer")
        if m.get("conv") != self.conv: e.append("V020 replay from another conversation")
        if RANK.get(m.get("authority"), 9) > self.effective(m.get("from"), m):
            e.append("V024 held only for another scope" if self.effective(m.get("from")) >= RANK.get(m.get("authority"), 9) else "V021 claims more than held")
        if m.get("role") == "DELEGATE" and not (meta.get("to") and meta.get("grant")): e.append("V022 DELEGATE needs to and grant")
        if m.get("role") == "DELEGATE" and not (isinstance(meta.get("scope"), dict) and (isinstance(meta["scope"].get("roles"), list) or isinstance(meta["scope"].get("targets"), list))): e.append("V024 scope must be machine-readable")
        if m.get("role") == "DELEGATE" and meta and RANK.get(meta.get("grant"), 9) > self.effective(m.get("from"), m): e.append("V013 cannot delegate more than held")
        return e + super().validate(m)
    def add(self, m):
        e = self.validate(m)
        if not e:
            meta = m.get("meta") or {}
            if m["role"] == "KEYRING":
                if meta["op"] == "add": self.keys[meta["kid"]] = {"id": meta["id"], "max": meta["max"], "x": meta["x"]}
                if meta["op"] in ("revoke", "rotate"):
                    self.revoked[meta["kid"]] = m["id"]
                    if meta["op"] == "rotate": self.keys[meta["newKid"]] = {"id": self.keys[meta["kid"]]["id"], "max": self.keys[meta["kid"]]["max"], "x": meta["x"]}
            self.messages.append(m); self.index[m["id"]] = m
            if m["role"] == "DECISION":
                for r in m["refs"]: self.decided[r] = m["status"]
            if m["role"] == "DELEGATE": self.grants.setdefault(meta["to"], []).append({"rank": RANK[meta["grant"]], "scope": meta.get("scope")})
        return e

COLOUR = {"COMMAND": 0, "PROPOSAL": 1, "EVIDENCE": 2}; NAME = ["red", "green", "blue"]; GLYPHS = " abcdefghijklmnopqrstuvwxyz"
def confinement(conv, decision):
    ids, st = set(), list(decision.get("refs") or [])
    while st:
        x = st.pop()
        if x in ids: continue
        ids.add(x); st += (conv.index.get(x) or {}).get("refs") or []
    first = []
    for m in conv.messages:
        if m["id"] in ids and m["role"] in COLOUR and COLOUR[m["role"]] not in first: first.append(COLOUR[m["role"]])
    if len(first) < 3: return {"neutral": False, "missing": [NAME[c] for c in range(3) if c not in first]}
    p = first; sign = 1 if (p[1]-p[0])*(p[2]-p[0])*(p[2]-p[1]) > 0 else -1
    return {"neutral": True, "glyph": GLYPHS[p[0]*9 + p[1]*3 + p[2]], "sign": sign}
