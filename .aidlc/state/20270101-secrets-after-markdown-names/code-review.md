# Code review: hide a secret whose name has Markdown around it

**Result:** the change is ready for a pull request. The reviewer found nothing critical or major, and seven minor points. Six are fixed and one is an accepted risk. No question to a person is open.

- **Reviewed:** `git diff main...0a86b66`, the whole change from the merge base `2021d83`, with tests, docs and records. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the code. The checks below were run for it.
- **Last pass:** it confirmed the fixes in the code and found one new point, the wording of two records (F16). That was corrected after the pass. F5 was closed after the pass too, when the Linux runs had ended.

## What the review changed

- **A secret behind an ARN in the same backticks or quotes is hidden again** (F2, F11). In `` **password:** `<ARN>,password=V` ``, `V` was readable on this branch, and hidden on `main`. The test failed before each fix.
- **The timing tests now reach the new code** (F4). In a copy with a `closingMarks` that was made slow on purpose, 26 of them fail.
- **The records are corrected** (F3, F5, F7, F16).

## What stays readable

- **A long text in quotes:** in the form above, `V` stays readable when all the text in the quotes or backticks has more than 200 characters. `main` hides it. The limit keeps the search fast (F11, F16, and `unattended-stops.md`, entry 18).
- **Bold and italic together:** `_**Admin password:**_ V`, and `1.**Admin password:** V` without a blank, as on `main` (F3, accepted risk).

## Checks on the final code

Run on `81390e4`. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build`, macOS, Node 24.15 | passes |
| `npm test`, macOS, Node 24.15 | 116 files, 4,623 of 4,623 tests pass |
| `npm audit` | 0 vulnerabilities |
| Build and `npm test`, Linux, Node 22, with `main` (`9d7403f`) merged | 10 of 10 runs pass: 4,815 tests, 11 skipped |
| The same for `main` alone | 9 of 10 runs pass; one limit of a timing test failed |
| 22 million random texts against the code of `2021d83` | in 53, a value that was hidden is readable; the 18 looked at are scrambled (`test-results.md`) |

- **Linux ran in containers** with 4 processors on a Mac, not on GitHub. "Build and test" on the pull request is the first run there.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 (what was checked) |
| Adversarial | 0 | 0 | 5 resolved, 1 accepted-risk | 3 (what was checked) |
| Project rules | 0 | 0 | 1 resolved | 3 (what was checked) |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | A value that main hides becomes readable inside backticks that begin with an ARN | adversarial | resolved (e5e74a5) |
| F3 | A phrase in bold is missed when `_`, a full stop or a bracket stands directly before the opening sign | adversarial | accepted-risk |
| F4 | The timing tests for "the signs alone" never reach the new code | adversarial | resolved (e5e74a5) |
| F5 | The required check may fail more often on Linux, and the release plan answers with a second run | adversarial | resolved (e5e74a5) |
| F6 | Every hunk traces to a task, and one file to the design phase only | adversarial | info |
| F7 | The list of texts that describe hiding leaves out the agent's prompt and two guides | project rules | resolved (e5e74a5) |
| F8 | No other findings — project rules | project rules | info |
| F9 | No findings — compliance | compliance | info |
| F10 | No findings — security, re-review | security | info |
| F11 | The same regression as F2 remains for a value in quotes, and for a value of more than 200 characters | adversarial | resolved (81390e4) |
| F12 | What the re-review confirmed — adversarial | adversarial | info |
| F13 | What the re-review confirmed — project rules | project rules | info |
| F14 | No findings — compliance, re-review | compliance | info |
| F15 | No findings — security, third pass | security | info |
| F16 | Two records say the limit of 200 characters is on the ARN, but it is on all the text in the quotes | adversarial | resolved (b86ff52) |
| F17 | What the third pass confirmed — adversarial | adversarial | info |
| F18 | What the third pass confirmed — project rules | project rules | info |
| F19 | No findings — compliance, third pass | compliance | info |
