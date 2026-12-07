# Tombstone 002: HACI draft reconstruction

- **WHAT IT WAS:** `spec/HACI-DRAFT.md` and its parser, written from the two-line summary of HACI in the namespace disclosure because the real HACI spec was not in hand.
- **KILLED BY:** the real spec (`haci/haci-spec.haci`) and the reference parser (`haci/haci.py`), found in the author's repository. A person found them; no control did.
- **CAUSE:** the draft guessed. Checked against the real spec, the guesses scored:
  - case convention (capital = documentation, small = AI): **right**
  - version header: **wrong** (the real one is `<!-- HACI v0.1 -->`)
  - a line with no letters is an error: **wrong** (the real rule: it is DOCUMENTATION)
  - rule order (`#` and `>` before `!`): **wrong** (the real order: `!`, `?`, `>`, fence, `#`)
  - roles: missed HUMAN_QUESTION, AI_QUESTION and META, and the `?!` / `!?` forms
  - lint rule L3 (a command inside evidence): **not in the spec**. Kept as finding F8, because it describes real Markdown behaviour.
- **REPLACED BY:** `tools/haci.js`, an exact port of `haci.py`. It is identical on 98 repository documents and 300 fuzzed documents (`tests/haci_diff.js`).
- **WHY IT'S KEPT:** it shows how far a reconstruction from a summary gets (1 of 4 rules right). That is the reason the conformance target is the reference parser and not a description of it.

---

# HACI — Draft Reconstruction (non-normative)

**Status:** reconstruction, v0.1-r. I built this only from the summary of HACI given in the ACI namespace disclosure (§2.2), because the HACI companion publication and `haci.py` were not available.
**Where the companion spec disagrees with this draft, the companion spec wins.** Every guess is marked **[GUESS]**.

## 1. Units and roles

A HACI document is UTF-8 text with LF line endings, read in a single pass, one line at a time (O(n)). A *unit* is one non-blank line, or one whole fenced code block. Blank lines separate units and are not units themselves.

Each unit gets exactly one role. The first rule that matches decides it:

| # | line begins with (after up to 3 spaces) | role       | carries   |
|---|-----------------------------------------|------------|-----------|
| 1 | a code fence (```` ``` ````, or `~~~`), up to its closing fence | `CODE`     | —         |
| 2 | `#`                                     | `HEADING`  | —         |
| 3 | `>`                                     | `EVIDENCE` | evidence  |
| 4 | `!`                                     | `COMMAND`  | intent (human) |
| 5 | `?`                                     | `QUESTION` | intent    |
| 6 | otherwise, the first alphabetic character is uppercase | `DOC` **[GUESS: uppercase = Documentation]** | — |
| 7 | otherwise, the first alphabetic character is lowercase | `AI`  **[GUESS: lowercase = AI]** | — |
| 8 | otherwise (the line has no letters)     | error L4   | —         |

"Alphabetic" means a character in Unicode category L. A character that has no case (for example CJK) counts as uppercase **[GUESS]**.

## 2. Version header **[GUESS]**

The first unit MUST be the HTML comment `<!-- haci: 0.1 -->`. It is valid Markdown and invisible when rendered. It is the version header and has no role.

## 3. Lint errors

| code | meaning |
|------|---------|
| L1 | the version header is missing |
| L2 | a code fence is never closed |
| L3 | a `!` or `?` line is inside an evidence block (intent mixed into evidence) |
| L4 | a line has no alphabetic character, so the case convention cannot attribute it |

## 4. Core declarations (ACI Core §4)

- **determinism:** `parse(bytes)` is a pure function; parsing twice gives identical JSON.
- **attribution:** the roles CODE, HEADING, EVIDENCE, COMMAND, QUESTION, DOC and AI; the first matching rule gives each unit exactly one role.
- **intentEvidence:** intent = {COMMAND, QUESTION}; evidence = {EVIDENCE}; the two sets are disjoint, and L3 enforces it.
- **compat:** HACI is a CommonMark profile. Under markdown-it, `>` units render as blockquotes, `#` units as headings and fences as code blocks.
- **anchor:** the SHA-256 of the document's bytes after converting CRLF to LF.
