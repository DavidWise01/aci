"""HACI v0.2 (PROPOSED) in Python, next to the author's haci.py (R8). Roles on top of a CommonMark block parse
(markdown-it-py, the Python port of the parser tools/haci2.js uses); paragraph lines use haci.py's own v0.1 rules.
A document whose first non-blank line is not <!-- HACI v0.2 --> is parsed by haci.py unchanged (v0.1)."""
import re, os, importlib.util
from markdown_it import MarkdownIt
_md = MarkdownIt("commonmark")
V02 = re.compile(r"^<!--\s*HACI\s+v0\.2\s*-->\s*$")
def _load_v01(path=None):
    path = path or os.environ.get("HACI_PY") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../haci/haci.py")
    s = importlib.util.spec_from_file_location("haci_v01", path); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
_v01 = None
def v01():
    global _v01
    if _v01 is None: _v01 = _load_v01()
    return _v01
def version(text):
    for l in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        if l.strip(): return "0.2" if V02.match(l.strip()) else "0.1"
    return "0.1"
def parse02(text):
    src = text.replace("\r\n", "\n").replace("\r", "\n"); toks = _md.parse(src); blocks, warnings = [], []; quote = 0; k = 0
    while k < len(toks):
        t = toks[k]
        if t.type == "blockquote_open": quote += 1; k += 1; continue
        if t.type == "blockquote_close": quote -= 1; k += 1; continue
        if t.map is None or t.nesting == -1: k += 1; continue
        L = t.map[0] + 1
        if t.type in ("fence", "code_block"):
            blocks.append({"role": "EVIDENCE" if quote else "CODE", "content": t.content[:-1] if t.content.endswith("\n") else t.content, "line": L}); k += 1; continue
        if t.type == "html_block": blocks.append({"role": "META", "content": t.content[:-1] if t.content.endswith("\n") else t.content, "line": L}); k += 1; continue
        if t.type == "heading_open": blocks.append({"role": "HEADING", "content": toks[k+1].content, "line": L}); k += 3; continue
        if t.type == "hr": k += 1; continue
        if t.type == "paragraph_open":
            for i, ln in enumerate(toks[k+1].content.split("\n")):
                n = L + i
                if quote:
                    blocks.append({"role": "EVIDENCE", "content": ln.strip(), "line": n})
                    if ln.strip()[:1] in ("!", "?"): warnings.append(f"line {n}: a line that starts with {ln.strip()[0]} is inside evidence (quoted, or a lazy continuation) and is EVIDENCE, not intent")
                    continue
                role, content, _ = v01().classify_line(ln)
                if role != "BLANK": blocks.append({"role": "DOCUMENTATION" if role == "CODE_FENCE" else role, "content": content, "line": n})
            k += 3; continue
        k += 1
    return {"version": "0.2", "blocks": blocks, "warnings": warnings}
def parse(text):
    if version(text) == "0.2": return parse02(text)
    b, w = v01().parse(text); return {"version": "0.1", "blocks": b, "warnings": w}
