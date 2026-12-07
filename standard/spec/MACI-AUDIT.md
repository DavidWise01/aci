# MACI v0.1 Audit and v0.2 Proposal

**Date:** 2026-12-07 · **Audited:** `../maci/maci-design.haci` (the design) and `../maci/maci.py` (the proof of concept), both run unchanged.
**Probe:** `tests/maci/probe.py` (checks maci.py) · **Fix:** `tools/maci.js` (MACI v0.2, PROPOSED) · **Fix test:** `tests/maci/fixed.js`

## Result

| | maci.py (v0.1) | tools/maci.js (v0.2 proposed) |
|---|---|---|
| requirements enforced | **5 / 16** | **16 / 16** |
| control: a legitimate approval and delegation are still accepted | n/a | yes |

The 11 failures fall into two kinds. In the first, the design states a rule and the code doesn't enforce it. In the second, the design itself allows the problem.

### Stated rules not enforced (implementation gaps)

1. **Rule 3:** an approval must reference a PROPOSAL or QUESTION. maci.py accepts an approval that references only EVIDENCE.
2. **Rule 6:** timestamps must be ISO 8601. maci.py never checks them, and accepts `"yesterday-ish"`.
3. **`.maci` files:** maci.py has no loader, so a stored or received `.maci` file is never validated. Only messages built inside the same Python process are checked.

### Holes in the design (authority)

4. **COMMAND with no authority field defaults to sovereign.** Any agent gets the top authority by leaving the field out.
5. **An observer can approve.** The design calls an observer "read-only", but DECISION has no authority check.
6. **An advisory agent can DELEGATE.** It hands out authority it doesn't hold.
7. **A delegated agent can grant sovereign.** That's escalation.
8. **Two contradicting decisions on one proposal are both accepted.** The audit trail then holds an approval and a rejection, and neither supersedes the other.

### Holes in the design (conversion to HACI)

9. **An observer's DECISION becomes a `!` line in HACI.** That line is HUMAN, the top authority, after conversion. The design says decisions render as `! APPROVED`.
10. **A PROPOSAL whose text starts with `!`** converts to a HACI human command.
11. **EVIDENCE containing a newline then `!`** converts to evidence followed by a human command.

Items 9–11 are **authority laundering**: converting to HACI produces more human authority than the MACI stream contained.

## MACI v0.2: proposed rules (BCP 14 wording)

V001–V008 are kept as in maci.py. Added:

- **V009** An approving DECISION MUST reference at least one PROPOSAL or QUESTION.
- **V010** `ts` MUST be an RFC 3339 timestamp (the internet profile of ISO 8601).
- **V011** `authority` MUST be present. There are no defaults.
- **V012** COMMAND, DECISION and DELEGATE MUST carry authority `delegated` or `sovereign`.
- **V013** A DELEGATE MUST NOT grant (`meta.grant`) more authority than its sender holds.
- **V014** A message that already has a decision MUST NOT receive a contradicting one, unless a `superseded` DECISION is sent first.
- **V015** `content` of any non-CODE message MUST be a single line.
- **V016** A `.maci` file MUST be a JSON array. A reader MUST validate every message in order. `load()` does this.
- **Conversion:** only COMMAND, DECISION and DELEGATE (already gated by V012) may become `!` lines. Every other role is rendered with a lowercase prefix (`proposal (id, from): …`), so it cannot be read as a human command.

## What v0.2 still does not fix

- **Authority is still self-asserted.** v0.2 checks that the claims are consistent, not that they are true: an agent can still write `"authority":"sovereign"`. Making the claim true needs each message signed and bound to an identity, for example Ed25519 signatures carried in a JWS or COSE envelope. That is also MACI's missing external anchoring (Core principle 5), and the next design step.
- **No canonical serialization.** Two encoders can produce different bytes for the same message. Adopting JSON Canonicalization Scheme (RFC 8785) would close this, and it is needed before signatures can work.

---

## MACI v0.3: signed messages (PROPOSED, 2026-12-07)

