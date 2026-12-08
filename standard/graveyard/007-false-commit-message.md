# 007 · A commit message that claimed shards which didn't exist

- **WHAT IT WAS:** commit d58e9b1 ("R39: seal 20261208T133232Z…") says "holo shards 3-of-9". When it was pushed, no shards existed for that seal.
- **KILLED BY:** reading the command output after the push (2026-12-08). Caught by a person, not a control.
- **CAUSE:** `holo.py encode` was called with the wrong argument (a date instead of the manifest path) and crashed. The next line in the same shell command was joined with `;`, so the commit and push went ahead. The pre-push hook ran the suite, and `holo_test` passed against the older shard set, so nothing flagged the missing shards. The message described what was intended, not what happened.
- **REPLACED BY:** the commit after d58e9b1 adds the real shards. `tools/seal.sh` now builds shards as part of every seal, so a seal can't exist without them. Shell steps are joined with `&&` only.
- **WHY IT'S KEPT:** pushed history can't be edited without rewriting it, so the false line stays in the log. This tombstone is where the log is corrected.

**Addendum (same day, append-only):**
- Commit 51cc5f4 says "shards 2, 5 and 9 alone rebuild". Those positions count from 1. The files are numbered from 0, and the shards used were **shard-1, shard-4 and shard-8**.
- R40 closes the gap that let d58e9b1 through: `tests/holo_test.py` now requires a shard set for the newest seal. Run on the d58e9b1 tree, the new test fails with "newest shard set is 20261208T005845Z". Now a control catches this, not a person.
