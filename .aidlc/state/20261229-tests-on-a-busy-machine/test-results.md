# Test results: tests that fail for the code, not for the load

All five acceptance criteria are met on macOS. Linux with Node 22 has not been run yet.

Tested on 2026-12-29, on the laptop with 12 cores, macOS and Node 24.15.0.

## Test plan

| Criterion | How it was checked |
|---|---|
| AC-1 | Five full runs of `npm test` in a row under load |
| AC-2 | `run-tests.test.ts` with short limits, and one run with the real limits |
| AC-3 | `search-growth.test.ts`, and a slow search added to a copy of the code |
| AC-4 | The list of test names compared with `0f959d2` |
| AC-5 | A new test with a passing and a failing test, `ci-workflow.test.ts`, and the diff |

One test was added in this phase (commit `8671b9d`): a run through `tools/run-tests.mjs` passes when its test passes and fails when its test fails. Before, only a test that ran out of time showed the second.

## Results

- **Build:** `npm run build` and `tsc --noEmit` pass.
- **Tests:** 2,495 passed, 0 failed, in 69 files.
- **Dependencies:** `npm audit` reports no advisories. No package was added.

### AC-1: five runs under load

The command was `npm test`, without options, on `8671b9d`. Beside it ran 36 processes that only used the processor. The load is the average of the last minute.

| Run | Load at start | Load at end | Passed | Failed | Time |
|---|---|---|---|---|---|
| 1 | 72 | 107 | 2,495 | 0 | 48 s |
| 2 | 107 | 166 | 2,495 | 0 | 45 s |
| 3 | 166 | 215 | 2,495 | 0 | 47 s |
| 4 | 215 | 223 | 2,495 | 0 | 46 s |
| 5 | 223 | 234 | 2,495 | 0 | 48 s |

The load was far higher than 36 processes explain. What else added to it was not looked into.

### AC-2: a run with the real limits

In a copy outside the repository, one test that loops and one that waits were added, each starting another program. `npm test` ran without any setting.

- The waiting test failed at 120 seconds.
- The run ended by itself after 421 seconds with exit code 1, and said that the time limit of the whole run (420 seconds) was reached.
- The two test processes and the two programs were gone.

### AC-3: a slow search

In a copy outside the repository, a search with quadratic growth was added to `hideInText` and `hideInJson`. All 76 tests that search a planted text failed: 69 in `hide-text.test.ts` and 7 in `hide-json.test.ts`.

### AC-4: the same tests

All 2,485 tests of `0f959d2` are still listed under the same names, once the folder of the checkout is taken out of two names that contain it. Ten are new. No test is skipped, and no stored result, sample or fixture changed.

### AC-5: one command

`package.json` runs `node tools/run-tests.mjs`, and `.github/workflows/ci.yml` did not change. A failed test and a run without test files both end with exit code 1.

## Security

The new script takes three inputs. Its arguments go to Vitest as a list without a shell. `TEST_RUN_LIMIT_MS` can shorten the limit of the run. `TEST_RUN_DEPTH`, which the script sets itself for runs inside other runs, can shorten the pause before a run is stopped by force. Tests show that a wrong value of either, and a longer limit, is ignored.

## Findings

Testing found no fault. The review found faults in how runs inside other runs were stopped, and they are fixed. Three limits of the solution are worth knowing:

- **A quadratic search that stays under 320 ms at the full length passes the check.** Shorter times are too noisy for a ratio. The check that it replaces allowed 2 seconds.
- **The looping test in `run-tests.test.ts` needs Vitest to start within 15 seconds.** It did in every run here. The other tests of the script had the same limit until the review (F2).
- **A run inside another one must stop its processes within its margin.** That is half the pause of the run around it: 2.5 seconds inside `npm test`, and 1.25 seconds one level deeper, which the tests reach. If a machine is too busy for that, processes of the inner run can stay.

## Not checked

- **Linux with Node 22.** "Build and test" on the pull request will show it.
- **Speed on an idle machine** was not measured again, because the machine was not idle. `code-complete.md` has the comparison from implementation.

## After the review

Commits `6883aac` and `0c83a55` changed `tools/run-tests.mjs`, `tools/run-limit.mjs` and two test files, and added three tests. So the checks were repeated on `0c83a55`, on the same laptop and day. Commit `746e53f` then added one more test and changed a comment in `tools/run-limit.mjs`.

- **Build, `tsc --noEmit` and `npm audit`:** pass, on `746e53f` too.
- **`npm test` on `746e53f`:** one full run, 2,499 passed, 0 failed, in 69 files.
- **AC-1:** five full runs of `npm test` in a row passed on `0c83a55`. Beside them ran 36 processes that only used the processor, other work on the laptop, and for part of the time the tests of a trial merge with `main`. The five runs on `6883aac` passed too.

| Run | Load at start | Load at end | Passed | Failed | Time |
|---|---|---|---|---|---|
| 1 | 39 | 147 | 2,498 | 0 | 55 s |
| 2 | 147 | 195 | 2,498 | 0 | 46 s |
| 3 | 195 | 214 | 2,498 | 0 | 46 s |
| 4 | 214 | 258 | 2,498 | 0 | 45 s |
| 5 | 258 | 295 | 2,498 | 0 | 47 s |

- **AC-2:** a run that a test started inside another run is now stopped completely, after Ctrl-C and when its test fails. Before the fixes, the test for Ctrl-C failed in 2 of 3 runs and the test for a failed test in its only run. Both left processes behind.
- **AC-3:** with the limit of 2 seconds taken out of `search-growth.ts`, the new test for it fails.
- **AC-4:** no test was removed or skipped. Fourteen are new since `0f959d2`.

Two checks were not repeated:

- **The run with the real limits.** The limits did not change, but the way a run is stopped did. The tests show that with shorter limits.
- **The trial with a slow search.** The check itself did not change.

## Coverage

```ac-coverage
AC-1: five runs under load, table above
AC-2: run-tests.test.ts, and the run with the real limits above
AC-3: search-growth.test.ts, and the slow search above
AC-4: comparison of test names with 0f959d2 above
AC-5: run-tests.test.ts "the result of a run", ci-workflow.test.ts, and the diff
```
