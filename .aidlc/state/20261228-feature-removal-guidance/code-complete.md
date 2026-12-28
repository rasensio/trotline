# Code complete: guidance for removing a feature

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `.aidlc/guidance/removing-a-feature.md` (new), `.aidlc/guidance/index.yaml` (one entry added), `tools/src/__tests__/guidance.test.ts` (new) | AC-1, AC-2, AC-3, AC-4 |

The guidance text and the index entry are the ones in `design.md`, word for word. The file has 45 lines and 325 words.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`. No separate agent reviewed the task.

## What was checked

- **Build and tests:** `npm run build` and `npm test` pass on macOS with Node 24.15.0: 13 test files, 216 tests.
- **Before the guidance was added,** all 9 new tests failed.
- **The other index entries (AC-2):** `git diff` shows three added lines in `index.yaml` and no other change.

**The new checks were also made to fail afterwards,** and every breakage was undone:

| Breakage | Result |
|---|---|
| The instruction to list the sources of generated files removed | AC-1 fails for that instruction |
| An example path changed to a file that does not exist | AC-1 fails |
| `on_demand: true` removed from the new entry | AC-2 fails |
| The entry listed twice | AC-2 fails |
| The file made 51 lines long | AC-3 fails |
| The file made 451 words long | AC-3 fails |
| "Read when…" removed from the description | AC-4 fails |

The other four AC-1 instructions were not removed one by one. They use the same check.

## Not checked yet

- **Linux with Node 22.** The tests ran on macOS only.

## For the reviewer

- **The AC-1 test checks exact phrases.** Rewording one of them fails the test even when the meaning is the same. `design.md` accepts this.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
