# ACI Core — Namespace and Conformance Specification

**Status:** Draft v0.2 (formalizes Defensive Publication v0.1, disclosed 2026-06-26)
**Author:** David Lee Wise / Bridge-Burners LLC
**Change log:** v0.1 (2026-06-26) prose disclosure · v0.2 (2026-12-07) normative form, grammar, registry, conformance tests. Append-only: earlier text is never edited; later versions add.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are to be read as described in RFC 2119.

---

## 1. Scope

This document defines:
- the ACI namespace (Artfully Crafted Intelligence);
- the grammar of member names;
- the registry that records members;
- the five Core principles, restated as requirements a member specification can be checked against.

It does not define any member's format. HACI is defined in its own companion specification.

## 2. Member names

### 2.1 Grammar (ABNF, RFC 5234)

```
member-name   = core-name / role-name
core-name     = "ACI Core"             ; the empty role prefix
role-name     = role-letter "ACI"
role-letter   = %x41-5A                ; exactly one uppercase ASCII letter A–Z
extension     = "." lower-role "aci"   ; e.g. .haci
lower-role    = %x61-7A                ; the role letter, lowercased
tool-name     = role-name SP tool-word *(SP tool-word)   ; e.g. "HACI Linter"
tool-word     = %x41-5A *(%x61-7A / %x41-5A)
```

### 2.2 Rules

- **N1.** A member name MUST match `role-name` or be exactly `ACI Core`.
- **N2.** Each role letter MUST identify at most one member, forever. A letter MUST NOT be reused, even after deprecation.
- **N3.** A member's file extension MUST be its role letter lowercased, followed by `aci`. ACI Core defines no file extension.
- **N4.** A tool (Parser, Linter, Script, Language Server) is not a member. It MUST be named `<member> <Tool>` and MUST NOT take a role letter.
- **N5.** At most 26 role members can exist. Any extension beyond 26 requires a new major version of this document.

## 3. Registry

### 3.1 Form

The registry is an ordered list of entries. Each entry has these fields:

| field     | type                         | rule |
|-----------|------------------------------|------|
| `seq`     | integer                      | starts at 0 and increases by 1 with each entry |
| `name`    | member-name                  | N1 |
| `letter`  | A–Z, or `""` for Core        | must match the name |
| `status`  | `RESERVED` \| `SPECIFIED` \| `DEPRECATED` | see 3.2 |
| `version` | string                       | each member is versioned independently |
| `spec`    | URI or `null`                | MUST be non-null when `status` is `SPECIFIED` |
| `collides`| list of strings              | known outside uses of the same name (see 3.3) |
| `core`    | object                       | the declarations of section 4; MUST be present when `SPECIFIED` |
| `prev`    | hex SHA-256                  | hash of the previous entry's canonical JSON; 64 zeros for `seq` 0 |

### 3.2 Append-only rules

- **R1.** Entries MUST NOT be deleted, edited or reordered. A change is made by appending a new entry with the same `name`.
- **R2.** Status MAY move only forward: `RESERVED → SPECIFIED → DEPRECATED`, or `RESERVED → DEPRECATED`. It MUST NOT move backward.
- **R3.** Each `prev` MUST equal the SHA-256 of the previous entry's canonical JSON (keys sorted, no whitespace). A broken chain means the registry has been edited and is non-conforming.

### 3.3 Name collisions

- **R4.** The `collides` field records known outside uses of the same name. A collision does not invalidate a member. It MUST be disclosed so that a reader can tell the meanings apart.

## 4. Core principles as testable declarations

Every `SPECIFIED` member MUST declare the following in its `core` object, and its specification MUST back each one:

| Principle (v0.1)                 | Declaration key  | What it MUST state | How it is tested |
|----------------------------------|------------------|--------------------|------------------|
| 1. Deterministic communication   | `determinism`    | a parse function from bytes to attributed units | parsing the same bytes twice gives identical output, byte for byte |
| 2. Explicit attribution          | `attribution`    | the closed set of roles, and how each unit gets exactly one role | every unit in the test vectors has exactly one role |
| 3. Intent separated from evidence | `intentEvidence` | which constructs carry intent and which carry evidence | no construct appears in both sets |
| 4. Minimal syntax, maximal compatibility | `compat` | the base format, and whether the member is a profile (every valid member document is a valid base document) | a profile's test documents load in a base-format parser |
| 5. External anchoring            | `anchor`         | the hash or signature used to tie a document to outside proof | the stated digest of each test document reproduces |

