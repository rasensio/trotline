# Code review: name the knowledge entries in the guidance on changing a feature

**Result:** the change is ready for a pull request. The reviewer found nothing critical or major, and three minor points, all in this instance's records. All three are fixed, and no question to a person is open.

- **Reviewed:** `git diff main...1072249`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the tests. The checks below were run for it.
- **Not confirmed by the reviewer:** the fix for F12, which came from the last pass. It rewords one sentence in `deployment-record.md`, as the reviewer suggested.

## What the review changed

- **`design.md`, `code-complete.md`, `test-results.md` and `deployment-record.md` now count the knowledge entry** that the design phase added (F2, F7, F12).
- **The page, its test and the knowledge entry did not change.**

## Checks

Run on `1072249`, on macOS with Node 24.15.0:

| Check | Result |
|---|---|
| `npm run build` | passes |
| `npm test` | 78 files, 2,749 of 2,749 tests pass |
| `npm audit` | 0 vulnerabilities |

- **Trial merge with `main` at `0f55f93`,** made at `510670e`: no conflict, the build passes, and 2,967 of 2,967 tests pass. Only records changed on the branch after it.
- **Linux with Node 22** was not run. "Build and test" on the pull request runs it.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 open (what was checked) |
| Adversarial | 0 | 0 | 3 resolved | 3 open (what was checked) |
| Project rules | 0 | 0 | 0 | 3 open (what was checked) |
| Compliance | 0 | 0 | 0 | 3 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | The new knowledge entry traces to no task, and three records count the change without it | adversarial | resolved (826d0da) |
| F3 | Criteria, tests and record claims checked | adversarial | info |
| F4 | No findings — project rules | project rules | info |
| F5 | No pack installed | compliance | info |
| F6 | No findings — security, second pass | security | info |
| F7 | Two sentences of the deployment record still count the change without the knowledge entry | adversarial | resolved (cac8882) |
| F8 | Resolved findings confirmed; criteria, tests and record claims checked again | adversarial | info |
| F9 | No findings — project rules, second pass | project rules | info |
| F10 | No pack installed | compliance | info |
| F11 | No findings — security, third pass | security | info |
| F12 | The outcome sentence now says "the knowledge entries", where one entry was added | adversarial | resolved (addd90d) |
| F13 | Resolved findings F2 and F7 confirmed; criteria, tests and record claims checked again | adversarial | info |
| F14 | No findings — project rules, third pass | project rules | info |
| F15 | No pack installed | compliance | info |
