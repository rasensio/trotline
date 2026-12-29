# Code review: no test with a shorter time limit than the common one

**Result:** the change is ready for a pull request. The reviewer found nothing critical or major, and four minor points. All four are fixed, and no question to a person is open.

- **Reviewed:** `git diff main...f7c1e6c`, the whole change, tests, docs and records included. After it, only the records of the review itself changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. The last one confirmed every fix and found nothing new. It reads and does not run the tests. The checks below were run for it.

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

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 (what was checked) |
| Adversarial | 0 | 0 | 4 resolved | 2 (what was checked) |
| Project rules | 0 | 0 | 0 | 3 (what was checked) |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | AGENTS.md promises a failure that the check gives only for the forms it can read | adversarial | resolved (1e1868a) |
| F3 | The AC-5 test pins values that this change never touches, against the intent of AC-4 | adversarial | resolved (1e1868a) |
| F4 | No findings — project rules | project rules | info |
| F5 | No findings — compliance | compliance | info |
| F6 | No findings — security, second pass | security | info |
| F7 | F2 and F3 are confirmed against 1e1868a | adversarial | info |
| F8 | The knowledge entry of the check still has the wide claim that F2 corrected | adversarial | resolved (899b71c) |
| F9 | Two records cite `code-review.md` for the runs after the fix, and that file does not exist yet | adversarial | resolved (dd4a6ce) |
| F10 | No findings — project rules, second pass | project rules | info |
| F11 | No findings — compliance, second pass | compliance | info |
| F12 | No findings — security, third pass | security | info |
| F13 | F2, F3, F8 and F9 are confirmed, and nothing new was found | adversarial | info |
| F14 | No findings — project rules, third pass | project rules | info |
| F15 | No findings — compliance, third pass | compliance | info |
