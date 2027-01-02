# Code review: a synthetic incident that crosses Okta and AWS

**Result:** the change is ready for a pull request. The review found nothing critical. It found three major faults, all in the new check of the scorer, and all are fixed. Of six minor ones, four are fixed and two are accepted risks. **The merge still waits for a person who reads the answer key** (`unattended-stops.md`, entry 5).

- **Reviewed:** `git diff main...0ac55ac`, the whole change from the merge base `6a2ff32`, with tests, docs and records. The last code commit is `dd799f4`. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, four passes. It reads and does not run the code. The checks below were run for it. It read the scripted sessions in the logs and a sample of the rest.

## What the review changed

- **The scorer passed reports that do not state the link** (F2, F3, F10, F15). Examples are "may, however, be the same person", "have the same user agent" and "are believed to be the same person". Each has a test that failed before the fix.
- **The evidence** (F4, F5): one rejected push is 39 seconds later, so that the four are within six minutes as the key says. Access keys no longer single out the attack and the innocent person's session.
- **The documents** (F7, F12): `README.md` and `docs/ocsf-aws-mapping.md` no longer promise that one search finds a person in every log.

The answer key did not change.

## For the person who reads the key

- **Missing words** (F4): a report that says only "`imogen.tarrant` is `wx20417` in AWS" fails, because the key has only the other direction. Entry 5 says what to add, if you want it.
- **A fourth fact** (F4): the attacker has the same browser in both logs, and nobody else uses it. The link may be easier to find than the key assumes.

## A limit that stays

The scorer matches words (F20). "We believe that A and B are the same person" passes, and "are the same person, but it is unclear whether data was read" fails. Read the report in both cases, as `evaluation/README.md` says.

## Checks on the final code

Run on `dd799f4`.

| Check | Result |
|---|---|
| `npm run build`, `npx tsc --noEmit` | exit 0 |
| `npm test`, macOS, Node.js 24.15, in two parts | exit 0; 128 files, 5,280 tests pass |
| The two sample reports | the good one passes with 100; the one without the link fails with 100 and names the link |
| `npm audit` | 0 vulnerabilities |
| Linux | not run; "Build and test" on the pull request is the first run |

**No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 4 |
| Adversarial | 0 | 3 resolved | 2 resolved, 2 accepted-risk | 4 |
| Project rules | 0 | 0 | 2 resolved | 2 |
| Compliance | 0 | 0 | 0 | 4 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | open |
| F2 | A report that denies or only guesses the link can pass | adversarial | major | resolved (b895ed2) |
| F3 | Link words of the key match phrases that state no link | adversarial | major | resolved (b895ed2) |
| F4 | The key misses plain statements of the link, and two of its texts do not fit the evidence exactly | adversarial | minor | accepted-risk |
| F5 | Access key numbers single out the two scripted sessions | adversarial | minor | resolved (b895ed2) |
| F6 | Every hunk traces to a task, and the records agree with the code | adversarial | info | open |
| F7 | README.md still says that one search by actor shows a person in every source | project rules | minor | resolved (b895ed2) |
| F8 | No findings — compliance | compliance | info | open |
| F9 | No findings — security, re-review | security | info | open |
| F10 | A word of denial or doubt before "however" or "though" is still cut off, unless it is "not", "never" or "n't" | adversarial | major | resolved (c172251) |
| F11 | The resolved findings are fixed and tested, the accepted risk holds, and the records agree with the code | adversarial | info | open |
| F12 | docs/ocsf-aws-mapping.md still says that one search shows what a person did in every log | project rules | minor | resolved (c172251) |
| F13 | No findings — compliance, re-review | compliance | info | open |
| F14 | No findings — security, third pass | security | info | open |
| F15 | A guess in the passive, "looks like", or a doubt after "however," still states the link | adversarial | minor | resolved (dd799f4) |
| F16 | The fixes of the second pass hold, the accepted risk holds, and the records agree with the code | adversarial | info | open |
| F17 | No findings — project rules, third pass | project rules | info | open |
| F18 | No findings — compliance, third pass | compliance | info | open |
| F19 | No findings — security, fourth pass | security | info | open |
| F20 | "We believe", "most likely" after the link, and a doubt about something else after "whether" | adversarial | minor | accepted-risk |
| F21 | The fix of the third pass holds, the accepted risk holds, and the records agree with the code | adversarial | info | open |
| F22 | No findings — project rules, fourth pass | project rules | info | open |
| F23 | No findings — compliance, fourth pass | compliance | info | open |

An `info` block says what was checked. Its "open" asks for nothing.
