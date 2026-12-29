# Code review: use the current ATT&CK tactics everywhere

**Result:** the change is ready for a pull request. The review found nothing critical or major, and two minor points. Both are fixed. No question to a person is open.

- **Reviewed:** `git diff main...13073e6`, the whole change, tests, docs and records included. After it, only records of this instance changed. The last pass confirmed both fixes and found nothing new.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **The test of the answer keys reads only `.json` files** (F2). Before, a stray file in the folder, such as the `.DS_Store` of macOS, made it fail with a JSON syntax error.
- **The README of the sample incident says "turning off logs"** in its table of sources, where it said "evasion" (F3).

## Checks on the final code

Run on `13073e6`, on macOS with Node 24.15. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test`, as three shards | exit 0 each; 95 files, 3,164 of 3,164 tests pass |
| `npm audit` | 0 vulnerabilities |
| The new test for F2 without the filter it tests | fails, as it should |
| The good sample report from `main`, scored with the new key | 99 of 100, passes, as the release plan says |

- **Linux with Node 22 was not run.** "Build and test" on the pull request does it.
- **No run with a model was made,** so how an agent uses the longer list of tactics is not shown.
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
| F1 | No findings — security | security | info | info |
| F2 | The check of the answer keys parses every file in the folder as JSON | adversarial | minor | resolved (8049bd2) |
| F3 | The README of the sample incident still calls the stage "evasion" in its table of sources | adversarial | minor | resolved (8049bd2) |
| F4 | Checked: only names changed in the keys and reports, and every hunk traces | adversarial | info | info |
| F5 | No findings — project rules | project rules | info | info |
| F6 | No findings — compliance | compliance | info | info |
| F7 | No findings — security, second pass | security | info | info |
| F8 | Checked: both fixes hold, and the second reading finds nothing new | adversarial | info | info |
| F9 | No findings — project rules, second pass | project rules | info | info |
| F10 | No findings — compliance, second pass | compliance | info | info |
