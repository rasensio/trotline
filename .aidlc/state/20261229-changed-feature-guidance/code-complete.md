# Code complete: extend the removal guidance to features that change

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `.aidlc/guidance/removing-a-feature.md`, `tools/src/__tests__/guidance.test.ts` | AC-1 to AC-7 |

The page is the text in `design.md`, word for word. It has 49 lines and 403 words.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`. No separate agent reviewed the task.

## What was checked

- **Before the page changed,** the five checks for AC-1 to AC-4 failed and the other eight passed, as `design.md` expected.
- **Build and tests:** `npm run build` and `npm test` pass on macOS with Node 24.15.0: 58 test files, 2220 tests.
- **The index (AC-5):** `git diff main -- .aidlc/guidance/index.yaml` prints nothing.
- **The knowledge entries** that describe the page were read again against the new text. They are still true, so none changed.

**The checks were also made to fail afterwards,** one breakage at a time, and each was undone:

| Breakage | What fails |
|---|---|
| "replaced" removed from the description | AC-1, front matter |
| "replaced" removed from the opening | AC-1, opening |
| The criterion sentence asks only for the names | AC-2 |
| The sentence on shared text removed | AC-3 |
| "how the feature worked before" removed from step 2 | AC-4 |
| The `name` field changed | AC-5, front matter |
| `on_demand: true` removed from the index entry | AC-5, index |
| The page made 51 lines long | AC-6 |
| The page made 451 words long | AC-6 |
| The instruction to list the sources of generated files removed | AC-7, for that instruction |

The other four AC-7 instructions were not removed one by one. They use the same check.

## Not checked yet

- **Linux with Node 22.** The tests ran on macOS only.

## For the reviewer

- **The checks compare exact phrases.** Rewording one fails its test even when the meaning is the same. `design.md` accepts this.
- **Existing tests were changed on purpose.** T1 asks for it. The front matter check expects the new description, and now also that nothing follows it on the line. The others only gained a tag for this instance.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
