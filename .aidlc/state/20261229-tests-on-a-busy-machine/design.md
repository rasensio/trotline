# Design: tests that fail for the code, not for the load

Source: `requirements.md`. The change touches the tests and how they are started. The server does not change.

## Overview

Three parts, each for one kind of limit:

1. **The limit of one test** becomes 2 minutes, set once in `vitest.config.ts`. (AC-1)
2. **A limit for the whole run** is new. `npm test` starts Vitest through a small script, which ends the run after 7 minutes and stops every process of it. (AC-2)
3. **The search for secrets** is judged by how its time grows with the length of the text, in processor time and not in time that passed. (AC-1, AC-3)

## Existing code this builds on

| Need | Existing code | Use |
|---|---|---|
| Limits of tests and setup | `vitest.config.ts`, which sets none | extended |
| Limits in single files | `answer-size`, `paging`, `offline`, `start-server`, `ci-workflow`, `large-bundle`, `reference-results` and `before-neutral-names` tests | removed where the common limit is as long or longer |
| Limit of a started program | `RUN_LIMIT_MS` in `tools/src/__tests__/start-server.test.ts:16` | raised |
| Start of the tests | `"test": "vitest run"` in `package.json` | now starts the script |
| Time of the search | `hide-json.test.ts:134-140` and `hide-text.test.ts:112-116`, the same check twice | replaced by one shared check |
| End of a run that hangs | no existing seam: Vitest cannot stop a looping test, and only the CI job has a limit | new script |

## What was tried

On the laptop with 12 cores, on 2026-12-29. The scripts were trials and are not part of the change.

- **A full run with 2-minute limits passed at a load of 36 at the start and 73 at the end**: 2,485 tests in 67 files, in 51 seconds. The slowest test took 7.3 seconds, and five took more than 5 seconds. Those five have longer limits of their own today.
- **The whole-run limit ended a looping test** 6.0 seconds after the start, with a limit of 6 seconds and exit code 1. A waiting test failed at its own limit. In both cases the test had started another program, and neither process was left.
- **The search grows in step with the text.** All 217 texts of the two files were searched at 62,500 and at 1,000,000 characters, 16 times as long. The full length took at most 147 ms of processor time on the idle machine and 213 ms at a load of about 36, where up to 663 ms passed. For short times the ratio is noisy, up to 98, so the check needs a lowest time (see below).
- **A search with quadratic growth stands out.** `/a+b/` on a text of only `a` took 6.6 ms for 3,906 characters and 1,462 ms for 62,500: 222 times as long.

## Components

### `vitest.config.ts` (extended; AC-1, AC-2)

- `testTimeout: 120_000` and `hookTimeout: 120_000`.
- `pool: "forks"`. This is the default of Vitest 4 already. It is written down because the processor time of a test file can only be measured when the file has its own process.

The limits in single files that are 120 seconds or less are removed, so there is one number to change. `RUN_LIMIT_MS` becomes 60 seconds, which is still below the limit of a test.

### `tools/run-tests.mjs` (new; AC-2, AC-5)

`package.json`: `"test": "node tools/run-tests.mjs"`. The script is plain JavaScript, like `demo/*.mjs`, so it runs before anything is built.

What it does:

1. Starts `node node_modules/vitest/vitest.mjs run` with its own arguments added, in a new process group (`detached: true`). Output goes straight to the terminal. Standard input is closed.
2. After 7 minutes, prints to standard error that the time limit of the whole run was reached, and that `npm test -- --reporter=verbose` shows which file did not finish. Then it sends SIGTERM to the group, and SIGKILL 5 seconds later if Vitest has not ended. The exit code is 1.
3. When Vitest ends by itself, passes its exit code on. An end by a signal counts as 1.
4. When Vitest ends by itself, stops what is left of the group in the same way, so a program or an inner run that a failed test started does not stay. (Changed in review, F14.)
5. Passes SIGINT, SIGTERM and SIGHUP on to the group and sends SIGKILL after 5 seconds if a process is left, so Ctrl-C works. Tests start `npm test` inside `npm test`, and the inner script must clean up before the outer one stops it. So each inner run has half the pause of the run around it, in every case. The script counts the runs in `TEST_RUN_DEPTH`. (Changed in review, F4 and F13.)

A signal to a group with no running process gives `ESRCH`, or `EPERM` on macOS. Both mean there is nothing left to stop.

**Setting:** `TEST_RUN_LIMIT_MS`, a whole number of milliseconds above 0, shortens the limit. It is for the test of the script. A value that is not such a number, or is above 7 minutes, is ignored, so the setting cannot remove the limit. `TEST_RUN_DEPTH` is not for people: the script sets it for runs inside other runs (step 5). A value that is not a whole number counts as 0.

The longest possible run is 7 minutes and 5 seconds, below the 8 minutes of AC-2.

### `tools/src/__tests__/search-growth.ts` (new, shared; AC-1, AC-3)

```ts
/** Searches texts of growing length, fails when the time grows too fast, and returns the result for the full length. */
export function expectSteadySearch<T>(search: (text: string) => T, textOf: (length: number) => string, length?: number): T;
```

`length` is 1,000,000 by default. Time is processor time (`process.cpuUsage`, user and system).

1. Search `length / 256` three times and keep the shortest time.
2. Search `length / 16` once. Fail if it took more than 64 times as long as step 1.
3. Search `length / 16` twice more and keep the shortest of the three times.
4. Search `length`. Fail if it took more than 64 times as long as step 3, or more than 2 seconds.

