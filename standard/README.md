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
| `tools/append.js` | the only supported way to change the registry: append one entry |
| `tests/` | known-bad registries, an every-field mutation test, the HACI differential test, and the HACI-vs-Markdown divergence probe |
| `graveyard/` | one tombstone for each claim or code path that died |
| `WORKFLOW.ascii` | the board: tracks, stamps, scoreboard |

This folder sits inside the `aci` repository, next to `haci/` and `maci/`. From this folder, run `npm install && npm test`.

Prior art: ACI Defensive Publication v0.1, David Lee Wise / Bridge-Burners LLC, disclosed 2026-06-26.
