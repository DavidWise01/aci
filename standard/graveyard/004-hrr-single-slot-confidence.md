# Tombstone 004: known-bad check on the role slot alone

- **WHAT IT WAS:** "unknown" was decided from the role slot's cleanup similarity alone.
- **KILLED BY:** its own test, a control. With the threshold set on training conversations, only 91.2% of queries about positions that were never written were rejected, against a bar of 95% set before the run.
- **CAUSE:** the maximum of 9 noise similarities sometimes rises as high as a real but weak signal.
- **REPLACED BY:** the minimum of the role-slot and sender-slot similarities, so both slots must answer. The threshold was set on training seed 1 and scored on a fresh seed (3), because seed 2 had already been spent on the failed version. Result: 98.8% of unwritten positions rejected and 96.9% of real ones kept.
- **WHY IT'S KEPT:** the fix was chosen after seeing the failure, which is why it was scored on data it had never seen.
