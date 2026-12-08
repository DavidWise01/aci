# Recommended upgrades and fixes (living list, newest first)

The person who owns each item decides. The cost is the estimated number of tool calls.

| # | added | item | kind | why | cost |
|---|---|---|---|---|---|
| R1 | 2026-12-07 | Merge branch `standard-v0.4` into `main` | action (author) | 6 commits of work are not on the published site yet | 1 click |
| R2 | 2026-12-07 | Add a blank line before line 8 of `haci git hook/orders.haci` | fix (author) | under HACI v0.2 that `!` order reads as evidence, because Markdown already shows it inside the quote | 1 edit |
| R3 | 2026-12-07 | Decide on the HACI v0.2, MACI v0.2–v0.4 and V023/V025 proposals | decision (author) | adopted proposals get appended to the registry; rejected ones go to the graveyard | 1 call each |
| R4 | 2026-12-07 | Pick one expansion of HACI (F6) | decision (author) | the namespace PDF and the HACI spec disagree | — |
| R5 | 2026-12-07 | Rename MACI and DACI while they are still drafts, or keep the disclosed collisions | decision (author) | Minimal Anti-Collusion Infrastructure; Driver/Approver/Contributors/Informed | — |
| R6 | 2026-12-07 | ~~Key rotation and revocation~~ **DONE in v0.5** (14/14) | upgrade | — | — |
| R7 | 2026-12-07 | ~~Trusted timestamps~~ **DONE in v0.7** (5/5, RFC 3161 via a local test TSA) | upgrade | — | — |
| R8 | 2026-12-07 | ~~Python port of HACI v0.2~~ **DONE** (18/18; JS = Python on 98 + 300) | upgrade | — | — |
| R9 | 2026-12-07 | Real hand-drawn monoline samples from your device | test | glyph accuracy so far uses simulated distortion | ~2 |
| R10 | 2026-12-07 | Publish `registry/HEAD` outside the repo — **partly done**: an external TSA now vouches for it (R16); still add it to the next defensive-publication filing | fix | a timestamp proves existence, a publication proves priority | ~1 |
| R11 | 2026-12-07 | Port the checkers to I-13 | upgrade | the standing rule is that I-13 gets the first attempt | needs the I-13 runner |
| R13 | 2026-12-07 | ~~Shared keyring log~~ **DONE in v0.6** (12/12) | upgrade | — | — |
| R14 | 2026-12-07 | ~~MACI conformance corpus~~ **DONE** (26 examples; reference 26/26, maci.py 6/13) | upgrade | — | — |
| R15 | 2026-12-07 | Choose the external TSA(s) to pin for MACI messages; the seals now use 5 | decision (author) | MACI tests still use a local TSA | ~2 |
| R16 | 2026-12-07 | ~~Timestamp the standard~~ **DONE**: manifest + registry HEAD sealed by an external TSA (see seals/) | upgrade | — | — |
| R17 | 2026-12-07 | Re-run tools/seal.sh at every release, and once after the merge | action | a seal covers the files as they were when it was made | 1 |
| R18 | 2026-12-07 | **Sign the newest manifest with your own SSH key**: `sh tools/author_sign.sh ~/.ssh/id_ed25519`, then push the `.sig` | action (author) | the only layer that ties the files to *you*; Claude cannot make it | 1 command |
| R19 | 2026-12-07 | File the defensive publication — **a full draft is ready for your review** ("ACI Standard v2.4: Defensive Publication (draft for author review)", a Claude doc; its checklist orders R1 → R18 → re-seal → R20 → file) | action (author) | a timestamp proves existence; a publication proves priority | review + 1 filing |
| R20 | 2026-12-07 | `ots upgrade` — **3 of 5 complete**, in Bitcoin block 979215, verified against public block data; 2 newest pending | action | — | 1 call per turn |
| R21 | 2026-12-07 | ~~Python reference checker~~ **DONE** (tools/maci_ref.py, 26/26) | upgrade | — | — |
| R23 | 2026-12-08 | Spread the 9 holographic shards across places you control (GitHub, 0root.ai, a USB stick, email to yourself…); any 3 survive the rest | action (author) | a copy only survives if its shards live in different places | — |
| R24 | 2026-12-08 | ~~HRR holography~~ **DONE** (capacity, graceful degradation, known-bad 98.8%) | upgrade | — | — |
| R25 | 2026-12-08 | ~~Bind HRR trace to the signed record~~ **DONE** (5/5) | upgrade | — | — |
| R26 | 2026-12-08 | ~~Keep only the newest shard set in the tree~~ **DONE** (older sets stay in git history) | fix | — | — |
| R27 | 2026-12-08 | ~~Second explorer~~ **DONE** (blockstream.info + mempool.space must agree); your own node remains the strongest check | upgrade | — | — |
| R28 | 2026-12-08 | Cut a tagged release (v2.4.0) on `main` after the merge, with the newest seal and shards attached as release assets | action | a tag gives the defensive filing a stable, citable URL | ~2 |
| R12 | 2026-12-07 | Register `variant=HACI` with IANA (RFC 7764) | action (author) | modern media-type alignment | a form |