## 5. Conformance

- A **registry** conforms when every entry passes N1–N3 and R1–R3, which `tools/aci_check.js` checks.
- A **member specification** conforms when its registry entry has all five declarations and its test vectors pass the tests in section 4.
- A conformance checker MUST reject the known-bad vectors in `tests/bad/`. A checker that accepts any of them is itself non-conforming.

## 6. Initial registry (v0.2)

| seq | name     | letter | status    | collides (disclosed) |
|-----|----------|--------|-----------|----------------------|
| 0   | ACI Core | —      | SPECIFIED | ACI (Application Centric Infrastructure, networking); ACI in AI literature (three expansions, listed in v0.1 §5) |
| 1   | HACI     | H      | SPECIFIED | none known |
| 2   | MACI     | M      | RESERVED  | MACI, Minimal Anti-Collusion Infrastructure (zero-knowledge private voting on Ethereum) |
| 3   | DACI     | D      | RESERVED  | DACI, the Driver/Approver/Contributors/Informed decision framework |

HACI's `core` declarations are left for the HACI specification to fill. Until then its entry is marked `"core": "pending companion spec"`, and the checker reports this as a warning rather than an error.

## 7. Findings made while formalizing (v0.2)

- **F1. N2 is not an independent rule.** The letter is the first character of the name (N1), so two members can share a letter only by sharing a name. Re-using a deprecated name means moving it from DEPRECATED back to RESERVED, and R2 already forbids that. N2 is kept as a readable restatement. The test `reused_letter` is caught by R2.
- **F2. The v0.1 Core principles were not testable as written.** Section 4 turns each one into a declaration plus a test.
- **F3. Two reserved names collide with established outside uses** (MACI, DACI). They are disclosed under R4. Renaming them is the author's decision.
- **F4. The v0.1 tooling list (Script, Parser, Linter, Language Server, Registry) mixed tools in with members.** N4 separates them.

## 8. Additions in v0.3 (2026-12-07)

- **R5. Published HEAD.** The SHA-256 of the newest entry's canonical JSON (the HEAD) MUST be published somewhere outside the registry file, for example a git tag, a release note or the defensive-publication record. A checker given the published HEAD MUST reject a registry whose newest entry does not hash to it.
- **F5. Why R5 exists.** R3 protects each entry through the entry that comes after it, so the newest entry has nothing protecting it. A test that changed every field of every entry, one at a time, caught 36 of 40 changes without a published HEAD; the 4 it missed were all in the newest entry. With the HEAD it caught 40 of 40 (`tests/mutate.js`).

## 9. Additions in v0.4 (2026-12-07): HACI against its reference

- **HACI conformance target.** The normative HACI text is `../haci/haci-spec.haci`; its reference implementation is `../haci/haci.py`. The `tools/haci.js` port MUST stay identical to the reference, which `tests/haci_diff.js` checks on every `.haci`, `.maci` and `.daci` file in the repository plus 300 fuzzed documents. Current result: 98/98 and 300/300.
- **F6. Two expansions of HACI.** The namespace disclosure expands HACI as *Human Artfully Crafted Intelligence*; the HACI spec expands it as *Human-AI Collaborative Interchange*. The registry records both. The author should pick one.
- **F7. HACI v0.1 does not define external anchoring** (Core principle 5). Its registry entry says so, and the checker warns.
- **F8. Seven places where the role HACI assigns differs from what a Markdown reader sees** (`tests/haci_vs_markdown.js`, with 2 agreeing controls):
  1. A `!` line written right after a `>` line renders inside the quote. The display shows a command as evidence.
  2. A `!` line indented 4 spaces renders as a code block, yet HACI gives it HUMAN authority.
  3. Inside a ```` fence, a ``` line closes HACI's fence early, so a `!` line shown as code gets HUMAN authority.
  4. Inside a `~~~` fence, a ``` line does the same.
  5. Lines inside a multi-line HTML comment are invisible when rendered, yet HACI gives them AI or DOCUMENTATION roles.
  6. `- ! SHIP IT` in a list loses its command role and becomes DOCUMENTATION.
  7. A setext heading (a title underlined with `===`) is read as DOCUMENTATION.

  Cases 2–5 are a security concern: text that a reviewer sees as code or as nothing carries authority in the parse. The fix belongs in the HACI spec: fences close only on the same character with at least the same length (as in CommonMark), indented code and HTML comments are tracked, and list markers are stripped before the role symbol.
