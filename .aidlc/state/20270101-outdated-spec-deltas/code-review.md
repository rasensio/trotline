# Code review: fail the tests when a spec delta is out of date

**Result:** the change is ready for a pull request. The reviewer found nothing critical or major, and two minor points. Both are fixed. No question to a person is open.

- **Reviewed:** `git diff main...72f9d1d`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the tests. The checks below were run for it.
- **Second pass:** it confirmed both fixes and found nothing new.

## What the review changed

- **Windows line ends (F2).** The reader finds nothing in a file that has them. `aidlc` 2.118.0 was tried on such files and finds nothing either, so the reader stays as it is. A new test and `test-results.md` say so. No spec or record in the repository has such line ends.
- **A comment (F3)** in the test file named the wrong change.

## Worth knowing before the merge

- **Not every case is found before a merge.** A pull request is not tested again when `main` changes after its last run. The roadmap item accepts this.
- **An outdated delta that reaches `main` fails the tests of other branches too,** until somebody corrects it. The message names the change to correct.
- **The stored answers did not change,** so none needs approval.

## Checks on the final code

Run on `72f9d1d`, on macOS with Node.js 24.15:

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | exit 0; 123 files, 4,878 of 4,878 tests pass |
| `npm audit` | 0 vulnerabilities |
| `aidlc spec fold 20270101-outdated-spec-deltas --dry-run` | exit 0; the one entry applies |

- **Linux** was not run. "Build and test" on the pull request runs it, with Node.js 22.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 |
| Adversarial | 0 | 0 | 2 resolved | 2 |
| Project rules | 0 | 0 | 0 | 2 |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | open |
| F2 | The reader finds no heading in a file with Windows line ends | adversarial | minor | resolved (74a6e33) |
| F3 | A comment names the wrong change | adversarial | minor | resolved (74a6e33) |
| F4 | No other findings — adversarial | adversarial | info | open |
| F5 | No findings — project rules | project rules | info | open |
| F6 | No pack installed — compliance | compliance | info | open |
| F7 | No findings — security, re-review | security | info | open |
| F8 | F2 and F3 confirmed, no new findings — adversarial, re-review | adversarial | info | open |
| F9 | No findings — project rules, re-review | project rules | info | open |
| F10 | No pack installed — compliance, re-review | compliance | info | open |

An `info` block says what was checked. Its "open" asks for nothing.
