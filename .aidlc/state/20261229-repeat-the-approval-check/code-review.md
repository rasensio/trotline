# Code review: say how to check which tools Claude Code approves

**Result:** the first pass found nothing critical, one major point and five minor ones. The major point and four of the minor ones are fixed, and one minor point is accepted with its reason.

- **Reviewed:** `git diff main...HEAD`, the whole change, tests, docs and records included.
- **Reviewer:** `aidlc-reviewer` in a fresh context, on `claude-fable-5-2`. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **The guide says how to read two results it left open:** a call that failed without a denied permission, and more than one call (F2).
- **The guide says to remove the copy before an image build or a commit** (F4).
- **The test also guards the lines of the check that the result depends on, the need for a build, and the number of tools** (F3).
- **The record of the check names the permission for using the sign-in of this machine** (F7).

No command of the guide changed, so the check that was done in the testing phase still stands.

## Checks on the final code

Run on `aed5840`, on macOS with Node 24.15. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | exit 0; 78 files, 2,740 of 2,740 tests pass |
| `npm audit` | exit 0; 0 vulnerabilities |

- **Linux** was not run in any phase. "Build and test" on the pull request runs the tests there, but not the steps of the guide.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.