- **Universal newlines.** `haci.py` opens files in Python text mode, so a lone CR also ends a line. The port matches this. The HACI spec does not say so, and it should.

## 10. v1.0 modernization (2026-12-07)

This section brings the standard in line with current specification practice. Earlier sections are not edited (append-only); where they differ, this section governs.

- **Requirement words.** MUST, SHOULD and MAY are used as BCP 14 defines them (RFC 2119 as updated by RFC 8174): they carry requirement meaning only when written in capitals.
- **Versions.** Version strings follow Semantic Versioning 2.0.0. The `version` field in the registry matches `MAJOR.MINOR[.PATCH][-pre]`.
- **Registry schema.** `registry/registry.schema.json` (JSON Schema 2020-12) is normative for the shape of each entry. It checks shape only; the chain rules R1–R5 are checked by `tools/aci_check.js`. On their own, the schema rejects 6 of 10 known-bad registries and the chain rules reject 10 of 10. Both layers are required.
- **Media types.** A member whose format is a Markdown profile SHOULD declare `text/markdown; variant=<MEMBER>` (RFC 7763 and RFC 7764).
- **Conformance corpora.** Every SPECIFIED member SHOULD publish a machine-readable corpus of examples in the form `tests/conformance/<member>.json`: `{name, input, version, roles, warnings}`. The corpus MUST include a control showing that it rejects a wrong implementation.
- **Status vocabulary (alignment).** The project page uses BUILT. In the registry, BUILT maps to SPECIFIED when a specification and an implementation are in the repository, and to RESERVED when they are not. Pages SHOULD show the registry status.
- **Lifecycle of a revision.** A member revision is PROPOSED (a document in `spec/`) until the author accepts it. It is then appended to the registry as a new entry with the higher version.

## 11. ACI × monoline, QED and QCD layers (2026-12-07, PROPOSED)

**Word flag:** QED (quantum electrodynamics) and QCD (quantum chromodynamics) are physical theories. In this section only their algebra is used: a conserved U(1) charge, and SU(3) colour with confinement. Nothing here claims physics.

- **Monoline role glyphs.** The 8 MACI roles get one monoline glyph each: DECISION `a`, CODE `b`, COMMAND `c`, DOCUMENT `d`, EVIDENCE `e`, QUESTION `h`, DELEGATE `j`, PROPOSAL `l`.
  - The set was chosen by measured accuracy on training samples, then scored on 480 fresh distorted samples: 100%. It beats all 200 random 8-glyph sets, whose median is 96.0%. `monoline/role_glyphs2.js`.
  - The first selection method maximised the minimum distance between glyphs. It scored 89.0%, below the random median, because it picked glyphs that the void well swallows (q, k, v, f, p). That method is DEAD.
  - The letter-to-role pairing is a mnemonic choice. Only the set of glyphs is measured.
- **QED layer: authority is a conserved charge.** At every message the charge used or granted MUST NOT exceed the charge held. The residual is charge used minus charge held.
  - Measured (`tests/qcd/qed.js`): in a legitimate stream every residual is 0. Each of the three escalation attacks creates charge, at +2, +2 and +1.
  - This is V013 and V021 restated as a balance law. It adds no new enforcement.
