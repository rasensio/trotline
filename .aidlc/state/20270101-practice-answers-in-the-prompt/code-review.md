# Code review: no answers of a practice incident in the agent's prompt

**Result:** the change is ready for a pull request, which then waits for a person's answer to one question. The review found nothing critical or major. Of eight minor faults, six are fixed and two are accepted risks.

- **Reviewed:** `git diff main...f52e4072`, the whole change from the merge base `896b7cd7`, tests and records included. The last commit outside the records is `0d0c7e38`.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the code. The checks below were run for it.

## What the review changed

- **The addresses in the examples (F3).** The unknown address was in a range that the practice incidents use for harmless people, and the office in one that they use for attackers. Now no address of an example is in a network of the evidence, and a test checks it.
- **The test for given answers (F4)** reads rows of any status. Before, a row that rules a technique out could have given points.
- **Pages (F6, F8, F9).** The results page links the prompt that the runs had. Three pages name the few approved examples of operations. "Adding a scenario" says to keep a new incident apart from the examples.
- **A record (F5)** names a third technique that the examples share with a key.

The reviewer read the examples beside all five incidents and their keys, and found that none tells the course of an incident or names one of its gaps (F2, F13).

## Worth knowing before the merge

- **One question waits for a person:** should the example in the advice for AWS change too? See `requirements-questions.md`, question 1, and `unattended-stops.md`, entry 6.
- **The merge with `main` has one conflict,** in `evaluation/README.md`. `deployment-record.md`, step 1, says how to solve it. The tests were not run on `main` merged with the fixes of this review.
- **Nobody has measured the effect of the new prompt.** That needs new runs.

## Accepted

- **F14:** two addresses of the examples resemble harmless ones of the incidents. Nothing is given away, and the records name both.
- **F15:** the check of networks compares the first three parts of an address, and not the whole office network. It holds for the evidence of today.

## Checks on the final code

Run on `f52e4072`, on macOS with Node.js 24. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build`, `npx tsc --noEmit` | exit 0 |
| `npm test`, in two halves at the same time | exit 0; 135 files, 5,647 tests pass |
| `npm audit` | 0 vulnerabilities |
| Linux | not run; "Build and test" on the pull request is the first run |

The new tests for F3, F6 and F8 failed before the fix, and the one for F4 fails with the old check. The one for F9 was not run without its text.

**No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 |
| Adversarial | 0 | 0 | 4 resolved, 2 accepted-risk | 3 |
| Project rules | 0 | 0 | 2 resolved | 2 |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | open |
| F2 | AC-2 judgement: no example tells the course of a practice incident or names one of its gaps | adversarial | info | open |
| F3 | The example's addresses run against the practice incidents, and its attacker address ends like two of theirs | adversarial | minor | resolved (0d0c7e38) |
| F4 | The check for earned techniques reads only CONFIRMED rows | adversarial | minor | resolved (0d0c7e38) |
| F5 | design.md names two shared technique IDs, and the scorer counts a third | adversarial | minor | resolved (0d0c7e38) |
| F6 | The results page still links today's format as the one that the runs had | adversarial | minor | resolved (0d0c7e38) |
| F7 | Criteria, hunks and records checked, nothing else found | adversarial | info | open |
| F8 | Two pages still say that the workflow names no vendor, without the exception | project rules | minor | resolved (0d0c7e38) |
| F9 | "Adding a scenario" does not tell the author to compare a new incident with the examples | project rules | minor | resolved (0d0c7e38) |
| F10 | Other project rules checked, nothing found | project rules | info | open |
| F11 | No pack installed | compliance | info | open |
| F12 | No findings — security, re-review | security | info | open |
| F13 | The six resolved findings hold, and the examples with the new addresses still tell no practice incident | adversarial | info | open |
| F14 | Two example addresses still resemble harmless addresses of the incidents | adversarial | minor | accepted-risk |
| F15 | The network guard compares less than the networks that the example states | adversarial | minor | accepted-risk |
| F16 | No findings — project rules, re-review | project rules | info | open |
| F17 | No pack installed, re-review | compliance | info | open |

An `info` block says what was checked. Its "open" asks for nothing.
