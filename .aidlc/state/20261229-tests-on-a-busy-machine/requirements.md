# Requirements: tests that fail for the code, not for the load

Source: `roadmap-item.md`.

This change does two things:

1. `npm test` passes on correct code while other work uses the processor.
2. `npm test` still fails when a test hangs or when the search for secrets becomes very slow.

**Load average** is the number of processes that use or wait for the processor. The laptop has 12 cores, so at 30 about 18 of them wait.

## What happens today

Read and run in this branch at `0f959d2`, on 2026-12-29.

- **The default limit is 5 seconds for each test**, as the item says: `vitest.config.ts` sets none.
- **The tests that the item names in `reference-results.test.ts` and `answer-size.test.ts` already have 30 seconds** (`evaluation/__tests__/reference-results.test.ts:203`, `tools/src/__tests__/answer-size.test.ts:120`). So has one test in `evaluation/__tests__/large-bundle.test.ts:71`. `20261227-compact-results` changed them after the item was written. No full runs under load are recorded since then with the names of all failures.
- **Other tests can still run out of time.** One full run at a load of 11 to 18 passed, with 2,485 tests in 67 files, in 22 seconds. Its slowest test took 5.4 seconds. Several tests with the default limit took 1 to 1.5 seconds, for example in `before-compact-results.test.ts` and `before-neutral-names.test.ts`. They fail when the load makes them four to five times slower.
- **Two files measure the time that passed themselves**, and not only the one that the item names. Both allow 2 seconds: `tools/src/__tests__/hide-json.test.ts:138` and `tools/src/__tests__/hide-text.test.ts:115`. A longer Vitest limit changes neither.
- **A test that waits for ever fails** after 5 seconds, and the run ends with exit code 1.
- **A test that loops for ever without waiting does not fail.** The limit of Vitest cannot interrupt it. In a trial, the run had not ended after 60 seconds and was stopped from outside, and the looping process went on until it was stopped by hand. On GitHub, the 10-minute limit of the job would end it (`.github/workflows/ci.yml`). On a laptop, nothing would.
- **On GitHub, the steps before `npm test` took about 11 seconds**, and `npm test` 63 seconds, in run 52553233436.

## User stories

- As a maintainer, I want a failed test to mean a fault in the code, so that I look into it and do not just run it again.
- As an agent that builds a roadmap item, I want `npm test` to give the same result while other items are built, so that I do not spend a phase on failures that are not mine.
- As a maintainer, I want a test that hangs to fail by itself, so that a generous limit does not hide it.

## Acceptance criteria

- AC-1: Five full runs of `npm test` in a row, without extra options and at a load average of at least 30 on the laptop, have no failure caused by a time limit. This covers the limits of tests, of their setup, of the programs that tests start, and those that a test measures itself. The record gives for each run the load at its start and end, the number of tests that passed and failed, the names of failed tests, and how long it took.
- AC-2: IF a test never ends, THEN `npm test` SHALL end by itself with a failure within 8 minutes, and say that a time limit was reached. This holds for a test that waits for ever and for one that loops for ever without waiting. No process of the run is left behind. A test shows both cases, with shorter limits if the real ones would make `npm test` slow.
- AC-3: IF the search for secrets becomes very slow for the text that `hide-json.test.ts` or `hide-text.test.ts` plants, THEN the check in that file SHALL fail, also on an idle machine. Very slow means that the time grows with the square of the length of the text. A test shows that the check fails for such a search and passes for the real one.

### Unchanged behaviour

- AC-4: No test is removed or skipped, and no stored result changes. Each of the 2,485 tests of `0f959d2` still runs and checks the same thing. Only how a test limits or measures time may change.
- AC-5: `npm test` stays one command without options, and `.github/workflows/ci.yml` does not change. The run still fails when a test fails and when no test file is found.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 |
| AC-2 | AC-2 |
| AC-3 | AC-3 |
| AC-4 | AC-4 |
| Out of scope: changing what CI runs | AC-5 |

## Decisions

- **A looping test counts as a test that never ends.** See entry 2 in `unattended-stops.md`.
- **`hide-text.test.ts` is held to the same rule as `hide-json.test.ts`.** See entry 3.
- **8 minutes, not 10.** See entry 4.

How time is limited or measured is left to the design.

## Non-functional requirements

- **Performance:** on an idle machine, `npm test` takes no more than 10 seconds longer than before. The design does not reach AC-1 by running the tests one after another if that breaks this.
- **Compatibility:** macOS, and Linux with Node 22. No new package is needed.
- **Security:** AC-3 keeps the protection against text that is planted to make the search slow. The change handles no secrets and opens no connection.
- **Accessibility:** no user interface changes.

## Out of scope

- Making the server or its tools faster.
- The targets of `npm run benchmark`.
- Changing what CI runs, and running tests on another computer (`20261229-home-server-test-runners`).

## Risks

- **A generous limit hides a test that has become slow.** AC-2 bounds a hang and AC-3 the search for secrets. Another test that becomes slower, but ends, is not reported. The item accepts this: `npm run benchmark` measures the speed of the server.
- **The limit of a whole run stops a correct run on a very busy machine.** AC-1 is measured with that limit in place, and its record shows how much time was left.
- **The load changes during the five runs.** AC-1 asks for the load at the start and end of each. A run that starts or ends below 30 does not count.

## Open decisions

Nothing open

## Spec delta

### ADDED continuous-checks: Fail for the code, not for the load

`npm test` gives the same result on a busy computer as on an idle one: its time limits leave room for other work that uses the processor. A test that never ends still fails the run within 8 minutes, whether it waits or loops, and no process is left behind. The tests of the search for secrets fail when its time grows with the square of the length of the text.
