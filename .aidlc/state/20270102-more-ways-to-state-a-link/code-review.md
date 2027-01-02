# Code review: accept more ways to say that two names are one person

**Result:** the change is ready for a pull request. The review found nothing critical or major. Of nine minor faults, seven are fixed and two are accepted risks. No question to a person is open.

- **Reviewed:** `git diff main...49aaa7a3`, the whole change from the merge base `5580d798`, tests and records included. The last commit outside the records is `dce4e858`.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the code. The checks below were run for it.

## What the review changed

- **The scorer (F2).** "Anyone other than", "someone else than", "one of the colleagues of" and "a colleague of the Okta admin" before a name counted as the link, and did not on `main`. They are missing again. 29 new tests failed before the fix.
- **Tests (F5, F12, F13)** for a cost and two limits that the README names, and for "the same person's supervisor".
- **The release plan (F4, F11).** The way to take back only the new wordings would have ended in a conflict. The new way was tried in a copy.
- **A knowledge entry (F6)** has its old confidence again.

The answer key did not change in the review.

## Worth knowing before the merge

- **A comparison can count as the link (F18, accepted).** "The source address of `wx20417` corresponds to `imogen.tarrant`'s sign-in address in Okta" passes this check now, and did not before. A report that only compares addresses can so pass without the link. `unattended-stops.md`, entry 12, says how to switch. The README does not name this limit; the pull request text does.
- **Each table cell is read alone (F3, accepted).** "A colleague of `imogen.tarrant`" in one cell does not stop "same person" in another. This is as on `main`.
- **"An account other than `imogen.tarrant`" still counts (F2),** because "the same person used an account other than …" can be a fair statement.

## Checks on the final code

Run on `49aaa7a3`, on macOS. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build`, `npx tsc --noEmit` | exit 0 |
| `npm test`, in two parts at the same time | exit 0; 129 files, 5,507 tests pass |
| The two Wexcombe sample reports | the good one passes with 100; the one without the link fails with 100 and names the link |
| `npm audit` | 0 vulnerabilities |
| Linux | not run; "Build and test" on the pull request is the first run |

**No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 |
| Adversarial | 0 | 0 | 7 resolved, 2 accepted-risk | 3 |
| Project rules | 0 | 0 | 0 | 3 |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | open |
| F2 | New link words let unlisted ways to name another person pass, which were missing on main | adversarial | minor | resolved (e31adc7a) |
| F3 | In a table row, another person in one cell and a link word in another cell count as stated | adversarial | minor | accepted-risk |
| F4 | The partial rollback in the deployment record names a revert that will not apply cleanly | adversarial | minor | resolved (e31adc7a) |
| F5 | The one cost that the README and the pull request text name has no test | adversarial | minor | resolved (e31adc7a) |
| F6 | A hunk in the knowledge entry traces to no task | adversarial | minor | resolved (e31adc7a) |
| F7 | The finding in test-results.md is judged: a doubt after the action does not need a change | adversarial | info | open |
| F8 | No findings — project rules | project rules | info | open |
| F9 | No findings — compliance | compliance | info | open |
| F10 | No findings — security, re-review | security | info | open |
| F11 | The smaller rollback leaves one sentence of the README false | adversarial | minor | resolved (dce4e858) |
| F12 | The fix widens `OTHER_PHRASE` with no test | adversarial | minor | resolved (dce4e858) |
| F13 | The limit of table cells, which the README now states, has no test | adversarial | minor | resolved (dce4e858) |
| F14 | The resolved findings hold, and the accepted risk is fair | adversarial | info | open |
| F15 | No findings — project rules, re-review | project rules | info | open |
| F16 | No findings — compliance, re-review | compliance | info | open |
| F17 | No findings — security, third pass | security | info | open |
| F18 | "corresponds to", "maps to" and "=" count when they compare something that belongs to the two names | adversarial | minor | accepted-risk |
| F19 | The resolved findings of the second pass hold, and the accepted risk is fair | adversarial | info | open |
| F20 | No findings — project rules, third pass | project rules | info | open |
| F21 | No findings — compliance, third pass | compliance | info | open |

An `info` block says what was checked. Its "open" asks for nothing.
