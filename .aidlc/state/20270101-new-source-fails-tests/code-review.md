# Code review: let a new source be added without failing tests about older changes

**Result:** the change is ready for a pull request. The review found one major fault and 13 minor ones. All are fixed but one minor risk, which is accepted. No question to a person is open.

- **Reviewed:** `git diff main...e4fe5d1`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **The Docker image did not build (F2, major).** The new test imported a file that the image does not have. This was confirmed with a build. It is fixed, and `docker-build.test.ts` finds such an import. "Build and test" does not build the image and would not have noticed.
- **The new test probably disturbed other tests (F11).** With it, two of five full runs on Linux with 12 processors failed, each in one test that compares processor times. Without it, none of four did. It now does less at a time, and 11 of 11 runs pass. That is strong, but not proof.
- **The copies held too much (F1).** They had ignored files and any case under `evidence/` that is not in git. Now they have only what git has, and new files outside `evidence/` that git does not ignore.
- **The rest** is a list of sources with two meanings (F3), four test files that were not checked (F4), a program that hangs without showing its output (F5), a type (F6), and texts that did not match (F7, F10, F12, F13, F14, F18).

## Worth knowing before the merge

- **`npm test` takes longer:** 68 to 113 seconds on Linux with four processors, and 41 to 64 without the new test. The limit is seven minutes.
- **Accepted risk (F17):** on a machine that is very busy for minutes, the new test can reach its own limit of four minutes. The longest whole run took 113 seconds.
- **The stored answers did not change,** so none needs approval.

## Checks on the final code

Run on `b484f2e`. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build`, macOS, Node.js 24 | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | exit 0; 121 files, 4,652 of 4,652 tests pass |
| `npm audit` | 0 vulnerabilities |
| `docker build --target build .` | exit 0 |
| `npm test`, Linux, Node.js 22, in Docker | 11 of 11 runs exit 0. These copies had the final code, without the last changes to documents |

**No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 2 |
| Adversarial | 0 | 1 resolved | 8 resolved, 1 accepted-risk | 0 |
| Project rules | 0 | 0 | 3 resolved | 1 |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | The copies take every file of the working folder but a short list, also untracked evidence | security | minor | resolved (e63d90b) |
| F2 | The Docker image no longer builds: the new test imports `vitest.config.ts`, which the image does not have | adversarial | major | resolved (e63d90b) |
| F3 | One list serves as "the sources of AWS" and "the sources of that time", and the document does not say that its AWS step makes a test fail | adversarial | minor | resolved (e63d90b) |
| F4 | The check of the list does not run four test files that read the registry of sources | adversarial | minor | resolved (e63d90b) |
| F5 | A program that hangs in the second step is not stopped before the setup's limit, so its output is not shown | adversarial | minor | resolved (e63d90b) |
| F6 | The type of the requirements table is narrowed, which no task or criterion asks for | adversarial | minor | resolved (e63d90b) |
| F7 | Two texts still say that two minutes is the one limit for a test and its setup | project rules | minor | resolved (e63d90b) |
| F8 | No findings — compliance | compliance | info | open |
| F9 | No findings — security, re-review | security | info | open |
| F10 | Since the fix for F1, a new file under `evidence/` that is not yet in git is missing from the copies, and the document does not say so | adversarial | minor | resolved (b484f2e) |
| F11 | The one failing Linux run is not shown to be independent of the new test, and the release plan answers it with a second try | adversarial | minor | resolved (b484f2e) |
| F12 | Three sentences in the records no longer match the code after the fixes | adversarial | minor | resolved (b484f2e) |
| F13 | Two knowledge entries still say that the two-minute limit is the only one | project rules | minor | resolved (b484f2e) |
| F14 | Three resolved minor findings have neither a test that cites them nor a line that says why none can show the fix | project rules | minor | resolved (bfa155a) |
| F15 | No findings — compliance, re-review | compliance | info | open |
| F16 | No findings — security, last pass | security | info | open |
| F17 | The low priority from the fix for F11 makes the new test's own four-minute limit depend on the load, and the records do not name that way of failing | adversarial | minor | accepted-risk |
| F18 | Four sentences in the records were not brought up to date with b484f2e | adversarial | minor | resolved (5b8206f) |
| F19 | No findings — project rules, last pass | project rules | info | open |
| F20 | No findings — compliance, last pass | compliance | info | open |

An `info` block says what was checked. Its "open" asks for nothing.