This closes "authority is self-asserted" and the missing external anchoring (Core principle 5) left open by v0.2.

- **Canonical form.** Messages are signed over their RFC 8785 (JCS) canonical JSON. `tools/jcs.js` matches the RFC's sample vector, and gives output identical to the `canonicalize` reference package on 2,000 of 2,000 random objects.
- **Signature (V017).** Each message MUST carry `sig`: a detached JWS (RFC 7515, Appendix F) using `alg: EdDSA` with Ed25519 (RFC 8037). The signature covers every field except `sig`.
- **Keyring (V018).** A keyring maps each key id to a holder `id`, a public key (`x`, base64url) and the holder's maximum authority. The keyring is anchored the same way the registry is: its SHA-256 over the canonical form is published.
- **V019** `from` MUST be the holder of the signing key.
- **V020** Every message MUST carry `conv`, the conversation id, inside the signed body. A signed message replayed into another conversation is refused.
- **V021** Claimed `authority` MUST NOT exceed the sender's effective authority: its keyring maximum, raised only by valid signed DELEGATE grants addressed to it.
- **V022** A DELEGATE MUST name `meta.to` and `meta.grant`. V013 still applies: the grant MUST NOT exceed the delegator's effective authority.

**Tests** (`tests/sig/attacks.js`): all 11 attacks are refused. They cover an unsigned message, a self-claimed sovereign, a spoofed `from`, content edited after signing, authority raised after signing, a foreign key, an unknown key id, a cross-conversation replay, an observer approving, self-delegation and re-delegation escalation. Control: a signed human-to-orchestrator delegation followed by an approval is accepted.

**Still open, measured, not fixed:**
- **Delegation scope is free text.** A grant scoped "run benchmarks only" was used to approve "drop the users table", and it was accepted. Scope needs a machine-readable form, for example a list of allowed roles and target ids, checked at decision time.
- **No key rotation or revocation.** Changing keys today means publishing a new keyring anchor.
- **Timestamps are the sender's claim.** Nothing proves when a message was signed.

---

## MACI v0.5: key lifecycle (PROPOSED, 2026-12-07)

Keys change through signed **KEYRING** messages written into the conversation itself. The order of the stream decides when a change takes effect, not a claimed time, so a stolen key cannot backdate its way around a revocation. KEYRING is a new role, added by accretion.

- **V026** A KEYRING message MUST be signed by a key whose holder has sovereign authority. A new key MUST NOT be given more authority than its signer holds.
- **V027** A signature from a revoked key MUST be refused from the revocation onward. Revocation is not retroactive: messages accepted before it stand.
- **V028** The operations are `add {kid, id, max, x}`, `revoke {kid}` and `rotate {kid, newKid, x}`. A rotation keeps the holder and its authority level.
- **V029** On compromise, `revoke {kid, compromisedAfter: <message id>}` marks that key's signatures after the named message as VOID. Every message whose reference chain reaches a VOID message is TAINTED and needs a fresh approval.
- **V030** The last sovereign key MUST NOT be revoked, which prevents locking every authorised person out.

**Tests** (`tests/sig/keys.js`): 14 of 14 checks behave as expected.
- Rotation: the new key works and the old key is refused.
- Revocation: messages signed before it stand, and the revoked key cannot re-add itself.
- An advisory agent cannot revoke the human's key, and the last sovereign key cannot be revoked.
- An added key works.
- Compromise: the thief's proposal is VOID, and the human's approval of it is TAINTED. The honest approval stays clean.

**Still open:** revocation is per conversation. A key revoked in one conversation still verifies in another until a shared, append-only keyring log is published, anchored the way `registry/HEAD` is (R13).

---

## MACI v0.6: one shared key log (PROPOSED, 2026-12-07; closes R13)

