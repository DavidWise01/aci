# Tombstone 003: HRR with random keys, positions reused as ref targets

- **WHAT IT WAS:** the first version of `tools/hrr.py`. It used Gaussian random vectors for every key (positions, ROLE, FROM, REF) and Plate's approximate inverse for unbinding, and it reused the position vectors as the targets of refs.
- **KILLED BY:** its own test (`tests/hrr_test.py`), so a control caught it. A 4-message chain did not decode exactly: non-ref positions scored 0.16–0.25, as high as the real refs. At d=1024 with 16 messages, accuracy was 96.9%, below the bar of 99% set before the run.
- **CAUSE:** each approximate inverse adds noise, and unbinding twice doubles it. Reusing position vectors as ref targets also created structured crosstalk: a position key bound with its own inverse looks like a ref target.
- **REPLACED BY:** unitary keys (every Fourier magnitude is 1, so the inverse is exact) and separate ID vectors for ref targets. Results: refs at about 0.28 against noise of at most 0.07; 99.4% accuracy at d=1024 with 16 messages.
- **WHY IT'S KEPT:** it is the textbook mistake. Plate himself recommends unitary vectors for keys.
