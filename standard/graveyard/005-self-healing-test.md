# 005 · The test that repaired what it was meant to catch

- **WHAT IT WAS:** `tests/mutate.js` ended by writing `registry/HEAD` from the registry's last entry.
- **KILLED BY:** the known-bad control for the new pre-push hook (2026-12-08). The control overwrote HEAD with zeros, and `npm test` still exited 0.
- **CAUSE:** a checking step was also a writing step. Every test run quietly rebuilt the published HEAD, so a tampered HEAD could never fail, which undid R5.
- **REPLACED BY:** `mutate.js` now only reads HEAD. It fails if the published file differs from the last entry, or if any mutation is missed. Only `tools/append.js` writes HEAD.
- **WHY IT'S KEPT:** a passing suite is evidence only if every test can fail. This one couldn't fail on the thing it existed to protect.