- **QCD layer: an approval must be colour-neutral (V023).** The three colours are COMMAND (red, human intent), PROPOSAL (green, machine proposal) and EVIDENCE (blue, the world). An approving DECISION MUST have a red, a green and a blue message in its reference closure.
  - **Why colour-neutral means all three:** the 27 monoline glyph slots are the states |i j k⟩ of 3 ⊗ 3 ⊗ 3. The quadratic Casimir splits them as 1 + 8 + 8 + 10 (eigenvalues 0 ×1, 3 ×16, 6 ×10; `tests/qcd/su3.py`).
  - **The singlet:** there is exactly one colour-neutral state, ε_ijk, spread over slots 5, 7, 11, 15, 19 and 21, which are glyphs e, g, k, o, s and u. A colour tuple overlaps the singlet (overlap 1/6) if and only if its three colours are all different. Also verified: 3 ⊗ 3 has no singlet, and 3 ⊗ 3̄ has one.
  - **The stamp:** a neutral approval is stamped with the glyph of its colour order and the sign of ε. For example, red-green-blue gives `e` with sign +.
  - **Tests (`tests/qcd/confinement.js`):** 4 of 4 chains are classified as expected. The design document's own chain is neutral. An approval with no evidence is rejected for having no blue message, and the approval of an unrequested proposal for having no red one.

## 12. v1.4 additions (2026-12-07, PROPOSED)

- **V024 Scoped delegation (MACI v0.4).** A DELEGATE MUST carry a machine-readable `meta.scope`, with `roles` (the message roles the grant covers) and/or `targets` (message ids). A message falls inside the scope only if its role is listed and every one of its refs leads back to a listed target. Authority from a grant applies only inside its scope.
  - This closes the hole measured in v1.2. A grant scoped to "run benchmarks only" (`targets: [bench]`) can no longer approve "drop the users table".
  - Tests: 13 of 13 attacks are now refused. The two new ones are the scope overreach and a delegation whose scope is free text only. Control: a properly scoped delegation followed by an approval is accepted.
- **Gluons (measurement only).** A ref edge between two coloured messages carries a colour pair: quark (x) antiquark = 3 ⊗ 3̄, which splits as 8 + 1 (Casimir eigenvalues 3 ×8 and 0 ×1, from `tests/qcd/su3.py`). `qcd.gluons()` lists every edge's pair. An edge between two different colours is pure octet: colour is handed over.
- **V025 Antiquarks (SHOULD, lint).** A QUESTION is an open anti-colour until a later non-question message references it. An answered question is a meson: colour-neutral, since 3 ⊗ 3̄ holds one singlet. A DECISION SHOULD NOT close a chain that still holds an unanswered QUESTION.
  - V023 cannot see this: a chain with an unanswered question can still contain red, green and blue (tests/qcd/gluons.js).

## 13. v2.1 additions (2026-12-08)

- **Second reference implementation.** `tools/maci_ref.py` implements MACI v0.2–v0.5 in Python, next to the author's `maci.py`.
  - It scores 26/26 on the hand-written MACI sheet, the same as the JavaScript checker.
  - The two RFC 8785 implementations produce identical canonical bytes for all 59 messages in the corpus.
  - Two independent implementations that agree on a shared corpus is what standards bodies look for before a standard advances.
- **Holographic copy (PROPOSED, informative).** `tools/holo.py` cuts a sealed version into 9 shards with an MDS erasure code (Reed-Solomon, via zfec). Any 3 shards rebuild every file byte for byte, and the rebuilt manifest reproduces the digest that the TSAs timestamped. Each shard carries the whole's fingerprint, so any single shard can say which sealed version it belongs to.
  - **Tests (`tests/holo_test.py`), all exhaustive:**
    - all 84 three-shard subsets rebuild the whole;
    - all 36 two-shard subsets fail, as they must;
    - a corrupted shard is detected by its own hash and skipped;
    - a corrupted shard plus two good ones is refused rather than rebuilt wrong.
  - **Word flag:** an optical hologram degrades gradually: a smaller piece gives a blurrier whole. An erasure code has a hard threshold: any 3 shards give the exact whole, and 2 give nothing. "Holographic" is kept as the name; the accepted term is a **(3, 9) MDS erasure code**.

## 14. v2.2: the other "holographic": HRR (2026-12-08, informative; closes R24)

