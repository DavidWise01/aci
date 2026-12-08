# 006 · The semicolon that hid eight steps

- **WHAT IT WAS:** the `npm test` script joined its steps with `&&`, except for one `;` after the MACI probe.
- **KILLED BY:** reading the script while tracing tombstone 005 (2026-12-08). This was caught by reading, not by a control.
- **CAUSE:** with `a && b ; c`, the exit code is c's. If any of the first eight steps failed (run.js, mutate.js, the HACI diffs, conformance, schema, probe), `npm test` would still pass as long as the later steps did.
- **REPLACED BY:** `&&` throughout. The probe exits 0, so the `;` was never needed.
- **WHY IT'S KEPT:** one character turned eight tests into decoration.
