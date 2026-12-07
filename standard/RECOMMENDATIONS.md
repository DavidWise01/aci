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
| R8 | 2026-12-07 | Python ports of HACI v0.2 and MACI v0.2–v0.4 next to haci.py and maci.py | upgrade | the reference toolchain is Python | ~5 |
| R9 | 2026-12-07 | Real hand-drawn monoline samples from your device | test | glyph accuracy so far uses simulated distortion | ~2 |
| R10 | 2026-12-07 | Publish `registry/HEAD` outside the repo — **partly done**: an external TSA now vouches for it (R16); still add it to the next defensive-publication filing | fix | a timestamp proves existence, a publication proves priority | ~1 |
| R11 | 2026-12-07 | Port the checkers to I-13 | upgrade | the standing rule is that I-13 gets the first attempt | needs the I-13 runner |
| R13 | 2026-12-07 | ~~Shared keyring log~~ **DONE in v0.6** (12/12) | upgrade | — | — |
| R14 | 2026-12-07 | Fold the earlier test suites into one conformance corpus file per member (MACI next, after HACI) | upgrade | any implementation could then be graded by one file | ~4 |
| R15 | 2026-12-07 | Choose the external RFC 3161 TSA to pin for MACI messages; the seals used DigiCert by default | decision (author) | MACI tests still use a local TSA | ~2 |
| R16 | 2026-12-07 | ~~Timestamp the standard~~ **DONE**: manifest + registry HEAD sealed by an external TSA (see seals/) | upgrade | — | — |
| R17 | 2026-12-07 | Re-run tools/seal.sh at every release, and once after the merge | action | a seal covers the files as they were when it was made | 1 |
| R12 | 2026-12-07 | Register `variant=HACI` with IANA (RFC 7764) | action (author) | modern media-type alignment | a form |
