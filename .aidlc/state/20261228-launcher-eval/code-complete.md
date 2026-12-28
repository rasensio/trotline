# Code complete: stop the server launcher from running shell code in USER

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `bin/sec-tools-server.sh` (new function `account_home`, which replaces the `eval` and both fallbacks), `tools/src/__tests__/start-server.test.ts` (12 new tests) | AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 |

The function was the one in `design.md`, word for word. Review later changed both, see `code-review.md`. No existing test changed.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`. No separate agent reviewed the task.

## What was checked

- **Build and tests on macOS** (Node 24.15.0, `/bin/bash`): `npm run clean`, `npm run build` and `npm test` pass: 17 test files, 455 tests.
- **Build and tests on Linux** (`node:22` container, Node 22.24.0, as the user `node`): the same 455 tests pass. This covers the `getent` lookup.
- **Before the change,** six new tests failed on macOS: AC-1, the three shell code values of AC-2, `<name>/..` and `Shared`. The AC-3, AC-5 and AC-6 tests passed, so they describe what worked before.

**The launcher was also broken on purpose,** in temporary copies:

| Breakage | Result |
|---|---|
| The wrong field read from `getent` (Linux) | the AC-3, AC-5 and AC-6 tests fail |
| The wrong field read from `id -P` (macOS) | the AC-3, AC-5 and AC-6 tests fail |
| The check that refuses numbers removed (macOS) | the AC-2 test for a numeric user ID fails |
| The `eval` put back (macOS) | the AC-1 test and four AC-2 tests fail |

## Not checked yet

- **Alpine Linux.** The design tried this lookup there. The finished launcher and the tests did not run on it.
- **A real host that omits `HOME`.** The tests start the launcher with a reduced environment instead.
- **The refusal of a leading `-`.** The test for `-x` also passed before the change, and that check was not removed on purpose to see a test fail.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
