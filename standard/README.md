# ACI — Artfully Crafted Intelligence

A family namespace for human–AI collaboration protocols. Members are named `[ROLE LETTER] + ACI`:

- **HACI**: human-facing
- **MACI**: machine-facing
- **DACI**: distributed

All members share **ACI Core**.

| path | what |
|------|------|
| `spec/ACI-CORE.md` | normative spec: name grammar, append-only registry (R1–R5), the Core principles as tests |
| `../haci/haci-spec.haci` | the normative HACI spec (the author's), with its reference parser `../haci/haci.py` |
| `registry/registry.json` | the hash-chained member registry |
| `registry/HEAD` | SHA-256 of the newest entry; publish it outside the repo (R5) |
| `tools/aci_check.js` | registry conformance checker (Node, no dependencies) |
| `tools/haci.js` | exact JS port of `haci.py` (checked by `tests/haci_diff.js`) |
| `spec/HACI-0.2-PROPOSED.md` | proposed HACI revision: roles on top of CommonMark, which closes the 7 divergences |
| `tools/haci2.js` | HACI v0.2 reference; it selects the version from the header, so v0.1 documents keep their meaning |
| `registry/registry.schema.json` | JSON Schema 2020-12 for registry entries |
| `tests/conformance/` | conformance corpus (18 examples) plus a control that must fail |
| `spec/MACI-AUDIT.md` | MACI v0.1 audit (maci.py 5/16) and the MACI v0.2 proposal |
| `tools/maci.js` | MACI v0.2 reference validator, `.maci` loader and safe conversion to HACI (16/16) |
| `tools/jcs.js` | RFC 8785 canonical JSON |
| `tools/maci_sig.js` | MACI v0.3: signed messages (detached JWS, Ed25519), keyring, signed delegation |
| `tools/qcd.js` | V023 colour confinement for MACI approvals (QCD layer) |
| `monoline/` | monoline engine, glyph lattice and the measured role-glyph set |
| `aci_monoline_qcd.html` | the ACI × monoline × QED/QCD instrument |
| `tools/keylog.js` | MACI v0.6 shared key log: hash-chained, signed, replayed |
| `tools/timestamp.js`, `tools/tsa/` | MACI v0.7 RFC 3161 timestamps (OpenSSL `ts`), plus a local test TSA |
| `tools/seal.js`, `tools/seal.sh`, `seals/` | seal the standard: file manifest + registry HEAD, timestamped by an external RFC 3161 TSA; `node tests/seal_verify.js` checks them |
| `tools/maci_ref.py` | MACI v0.2–v0.5 Python reference checker (26/26 on the sheet) |
| `tools/holo.py`, `holo/` | holographic copy: 9 shards, any 3 rebuild the sealed version |
| `tools/hrr.py` | the other holographic: a whole MACI conversation in one queryable vector (HRR) |
| `tools/haci2.py` | HACI v0.2 in Python (18/18; identical to the JS version) |
| `tools/append.js` | the only supported way to change the registry: append one entry |
| `tests/` | known-bad registries, an every-field mutation test, the HACI differential test, and the HACI-vs-Markdown divergence probe |
| `graveyard/` | one tombstone for each claim or code path that died |
| `RECOMMENDATIONS.md` | living list of upgrades and fixes, refreshed every turn |
| `WORKFLOW.ascii` | the board: tracks, stamps, scoreboard |

This folder sits inside the `aci` repository, next to `haci/` and `maci/`. From this folder, run `npm install && npm test`.

Prior art: ACI Defensive Publication v0.1, David Lee Wise / Bridge-Burners LLC, disclosed 2026-06-26.
