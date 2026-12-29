# Code review: a vendor-neutral scorer that is harder to fool

**Result:** the change is ready for a pull request. The review found nothing critical or major, and 14 minor points. 12 are fixed and 2 are accepted risks. No question to a person is open.

- **Reviewed:** `git diff main...eba8511`, the whole change, tests, docs and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **An answer key is checked completely** (F3, F14). Before, a key without a verdict gave a stack trace and exit code `1`, which means "the report failed". A mistyped status such as `RULED-OUT` gave a technique its points without the wording that rules it out. Now the scorer names each problem and exits with `2`.
- **An evidence word matches only a whole name** (F4). `ops-sync` no longer counts in `ops-sync-2`, and `CreateUser` no longer counts in "CreateUser-based" (F16).
- **The README names more limits** (F2, F6, F7), such as presigned URLs, which are not found as secrets.
- **The test for "no network" uses the syntax check of the tool server** (F10), not a text search.

## Accepted risks

- **F21:** a mistyped technique ID in a key, such as `T1078.04`, is accepted and can never be found. So is a planted text that holds only a sign such as `*`. The first costs the good report of that key points, and the second makes it fail, so its author can see both.
- **F22:** two of the new checks of a key have no test of their own. They change no score.

## Checks on the final code

Run on `eba8511`, on macOS with Node 24.15. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test`, as three shards | exit 0 each; 101 files, 3,526 of 3,526 tests pass |
| `npm audit` | 0 vulnerabilities |
| The new tests for F3, F4 and F14, on the code before each fix | fail, as they should |
| The command with the sample reports | good 100 PASS, weak 23 FAIL, northgate 100 PASS |

- **Linux with Node 22 was not run.** "Build and test" on the pull request does it.
- **No report of a real agent run was scored.** None is stored in the repository.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 3 |
| Adversarial | 0 | 0 | 9 resolved, 2 accepted-risk | 3 |
| Project rules | 0 | 0 | 2 resolved | 2 |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | Trust boundaries checked, no vulnerability found | security | info | info |
| F2 | Two forms of a shown secret are not counted, and the README does not say so | security | minor | resolved (9a37272) |
| F3 | A key that lacks another part still ends with a stack trace and exit code 1 | adversarial | minor | resolved (9a37272) |
| F4 | An evidence word also matches inside a longer hyphenated name | adversarial | minor | resolved (9a37272) |
| F5 | One technique of the sample key earns its points only through a word that is not in the evidence | adversarial | minor | resolved (9a37272) |
| F6 | The 500-character limit of a field has no test and is not in the README | adversarial | minor | resolved (9a37272) |
| F7 | A paragraph with two IDs is cut at abbreviations, so a right finding can lose its points | adversarial | minor | resolved (9a37272) |
| F8 | Four measured claims in the records cannot be repeated from the repository | adversarial | minor | resolved (9a37272) |
| F9 | Every hunk traces to a task, and every criterion has a test | adversarial | info | info |
| F10 | The test that the scorer reaches no network reads imports with a text pattern | project rules | minor | resolved (9a37272) |
| F11 | design.md says no decision goes to the register, and the change adds two | project rules | minor | resolved (9a37272) |
| F12 | No findings — compliance | compliance | info | info |
| F13 | No findings — security, second pass | security | info | info |
| F14 | The key check does not cover every part that the scorer reads, as four places now say | adversarial | minor | resolved (dcb096f) |
| F15 | The wider key check refuses keys that the old scorer scored, and the records name evidence words only | adversarial | minor | resolved (dcb096f) |
| F16 | The hyphen rule also drops an evidence word in an ordinary compound or a range | adversarial | minor | resolved (dcb096f) |
| F17 | Resolved findings F2 to F8 confirmed, and every hunk of the fix traces | adversarial | info | info |
| F18 | No findings — project rules, second pass | project rules | info | info |
| F19 | No findings — compliance, second pass | compliance | info | info |
| F20 | No findings — security, third pass | security | info | info |
| F21 | Two wrong values in a key still pass the check and fail every report | adversarial | minor | accepted-risk |
| F22 | Two checks added for F14 have no test case | adversarial | minor | accepted-risk |
| F23 | Resolved findings F2 to F8 and F14 to F16 confirmed, and every hunk of the fix traces | adversarial | info | info |
| F24 | No findings — project rules, third pass | project rules | info | info |
| F25 | No findings — compliance, third pass | compliance | info | info |
