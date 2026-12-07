# Tombstone 001: shallow canonical JSON

- **WHAT IT WAS:** `canon = o => JSON.stringify(o, Object.keys(o).sort())`, used to hash registry entries for the R3 chain.
- **KILLED BY:** review during the build, not a test. A person caught it; no control did. Confirmed afterwards: two entries that differ only inside `core` produced the same string, `{"core":{},"name":"Z"}`.
- **CAUSE:** when `JSON.stringify` gets an array of keys as its second argument, it applies that list as a filter at every depth. Nested keys that aren't also top-level keys are silently dropped.
- **REPLACED BY:** a recursive canonical form that sorts keys at every depth. The known-bad vector `tests/bad/edited_nested.json` now must fail on R3.
- **WHY IT'S KEPT:** it looked correct, passed all ten earlier tests, and would have let anyone forge a member's Core declarations without breaking the chain.