`tools/hrr.py` folds a whole MACI conversation into one fixed-size vector using Holographic Reduced Representations (Plate, 1995):

    trace = Σ_i P_i ⊛ (ROLE ⊛ role_i + FROM ⊛ from_i + REF ⊛ Σ_j ID_j)

Here ⊛ is circular convolution. The keys P, ROLE, FROM and REF are unitary vectors, so unbinding is exact; fillers and ref targets are random vectors. A query unbinds the position and the slot, then cleans up against the known vocabulary.

**Measurements (`tests/hrr_test.py`, results in `tests/hrr_results.json`):**
- **Capacity:** d=1024 holds 16 messages at 99.4% and d=2048 holds 32 at 97.8%. Accuracy falls as a conversation outgrows the vector.
- **Graceful degradation, the property optical holograms have:** with part of the vector erased, accuracy is 98.4% at 25%, 93.1% at 50% and 53.1% at 90%, with no cliff. Compare §13's MDS copy, which is exact up to 6 lost shards and gives nothing at 7.
- **Known-bad:** a query about a position that was never written must come back "unknown". The threshold was set on training conversations and scored on fresh ones: 98.8% of such queries were rejected, and 96.9% of real queries were kept.
- **Exact decode:** the design document's 4-message chain decodes exactly: every role, every sender and every ref.

Two failed first attempts are kept in the graveyard: tombstones 003 (random keys) and 004 (a check on one slot only).

**What HRR is for here:** a compact, noise-tolerant summary of a conversation that an agent can query. It is not a proof: the signed messages remain the record, and an HRR trace is a lossy index over them.

## 15. v2.3 (2026-12-08)

- **Binding an HRR trace to its record (closes R25).** A signed MACI EVIDENCE message carries `meta: {record_sha256, trace_sha256, d, seed}`. To verify one:
  1. the evidence passes the MACI v0.5 rules (signature, key, authority);
  2. the trace file hashes to `trace_sha256`;
  3. the record hashes (RFC 8785) to `record_sha256`;
  4. the trace's answers about every message agree with the record.

  **Tests** (`tests/hrr_bind_test.py`): 5 of 5 behave as expected.
  - The control passes.
  - A swapped trace is caught by its hash.
  - The evidence presented with another conversation, and an edited signed hash, are both caught by the signature.
  - A forged trace re-signed by a real key holder is caught by step 4, because the trace calls the DECISION a COMMAND.
- **Bitcoin anchoring verified (R20, part done).** Three of the five OpenTimestamps proofs are complete: block 979215, mined 2026-12-08 00:08 UTC. `tests/ots_verify.py` follows each proof to the committed value and compares it with that block's merkle root from a public block explorer, so no Bitcoin node is needed. All 3 match, and a flipped byte breaks the proof (known-bad). The two newest proofs are still pending.
  - *Limit:* the block data comes from one explorer (blockstream.info). A Bitcoin node or a second explorer removes that single point of trust.
- **Shard pruning (closes R26).** `holo.py encode` now keeps only the newest shard set in the working tree. Older sets stay in git history, which also keeps the repository from growing about 1.8 MB with every seal.

## 16. v2.4 (2026-12-08)

- **HACI v0.2 in Python (closes R8).** `tools/haci2.py` builds on markdown-it-py, the Python port of the parser `tools/haci2.js` uses. Paragraph lines use the author's own `haci.py` rules, and v0.1 documents go to `haci.py` unchanged.
  - It scores 18/18 on the HACI conformance sheet.
  - Against the JavaScript implementation it gives identical output on all 98 repository documents (forced to v0.2) and on 300 fuzzed documents. That took one fix: Python stripped every trailing newline from an unclosed code block, where JavaScript strips only one. 296/300 before the fix, 300/300 after.
  - HACI and MACI now each have two independent implementations, in JavaScript and Python, that agree on a shared conformance sheet.
- **Bitcoin proofs checked against two explorers (closes R27).** `tests/ots_verify.py` now requires blockstream.info and mempool.space to agree on the block hash and merkle root before it compares the proof. They agree for block 979215.
