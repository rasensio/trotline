# Code review: name the specs in the guidance on changing a feature

**Result:** the change is ready for a pull request. The reviewer found nothing critical or major, and three minor points. Two were errors in this instance's records and are fixed. One is an accepted risk. No question to a person is open.

- **Reviewed:** `git diff main...e5fb7bd`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the tests. The checks below were run for it.
- **Second pass:** it confirmed both fixes and the reason for the accepted risk, and found nothing new.

## What the review changed

- **`requirements.md`** cites the right line of the page (F4).
- **`design.md` and `test-results.md`** say that the test reads only the "Read when" sentence of the page's description (F3).
- **The page, its test and the knowledge entry did not change.**

## Accepted risk

F2: `.aidlc/specs/` also holds `archive/`, with the spec deltas of finished instances, and the new line does not say to leave it out. The line asks for requirements that the change makes untrue, and an archived delta has a date and the name of a finished instance in its file name, so it is unlikely to be taken for a current spec.

## Checks

Run on `e5fb7bd`, on macOS with Node 24.15:

| Check | Result |
|---|---|
| `npm run build` | passes |
| `npm test` | 115 files, 4,443 of 4,443 tests pass |
| `npm audit` | 0 vulnerabilities |

- **Linux with Node 22** was not run. "Build and test" on the pull request runs it.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 1 open (what was checked) |
| Adversarial | 0 | 0 | 2 resolved, 1 accepted-risk | 2 open (what was checked) |
| Project rules | 0 | 0 | 0 | 1 open (what was checked) |
| Compliance | 0 | 0 | 0 | 1 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | The new line names the whole specs folder, which also holds the applied deltas | adversarial | accepted-risk |
| F3 | The tests tagged for AC-5 do not check the whole description | adversarial | resolved (144eb4e) |
| F4 | requirements.md cites line 39 for a sentence on line 38 | adversarial | resolved (144eb4e) |
| F5 | Criteria, tests, hunks and record claims checked | adversarial | info |
| F6 | No findings — project rules | project rules | info |
| F7 | No pack installed | compliance | info |
| F8 | Re-review: earlier findings confirmed and the whole change read again, nothing new | adversarial | info |
