# Design: no test with a shorter time limit than the common one

Source: `requirements.md`. Only tests, one shared test file and `AGENTS.md` change. The server does not change.

## Overview

1. **A new check reads the syntax of every test file** with the TypeScript compiler, finds each limit of a test, group or setup function, and compares it with `vitest.config.ts`. (AC-1, AC-3, AC-4)
2. **A new test runs the check** on the test files of the repository and on planted text. (AC-1 to AC-4)
3. **The limits in two test files are removed.** (AC-2, AC-5)

## Existing code this builds on

| Need | Existing code | Use |
|---|---|---|
| Common limits and the list of test files | `testTimeout`, `hookTimeout` and `include` in `vitest.config.ts` | read, not changed |
| Loading that configuration in a test | `load` in `tools/src/__tests__/run-tests.test.ts`, by path, because the Docker build compiles the tests without it | same way |
| Reading a file by its path from the root | `read` in `tools/src/__tests__/imports.ts` | used |
| Reading TypeScript syntax | the `typescript` package, already a development dependency and imported by `okta-normalizer.test.ts` | used |
| Finding limits | no existing seam: nothing reads the arguments of a test | new |

## What was tried

A trial of the check, outside the repository, on 2026-12-29 with TypeScript 5.7.3 and Node 24:

- In the 77 test files it reported exactly `start-server.test.ts:516` and `workflow-safeguards.test.ts:126`.
- It reported all 31 planted short limits, and none of 19 planted texts that must pass.
- Reading and checking the 77 files took 1.2 to 1.5 seconds at a load of about 35.
- The source of Vitest 4.1.12 (`@vitest/runner`, `withTimeout`) treats 0, a negative number and `Infinity` as no limit. It accepts a number after the function of a `describe` too.

## Components

### `tools/src/__tests__/time-limits.ts` (new, shared; AC-1 to AC-4)

```ts
export interface CommonLimits { testTimeout: number; hookTimeout: number }

/** The test files that the patterns of vitest.config.ts name. Fails when a pattern finds none. */
export function testFiles(include: string[]): string[];

/** Each limit below the common one, as "file:line: 30000 ms is below the testTimeout of 120000 ms". */
export function shortLimits(files: Map<string, string>, common: CommonLimits): string[];
```

`testFiles` uses `globSync` of `node:fs` from the root of the repository. `shortLimits` gets paths and texts, so planted text needs no file on disk.

How `shortLimits` works:

1. It makes one TypeScript program from the texts, without libraries and without following imports. Nothing is run. The type checker is used only to find what a name refers to, so an inner constant with the same name is told apart from an outer one.
2. For each call, it follows the called expression to its first name: through `.only`, `.each(...)`, `` .each`...` ``, `.skipIf(...)` and constants such as `const mine = it.extend(...)`. The call counts only when that name is imported from `vitest`, also under another name or through `import * as`. This keeps out other functions and text in strings.
3. It takes the limit from the place below:

| First name | Limit | Compared with |
|---|---|---|
| `it`, `test`, `describe`, `suite` | from the second argument on: a number, or `timeout` in an object | `testTimeout` |
| `beforeAll`, `beforeEach`, `afterAll`, `afterEach`, also as `it.beforeEach` | the second argument | `hookTimeout` |
| `vi` or `vitest`, with `setConfig` | `testTimeout` and `hookTimeout` in the object | the one with the same name |

   Calls of `each`, `for`, `extend`, `skipIf` and `runIf` themselves are passed over: their arguments are data, not limits.
4. A limit is a number, a `const` of the same file, a property of such a constant, or `+`, `-`, `*` and `/` of these. The options object may be a constant too. Anything else cannot be read and is not reported, as the requirements allow.
5. It reports a limit that is above 0 and below the common one, once for each place. The line is that of the number or name given as the limit.

`vi.waitFor` and `spawnSync` never match step 2 and 3, so AC-3 needs no list of exceptions.

### `tools/src/__tests__/time-limits.test.ts` (new)

| Test | Shows |
|---|---|
| The repository | `shortLimits` of `testFiles(config.test.include)` with `config.test` is empty (AC-2) |
| No files | `testFiles` fails for a pattern that finds nothing (AC-2) |
| Planted short limits, a table | each row of the table in the requirements, with a number and with a constant, is reported with its file and line. Includes `it.each`, `it.only`, `describe`, an imported name under another name, and a constant hidden by an inner one (AC-1) |
| Several limits in one file | each is reported with its own line (AC-1) |
| Planted text that passes, a table | the limit of a started program, `vi.waitFor` inside a test, a test in a string, and data of `it.each` (AC-3); equal, longer and 0 (AC-4) |
| Another common limit | the same text is reported or not when `testTimeout` or `hookTimeout` differs, each on its own (AC-4) |

The planted text stands in strings, so the check of the repository does not report it.

### Changed files

- `start-server.test.ts`: `LISTING_LIMIT_MS` with its comment and three uses, and the `30_000` at line 516, are removed. `RUN_LIMIT_MS` stays. (AC-2, AC-5)
- `workflow-safeguards.test.ts`: the `60_000` at line 126 is removed. (AC-2)
- `AGENTS.md`, "Build and test": one sentence says that a test or its setup gets no shorter limit of its own, and that `npm test` fails for one.

## Data flow

`vitest.config.ts` gives the patterns and common limits → `testFiles` lists the paths → `read` gives the texts → `shortLimits` returns the messages → the test expects an empty list, so a failure prints each file and line. Nothing is stored.

## Decisions

1. **Read the syntax, not search the text.** A regular expression cannot tell a limit of a test from one of a program, or planted text from code. It would need a list of exceptions.
2. **Read the files, not ask Vitest while it runs.** A setup file or reporter sees the final limit of a test, but not the line of a number or the limits of all setup functions. It also misses tests that are skipped or not selected.
3. **A test, not a lint rule.** The repository has no linter, and one would be a new dependency.
4. **The type checker finds names.** Searching for `const NAME =` would be shorter, but takes the wrong constant when two have the same name. The cost is included in the time above.

None is project-wide: no dependency or service is added, and each can be undone in one commit.

## Non-functional requirements

- **Performance:** about 1.5 seconds in one test file, which runs beside the others. The limit is 5 seconds.
- **Compatibility:** `globSync` is in Node 22. Before Node 22.17 it prints a warning that it is experimental, which does not fail the run. No new package.
- **Security:** the check reads files of the repository and runs none of their code. No sign-in, secret, connection or infrastructure is involved, so no security confirmation is needed.
- **Accessibility:** no user interface. The message is plain text.

## Risks

| Risk | What limits it |
|---|---|
| A later version of Vitest takes a limit in a new way. | Accepted by the roadmap item. A new way is one more row in the check. |
| Limits given to `onTestFinished`, `onTestFailed`, `aroundEach` or `aroundAll` are not reported. | The requirements define a setup function as the four others. No test file gives a limit to one of these today. |
| A helper that is not a test file sets a limit. | The requirements cover test files. No helper sets one today. |
| A new version of TypeScript changes the calls that the check uses. | The planted cases fail, so the check cannot go silent. |

## Acceptance criteria

| Criterion | Where |
|---|---|
| AC-1 | `shortLimits`; planted short limits |
| AC-2 | the two changed test files; `testFiles`; the test of the repository |
| AC-3 | steps 2 and 3 of `shortLimits`; planted text that passes |
| AC-4 | step 5 of `shortLimits`; planted text that passes; another common limit |
| AC-5 | only limits are removed; the list of test names is compared with `9cccfc9` |

## Open decisions

Nothing open
