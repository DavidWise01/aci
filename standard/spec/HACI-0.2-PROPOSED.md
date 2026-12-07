# HACI v0.2: Proposed Revision

**Status:** PROPOSED, 2026-12-07. Not adopted until the author accepts it, so the registry still lists HACI 0.1.
**Revises:** `../haci/haci-spec.haci` (HACI v0.1). Everything v0.1 says stays true unless this document changes it.
**Requirement words:** MUST, SHOULD and MAY are used as defined in BCP 14 (RFC 2119 and RFC 8174), and only when written in capitals.

## 1. Why a revision

In v0.1 each line is classified on its own, but Markdown groups lines into blocks. In 7 known cases the role the parser assigns differs from what a reader of the rendered document sees (ACI-CORE §9, F8). In 4 of them a human command carries authority while it is displayed as code, or not displayed at all. v0.2 removes the gap by assigning roles on top of a CommonMark block parse.

## 2. Names (alignment)

- **Member name:** HACI, *Human Artfully Crafted Intelligence* (the `[ROLE]+ACI` pattern of the namespace).
- **Format name:** *Human-AI Collaborative Interchange*, describing what a `.haci` file is.
- The two names are not in conflict: one names the family member, the other names the file format it defines.

## 3. Encoding, file and media type

- A HACI document MUST be UTF-8. Line endings MAY be LF, CRLF or a lone CR. All three MUST be read as one line break, which is also what the v0.1 reference parser does.
- File extension: `.haci`.
- Media type: `text/markdown; charset=UTF-8; variant=HACI`. This uses the Markdown media type of RFC 7763. Registering `HACI` as a Markdown variant (RFC 7764) is a recommended next step.

## 4. Version selection

- The first non-blank line `<!-- HACI v0.2 -->` selects v0.2. Any other first line selects v0.1, so every existing document keeps its meaning.
- A v0.2 implementation MUST also implement v0.1 for documents that select it.

## 5. Role assignment (v0.2)

1. Parse the document as CommonMark 0.31.
2. Then assign roles block by block:

| CommonMark block | role |
|---|---|
| fenced code block, indented code block | `CODE`, or `EVIDENCE` when it sits inside a block quote |
| HTML block (including multi-line comments) | `META` |
| ATX or setext heading | `HEADING` |
| thematic break | no block |
| any line of a paragraph inside a block quote, lazy continuation lines included | `EVIDENCE` |
| any other line of a paragraph, including one inside a list item (with the list marker removed) | v0.1 line rules 1, 2, 6 and 7: `!`, `?`, case, no letters |

- A line that starts with `!` or `?` and becomes `EVIDENCE` under these rules MUST produce a warning. A command never gains authority from text that is displayed as quoted.
- **Security property:** a line gets `HUMAN` or `HUMAN_QUESTION` only when a CommonMark reader displays it as ordinary paragraph or list text.

## 6. Conformance

- `tests/conformance/haci.json` lists the required behaviour as 18 input → roles examples. An implementation conforms when it passes all of them.
- The reference implementation `tools/haci2.js` passes 18 of 18.
- Control: the v0.1 parser, labelled as v0.2, passes only 9 of 18, so the corpus does tell the two apart.

## 7. Migration

All 98 HACI-family documents in this repository were read under both versions: 825 blocks in total. One block changes role, at line 8 of `haci git hook/orders.haci`. That line is a `!` order written directly under a `>` evidence line, so Markdown already displays it inside the quote. Under v0.2 it becomes `EVIDENCE` and a warning is raised. To keep it as an order, put a blank line above it.

## 8. External anchoring (Core principle 5)

A v0.2 document's anchor is SHA-256 over its bytes after line endings are normalized to LF. An ACI registry or other outside record MAY publish this anchor. This closes finding F7.
