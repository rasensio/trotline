# Test results: no test with a shorter time limit than the common one

Tested on 2026-12-29. All acceptance criteria pass. No fault was found.

## Plan

1. Build and run all tests on macOS with Node 24, and on Linux with Node 22.
2. Plant a test file with a short limit and run `npm test`, as a developer would.
3. Try ways to write a limit that the planted cases did not have.
4. Compare the test names with those before the change.

## Results

| Run | Result |
|---|---|
| `npm run build`, `npm test`, macOS, Node 24.15 | 78 files, 2,746 tests passed |
| The same, Linux (`node:22` image), Node 22.24 | 2,736 passed, 7 skipped, of the 2,743 tests before the three added here |
| Build and `time-limits.test.ts` with the added tests, Linux | passed |
| `npm audit` | no advisories; the packages did not change |

The 7 skipped tests are not from this change. Six make a file unreadable, which has no effect for the root user of the container, and one is for macOS only.

**Planted file.** A file with `beforeAll(() => {}, 10_000)` and `it("planted", () => {}, SHORT_MS)`, where `SHORT_MS` is 30,000, made `npm test` fail. It named lines 3 and 4, with the hook limit and the test limit. The file was removed.

**Other ways to write a limit.** `shortLimits` reported each of these: `describe.each` and `describe.skip.each`, `test.describe`, `test.beforeAll`, `beforeEach` of an extended test, hooks and `vi.setConfig` through `import * as`, `vi.setConfig` with a constant, an exported constant, a constant declared after its use, a number with `as number`, `it.sequential.fails` and `it.runIf(...).each`. It did not report -1, which is no limit. It did not report a limit that comes from `...` of another object, which `code-complete.md` already names.

**Time.** The test of the repository took about 1 second, at a load of about 30. The limit is 5 seconds. An idle machine was not available.

## Coverage

All tests named here are in `tools/src/__tests__/time-limits.test.ts`.

| Criterion | Shown by |
|---|---|
| AC-1 | the table of ways, each with a number and a constant; other forms of constants; other import names; several limits in two files; the planted file above |
| AC-2 | the test of the repository; the test of a pattern that finds no file |
| AC-3 | the table "nothing is reported for"; a function that is not from Vitest |
| AC-4 | equal, longer and 0 limits; other common limits |
| AC-5 | the comparison below |

**AC-5.** `vitest list` of `9cccfc9` and of this branch has every earlier test. Two names contain the folder of the checkout, so they differ only there. The diff of the two older test files removes limits and one constant, and nothing else. `RUN_LIMIT_MS` in `start-server.test.ts` is still 60,000. The change does not touch `vitest.config.ts` or `tools/run-limit.mjs`, so the common limits and the limit of the whole run keep their values.

## Added in this phase

- A test that the common limit and the limit of the whole run keep their values (AC-5). The review took it out again, see below.
- Two rows in the table of ways: `describe.each` and `beforeEach` of an extended test.

## Changed in review

The runs above are from the testing phase. The review then replaced one test (code-review F3). It had fixed the values of the common limits, so a wanted change of them would have failed it. In its place, the check itself now fails when `vitest.config.ts` gives no `testTimeout` or `hookTimeout` above 0, and two tests show it. Both fail on the code before that fix. The number of tests is now 2,747. `code-review.md` names the runs after this change.

## Not covered

The checks on GitHub have not run, because there is no pull request yet.

The instance drew no architecture diagram, so no system diagram changed.