- **The log.** There is one append-only key log for every conversation. Entry 0 is the genesis key set. Each later entry is a signed KEYRING operation, linked to the entry before it by the SHA-256 `prev` field, the same way the registry is. The log's HEAD MUST be published outside the repository, as R10 requires.
- **Replay.** A verifier replays the whole log before it checks any message. Each entry is held to V017 (the signature verifies), V026 (only a sovereign key may change keys), V027 (a revoked key signs nothing), V028 (the operation is well formed) and V030 (the last sovereign key stays). An edited or forged entry stops the replay.
- **V032.** Each message MUST carry `keylog`, the log HEAD its signer saw, and that HEAD MUST be a real head of the log.
- **V033 (fail closed).** A key revoked anywhere in the log is refused for every new message in every conversation, whatever HEAD the message claims.

**Tests** (`tests/sig/keylog.js`): 12 of 12 behave as expected.
- After one revocation in the log, both conversations refuse the revoked key. That includes a conversation that never saw a KEYRING message.
- Claiming the old HEAD does not help, and a made-up HEAD is refused.
- A rotation in the log works in every conversation.
- Four attacks on the log itself are rejected: a forged entry, an edited entry, a revoked agent writing an entry, and a lock-out.

**Still open (measured):** voiding messages after a compromise, across conversations, relies on the HEAD that a message *claims*. A message that claims a HEAD from after the compromise is voided. A thief who claims the HEAD from before the compromise is not. Only trusted time (R7) closes this.

---

## MACI v0.7: trusted timestamps (PROPOSED, 2026-12-07; closes R7)

- **V034** A message MAY carry `tst`, an RFC 3161 TimeStampResp (DER, base64). The token covers the SHA-256 of the message's canonical body, meaning every field except `sig` and `tst`. The TSA's CA certificate MUST be pinned, for example in the key-log genesis.
- **V035** When a key is revoked as compromised at time T, a signature from that key counts only if a valid token from the pinned TSA proves the message existed before T. Otherwise it is VOID, and that includes having no token at all (fail-closed). Messages that depend on a VOID message are TAINTED, as under V029.
- **This closes the v0.6 backdating gap.** A message's claimed key-log head no longer decides anything after a compromise; the TSA's time does.

**Tests** (`tests/sig/timestamps.js`): 5 of 5 cases behave as expected, against a local OpenSSL TSA. The honest message stamped before the compromise is kept. Each of these is voided:
- the thief backdating the key-log head (the v0.6 gap);
- a thief copying an honest token onto a new message;
- a token from a TSA that isn't pinned;
- a message with no token.

Control: the token is a real granted RFC 3161 TimeStampResp, using SHA-256, that OpenSSL can print.

**Limits that remain:**
- **The test TSA is local.** A deployment MUST pin an external TSA that the author trusts (R15).
- **The TSA becomes a trust anchor.** If the TSA is compromised, it can issue false times.
- **The compromise time T is the revoker's judgment.** Setting T too late keeps the thief's earliest messages.
- **Precision is one second.** That is the accuracy the TSA declares.

---

## MACI conformance corpus (2026-12-07; closes R14)

`tests/conformance/maci.json` holds 26 examples in the same corpus format as HACI's:
- 13 unsigned cases (v0.2 rules);
- 11 signed cases (v0.3–v0.5: signatures, replay, scope, rotation, lock-out);
- 2 colour-confinement cases (V023).

Every expected outcome was written by hand from the rules in this document, not copied from an implementation.

**Fixed test keys.** Signed cases use test-only keys, each derived as `sha256("ACI-TEST-ONLY:" + name)`. Ed25519 signing is deterministic, so every signature in the corpus can be reproduced by any implementation.

**Running it.** `node tests/conformance/run_maci.js [adapter]` runs the corpus. An adapter supplies `open(mode, keyring)`, which returns an object with `add(msg) -> [errors]`, and may supply `confinement()`. An implementation that does not support a mode skips those cases and says so.

**Results.**
- Reference implementation: 26/26.
- Control (the original `maci.py`, through `tests/conformance/maci_py_adapter.js`): 6/13 on the unsigned cases, so the corpus does tell a v0.1 implementation from a v0.2 one.