- **Why 64:** each step is 16 times longer. Steady growth gives about 16 times the time and quadratic growth 256. 64 lies in the middle, a factor of 4 from both.
- **Lowest time:** a shorter time counts as 5 ms, so nothing below 320 ms fails. In the trial, the highest ratio with it was 11.
- **Why two steps:** a bad search fails after about 1.5 seconds instead of many minutes.
- **Why 2 seconds stay:** the titles of the tests promise it. As processor time it holds under load: the highest value was 213 ms.

`hide-json.test.ts` and `hide-text.test.ts` call this function. Their texts become functions of the length, and at the full length they are the same as today. The titles and all other checks stay.

### Tests

| Test | Shows |
|---|---|
| `run-tests.test.ts` (new) | A looping and a waiting test, each in a temporary folder with its own Vitest configuration, run through the real script at the same time. The run with the looping test has a limit of 15 seconds, and the waiting test one of 1 second. Both end with exit code 1 and name a time limit. The test process and a program it started are gone. (AC-2) |
| `run-tests.test.ts` | The limit of the whole run with its pause is below 8 minutes, the limit of one test is below that of the run, and a wrong or longer `TEST_RUN_LIMIT_MS` is ignored. (AC-2) |
| `run-tests.test.ts` | Stopping the script with Ctrl-C leaves no process, also when the test started a run of its own. Nor does a failed test that started one. (AC-2) |
| `search-growth.test.ts` (new) | The check fails for a search with quadratic growth, on a text of each of the two files, and passes for the real search. It also fails for a steady search that takes more than 2 seconds. (AC-3) |
| `ci-workflow.test.ts` (extended) | `passWithNoTests` is not in the script either. The existing test for "No test files found" now goes through the script. (AC-5) |

### Documents

`AGENTS.md`, "Build and test": a test may take 2 minutes and a run 7, and a new test does not compare the time that passed with a fixed number.

## Data flow

`npm test` → `run-tests.mjs` → Vitest → one process for each test file → programs that tests start. All but the first two belong to one process group. The exit code comes back the same way. Nothing is stored.

## Decisions

1. **A script around Vitest, not a timer inside it.** A timer in a Vitest reporter or setup file could not safely stop programs that tests started, and would be lost when someone chooses another reporter. `timeout` from the shell is missing on macOS. Raising only the Vitest limit does not stop a loop.
2. **2 minutes for each test.** This is 16 times the slowest test at a load of up to 73. 30 seconds would leave a factor of 4, and 60 seconds a factor of 8. A longer limit makes a hang slower to notice.
3. **7 minutes for the run.** This is 8 times the run under load, and leaves time below 8 minutes to stop everything.
4. **Growth in processor time, not a longer limit in seconds.** Time that passed depends on other work. Processor time does so far less, and the ratio removes the speed of the machine. Counting steps inside the search would need changes to the server.
5. **Tests still run at the same time.** One after another would break the performance requirement and is not needed.

Decisions 1 and 4 are in the decision register, as `whole-run-test-limit` and `secret-search-growth-check`. No dependency or service is added, and each decision can be undone in one commit.

## Non-functional requirements

- **Performance:** the script adds one Node.js start. The smaller searches add about a fifth to the time of the two search files. The new test of the script takes 15 seconds, beside the other files. The whole run is compared with `0f959d2` on the idle machine; if it takes more than 10 seconds longer, the 15 seconds are the first number to look at.
- **Compatibility:** process groups work on macOS and Linux. `process.cpuUsage` is in Node 22. No new package.
- **Security:** the script starts only Vitest from this repository, without a shell, and passes arguments as a list. No sign-in, secret, connection or infrastructure is involved, so no security confirmation is needed.
- **Accessibility:** no user interface. The message is plain text and does not depend on colour.

## Risks

| Risk | What limits it |
|---|---|
| Ctrl-\ ends the script without stopping Vitest, and Ctrl-Z pauses the script and its limit while Vitest goes on. This follows from the code and was not tried. | Accepted in review (F25): Ctrl-C stops the whole run. To change it, add SIGQUIT to the signals in `run-tests.mjs`. |
| Vitest has fixed limits of 60 and 90 seconds for starting and stopping a test process, which no setting changes. | The whole run took 51 seconds at a load of up to 73. The five runs of AC-1 would show it. |
| MCP requests in tests have a limit of 60 seconds from the SDK. | Whole tests with many requests took at most 7.3 seconds. |
| The script itself is stopped with SIGKILL, alone or with its process group, and the run goes on without a limit. A looping test then runs until someone stops it. Before this change, SIGKILL to the group of `npm test` ended Vitest too. | Accepted: nothing can catch SIGKILL. SIGTERM, SIGINT and SIGHUP stop the whole run, and the limit of each test still ends a waiting test. |
| The test of the script starts too slowly under load, so its looping test has not begun after 15 seconds. | A start takes about 1 second when idle. The five runs of AC-1 include this test. |

## Acceptance criteria

| Criterion | Where |
|---|---|
| AC-1 | `vitest.config.ts`, removed limits, `RUN_LIMIT_MS`, `search-growth.ts`; five recorded runs |
| AC-2 | `run-tests.mjs`, `run-tests.test.ts` |
| AC-3 | `search-growth.ts`, `search-growth.test.ts` |
| AC-4 | Same texts, titles and results; the list of test names is compared with `0f959d2` |
| AC-5 | `package.json`, `run-tests.mjs`, `ci-workflow.test.ts` |

## Open decisions

Nothing open