## v0+n · 2026-12-08 · status of R20–R36
- R20 done: all 9 OpenTimestamps proofs are in Bitcoin (blocks 979215, 979217, 979227), commit 3df8f4d.
- R31 done: `tools/hooks/pre-push`. The push guard's known-bad check found tombstones 005 and 006.
- R32 done: package-lock.json (e80c8d3). R33 done: release note line.
- R35 done: `.github/workflows/standard-tests.yml` runs `npm test` on every push and pull request.
- R36 done: a scan of all 27 steps. One step could never fail (`monoline/role_glyphs2.js`); it now checks its claims and has a known-bad case. Five steps rewrite sealed report files with identical content; `seal_verify` runs after them, so if a rerun ever produced different content, the seal check would fail. Kept that way on purpose.
- R30: the BUILT page isn't in this repository. A corrected copy (BUILT kept, registry status added) was handed to the author.
- R34: release aci-standard-v2.4.1 on main.
- R18 and R19 stay with the author: a signature, and the filing.
- Correction (same day): the suite has 29 steps, not 27. All 29 were scanned.

## v0+n · 2026-12-08 · R37–R44
- R37 done (8ec7693). R39 done: seal 20261208T133232Z, manifest 7477a883…, 5/5 TSAs, shards (51cc5f4). R40 and R41 done (e2f7053).
- R38 done, with the author's yes: branch `ci-known-bad-r38` (43e82f9) changed one byte of registry/HEAD. The GitHub check FAILED on it (run 48079358895: "published registry/HEAD 06b64e8f… does not match the last entry b6b64e8f…"). The branch was deleted and never merged. GitHub's check has now been seen to fail.
- R42 pending: Bitcoin hasn't confirmed seal 133232Z yet.
- R43, corrected: `seal_verify` already failed when the newest seal had no tokens, but only by accident (the count was NaN). It now counts 0. Known-bad: tokens removed → "0", exit 1. Real repo → 5, exit 0.
- R44: the filing draft notes the later seal.

## v0+n · 2026-12-08 · R50, R52 (approved by the author)
- R52: DACI registered as SPECIFIED (registry entry 9), pointing at github.com/DavidWise01/daci (4adaae0). intentEvidence and compat are declared NOT DEFINED (checker warnings). The suite was not run by the registrar. The stone's embedded registry was refreshed; monolith-m.html v0+5 shows DACI as stone and says honestly that it is registered, not proven in the page.
- R50: the homepage links the monolithic M.
- R46: branch protection on main (set in GitHub settings, not in this repository).

## v0+n · 2026-12-08 · R67 (approved by the author: "merge and align")
- daci PR #1 merged (4d9c7ea): its README now declares all five Core principles.
- Registry entry 10 re-registers DACI (0.2) against 4d9c7ea with every Core principle declared; the checker shows no warnings for entry 10, while entry 9's two warnings remain as history. HEAD f81e3389…
- monolith-m.html: v0's embedded registry refreshed; v0+6 counts the newest DACI entry's undefined principles live (0) and replaces v0+5's verdict line. The daci suite has still been read, not run (R64).

## v0+n · 2026-12-08 · R64 (the author ran the daci suite)
- Registry entry 11 records the author's run of `py run_daci.py`: D1–D4 and D6 2000/2000 fuzz substrates, D5 and D7 pass, BSS 5/5 caught, teeth 2/2 non-vacuous, "DACI CONVERGES — STABLE", hash eb1a54546afe. Reported output; the registrar did not re-run it. Only README.md differs between 4adaae0 and 4d9c7ea, so the run covers the registered code.
- Control mark: the first attempt added an `evidence` field the registry schema forbids; tests/schema.js refused it before anything was pushed. The entry was re-appended with the result in `notes` instead.
