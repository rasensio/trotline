# Code review: no test with a shorter time limit than the common one

**Result:** the change is ready for a pull request. The reviewer found nothing critical or major, and four minor points. All four are fixed, and no question to a person is open.

- **Reviewed:** `git diff main...HEAD`, the whole change, tests, docs and records included.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **The check now fails when `vitest.config.ts` gives no common limit.** Before, a missing `testTimeout` or `hookTimeout` would have made every file pass (F3).
- **A test that fixed the values of the common limits is gone,** so a wanted change of them does not fail here (F3).
- **`AGENTS.md`, `code-complete.md` and the knowledge entry say which limits are found:** a number, or a constant of the same file (F2, F8).

## Checks on the final code

Run on `899b71c`, on macOS with Node 24.15. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | passes |
| `npx tsc --noEmit` | passes |
| `npm test` | 78 files, 2,747 of 2,747 tests pass |
| `npm audit` | 0 vulnerabilities |

- **The code and tests are the same as in `1e1868a`,** where these four checks gave the same results.
- **Linux with Node 22** was run in the testing phase, not after the fixes. "Build and test" on the pull request runs it.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

