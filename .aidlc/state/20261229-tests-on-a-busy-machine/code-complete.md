# Code complete: tests that fail for the code, not for the load

`npm test` passed five times in a row on a very busy laptop, and a test that never ends now fails the run by itself.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `tools/run-tests.mjs`, `tools/run-limit.mjs`, `run-tests.test.ts` (all new), `package.json`, `ci-workflow.test.ts` | AC-2, AC-5 |
| T2 | `vitest.config.ts`; limits removed from eight test files; `RUN_LIMIT_MS` in `start-server.test.ts` | AC-1, AC-2 |
| T3 | `search-growth.ts`, `search-growth.test.ts` (both new), `hide-text.test.ts`, `hide-json.test.ts` | AC-1, AC-3, AC-4 |
| T4 | `AGENTS.md` | none; it documents the change |
| T5 | the record below | AC-1, AC-4, AC-5 |

The server did not change, and there is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Five full runs under load (AC-1)

On 2026-12-29, on the laptop with 12 cores, macOS and Node 24.15.0. The command was `npm test`, without options. Beside it ran 36 processes that only used the processor. The load is the average of the last minute.

| Run | Load at start | Load at end | Passed | Failed | Time |
|---|---|---|---|---|---|
| 1 | 33 | 94 | 2,493 | 0 | 47 s |
| 2 | 94 | 150 | 2,493 | 0 | 47 s |
| 3 | 150 | 201 | 2,493 | 0 | 64 s |
| 4 | 201 | 222 | 2,493 | 0 | 48 s |
| 5 | 222 | 220 | 2,493 | 0 | 47 s |

No test failed, so there are no names to list. The slowest run used 64 seconds of the 7 minutes.

The load rose far above what 36 processes alone explain. What else added to it was not looked into.

## Other checks

- **Speed without the added load:** `0f959d2` took 27 and 14 seconds, and this branch 19 and 15, in turns. The first run of each was slower. The machine was not fully idle: its load average was 8 to 26 at the start of these runs.
- **Same tests (AC-4):** all 2,485 tests of `0f959d2` are still there under the same names, in 67 files. Eight are new, in two files. No stored result, sample or fixture changed.
- **A slow search is noticed (AC-3):** in a copy outside the repository, a search with quadratic growth was added to `hideInText` and `hideInJson`. 72 tests failed, in both files. That search was slow only for long runs of a backslash, `a` or `[`, so four planted texts did not slow it down. Testing repeated this with a search that is slow for every text, and all 76 failed. The search in this branch passes.
- **A run that hangs (AC-2):** `run-tests.test.ts` runs the real script on a looping and a waiting test, and stops one as Ctrl-C does. No process was left.
- **Build:** passes, also with only the folders that the Docker image copies, without `vitest.config.ts`.

## Differences from the design

- **The script waits for every process of the run**, not only for Vitest, before it uses SIGKILL. See entry 8 in `unattended-stops.md`.
- **The limits are in a file of their own**, `tools/run-limit.mjs`, so that a test can read them without starting a run.
- **Two tests more than planned:** stopping the script with Ctrl-C, and a search that is slow only at the full length.

## What to know when reviewing

- **`run-tests.test.ts` takes 15 seconds**, because its looping test must reach the limit of the run. It runs beside the other files. On a machine so busy that Vitest needs longer than that to start, this one test would fail. The other tests of the script have 100 seconds since the review (F2).
- **The real limits of 2 and 7 minutes were not waited for.** The tests use shorter ones, and check the numbers.
- **The texts of the two search files are now made for three lengths.** At the full length they are the same as before.

## Not checked yet

- **Linux with Node 22.** Only macOS was used. "Build and test" on the pull request will show it.

## Cross-check

`aidlc cross-check` found one gap before the first task: T4 cites no criterion. It is documentation, and no criterion asks for it.

## Dead code

None found that was there before.
