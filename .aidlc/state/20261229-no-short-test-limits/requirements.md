# Requirements: no test with a shorter time limit than the common one

Source: `roadmap-item.md`.

This change does two things:

1. `npm test` fails when a test, or its setup, has a shorter time limit than the common one, and names the place.
2. The two short limits that are left are removed.

The **common limit** is `testTimeout` for tests and `hookTimeout` for setup functions, both in `vitest.config.ts`. A **setup function** is one given to `beforeAll`, `beforeEach`, `afterAll` or `afterEach`.

## What happens today

Read and run in this branch at `9cccfc9`, on 2026-12-29.

- **The common limit is 2 minutes**, for tests and for setup (`vitest.config.ts:10-11`).
- **Two tests have a shorter limit**, as the item says: 30 seconds at `tools/src/__tests__/start-server.test.ts:516`, and 60 seconds at `tools/src/__tests__/workflow-safeguards.test.ts:126`. A search of the syntax of all 134 TypeScript files in `tools/` and `evaluation/` found no other. No setup function has a limit of its own, and nothing calls `vi.setConfig`.
- **Three places give the common limit again**, through the constant `LISTING_LIMIT_MS` of 120,000 (`start-server.test.ts:403`, used at `:458`, `:472` and `:482`).
- **Nothing reports a short limit.** `AGENTS.md:22` says that a test may take 2 minutes, but no test checks it.
- **Vitest 4.1.12 takes a limit in more ways than the two places use.** In a trial, each of these stopped a slow test or setup function: a number after the function, `{ timeout: ... }` before the function, the same option on a `describe` around the test, and `vi.setConfig({ testTimeout: ... })`. A limit of 0 turned the limit off.

## User stories

- As a maintainer, I want a short limit to be reported when it is written, so that a failed test means a fault in the code and not a busy computer.
- As an agent that builds a roadmap item, I want `npm test` to name the file and line of a short limit, so that I can remove it before a review.

## Acceptance criteria

- AC-1: IF a test, a group of tests (`describe`) or a setup function in a test file that `npm test` runs has a limit below the common one, THEN `npm test` SHALL fail and name the file and line of each such limit. This holds for a limit written as a number or as a constant from the same file, and for each way in the table below. A test shows it with planted text for each row, and for both a number and a constant.
- AC-2: `start-server.test.ts` and `workflow-safeguards.test.ts` give no test a limit of its own. The two short limits are gone, and so is `LISTING_LIMIT_MS`, which repeats the common limit. The check of AC-1 finds nothing in the test files of the repository, and fails if it found no test files to read.
- AC-3: The check does not report a limit that is not the limit of a test or its setup: the limit of a program that a test starts, such as `RUN_LIMIT_MS`, a limit inside `vi.waitFor`, or a limit in text that a test writes to a file, as in `run-tests.test.ts`. A test shows each case.
- AC-4: The check does not report a limit equal to the common one, a longer one, or 0. It compares with the values in `vitest.config.ts`, so a change there needs no change in the check. A test shows this with a different common limit.

| Way to give a limit | Compared with |
|---|---|
| A number after the function of a test, including `it.each` and similar forms | `testTimeout` |
| `{ timeout: ... }` on a test or on a `describe` | `testTimeout` |
| A number after a setup function | `hookTimeout` |
| `vi.setConfig({ testTimeout: ... })` | `testTimeout` |
| `vi.setConfig({ hookTimeout: ... })` | `hookTimeout` |

### Unchanged behaviour

- AC-5: No test is removed or skipped, and each still checks the same thing. The common limits, the limit of the whole run and `RUN_LIMIT_MS` in `start-server.test.ts` keep their values.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-4 |
| AC-2 | AC-2 |
| AC-3 | AC-3 |
| Out of scope | AC-5 |

## Decisions

- **All the ways above count, not only a number after the function.** See entry 2 in `unattended-stops.md`.
- **`LISTING_LIMIT_MS` is removed too.** See entry 3.

How the check reads the files is left to the design.

## Non-functional requirements

- **Performance:** the check adds no more than 5 seconds to `npm test` on an idle machine.
- **Compatibility:** macOS, and Linux with Node 22. No new package is needed.
- **Security:** the check only reads files of the repository. It handles no secrets and opens no connection.
- **Accessibility:** no user interface changes.

## Out of scope

- Changing the common limit, the limit of the whole run, or what a test checks.
- A limit that cannot be read in the same file, such as an imported constant or the result of a function.
- Tests that compare the time that passed with a fixed number. `AGENTS.md` covers them.

## Risks

- **The check reports a limit that a test needs.** AC-3 and AC-4 name the known cases, and each has a test.
- **The check misses a limit written in another way.** The item accepts this. AC-1 covers every way that the trial found, and the limits that cannot be read are listed as out of scope.
- **The check passes because it reads nothing.** AC-2 makes it fail when it finds no test files, and AC-1 has planted cases.

## Open decisions

Nothing open

## Spec delta

### MODIFIED continuous-checks: Fail for the code, not for the load
Base: d8e5b9bc

`npm test` gives the same result on a busy computer as on an idle one: its time limits leave room for other work that uses the processor. It fails when a test or its setup has a shorter limit than the common one in `vitest.config.ts`, written as a number or as a constant from the same file, and names the file and line. A test that never ends still fails the run within 8 minutes, whether it waits or loops, and no process is left behind. The tests of the search for secrets fail when its time grows with the square of the length of the text.
