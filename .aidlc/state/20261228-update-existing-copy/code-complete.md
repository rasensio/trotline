# Code complete: tell people with an existing copy to rebuild it

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `README.md` (new section "Update an existing copy"), `tools/src/__tests__/guides.test.ts` (one new group with two tests) | AC-1, AC-2, AC-3, AC-4 |

The section and the tests are the ones in `design.md`, word for word. The existing check for live AWS wording did not change.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`. No separate agent reviewed the task.

## What was checked

- **Build and tests:** `npm run clean`, `npm run build` and `npm test` pass on macOS with Node 24.15.0: 12 test files, 209 tests.
- **Before the section was added,** both new tests failed.
- **After a rebuild,** starting the server with `SEC_BACKEND=aws` stops with the message that live AWS access was removed.

**The checks were also made to fail,** and every breakage was undone:

| Breakage | Result |
|---|---|
| "Set SEC_BACKEND=aws for live AWS." added at the end of `README.md` | the existing check fails for that guide (AC-4) |
| The same sentence added to `docs/ARCHITECTURE.md` | the existing check fails for that guide (AC-4) |
| `npm run clean` and `npm run build` swapped | the AC-1 test fails |
| The warning that an old copy can still reach the account removed | the AC-2 test fails |

## Not checked yet

- **Linux with Node 22.** The tests ran on macOS only.
- **A real old copy.** Nobody followed the steps on a copy built before the removal. That the old build connects to AWS comes from reading its code.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
