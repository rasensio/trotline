# Code review: say how to check which tools Claude Code approves

**Result:** the change is ready for a pull request. The review found nothing critical, one major point and eight minor ones. The major point and six of the minor ones are fixed, and two minor points are accepted with their reasons (F8, F19). No question to a person is open.

- **Reviewed:** `git diff main...53aaa35`, the whole change, tests, docs and records included. After it, only records of this instance changed. The last pass confirmed every fix and found one new minor point, F19.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **The guide says how to read results it left open:** a call that failed without a denied permission, and more than one call. Every call that runs with the copy counts as a list that does not protect the user (F2, F13).
- **The guide says to remove the copy before an image build or a commit** (F4).
- **The test also guards the lines of the check that the result depends on, the need for a build, and the number of tools** (F3).
- **The record of the check names the permission for using the sign-in of this machine** (F7). The permission is in the maintainer's own notes, not in this repository.

No command of the guide changed, so the check that was done in the testing phase still stands.

## Checks on the final code

Run on `42912e9`, on macOS with Node 24.15. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | exit 0; 78 files, 2,741 of 2,741 tests pass |
| `npm audit` | exit 0; 0 vulnerabilities |

- **Linux** was not run in any phase. "Build and test" on the pull request runs the tests there, but not the steps of the guide.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 |
| Adversarial | 0 | 0 | 5 resolved, 1 accepted-risk | 3 |
| Project rules | 0 | 1 resolved | 1 accepted-risk, 1 resolved | 3 |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | info |
| F2 | The guide does not say how to read two `Call` lines, or a failure that is not a refusal | adversarial | minor | resolved (aed5840) |
| F3 | The test does not guard the body of `check()` or two of the facts it cites | adversarial | minor | resolved (aed5840) |
| F4 | A copy that is left behind goes into the Docker image and into `git add` | adversarial | minor | resolved (aed5840) |
| F5 | The deployment record points to a section of `code-review.md` that does not exist | adversarial | minor | resolved (d297782) |
| F6 | Hunk tracing and claims that were read but not run | adversarial | info | info |
| F7 | A hard-stop class was decided as an "interpretation" in unattended mode | project rules | major | resolved (d297782) |
| F8 | AC-8, an "Unchanged behaviour" criterion, has no test | project rules | minor | accepted-risk |
| F9 | The decision entry names no source, although the decision is in `design.md` | project rules | info | info |
| F10 | No pack installed | compliance | info | info |
| F11 | No findings — security, second pass | security | info | info |
| F12 | The resolved findings F2 to F5 hold against their commits and tests | adversarial | info | info |
| F13 | Two calls that both ran with the copy are read as "the check showed nothing" | adversarial | minor | resolved (42912e9) |
| F14 | F7 and F8 hold; the permission that F7 rests on is not in the repository | project rules | info | info |
| F15 | Two records describe the review as finished before its second pass | project rules | minor | resolved (334de61) |
| F16 | No pack installed | compliance | info | info |
| F17 | No findings — security, third pass | security | info | info |
| F18 | The resolved findings hold, F13 against 42912e9 and its test | adversarial | info | info |
| F19 | With the copy, a failed call followed by one that ran fits two bullets | adversarial | minor | accepted-risk |
| F20 | F7, F8 and F15 hold; nothing new under the project rules | project rules | info | info |
| F21 | No pack installed | compliance | info | info |
