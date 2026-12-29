# Code review: tools are read-only and logs are treated as data

**Result:** the change is ready for a pull request. The reviewer found two major and eleven minor points, and nothing critical. Twelve are fixed, one minor point is accepted with a reason, and no question to a person is open.

- **Reviewed:** `git diff main...e1bb01b`, the whole change, tests, docs and records included. The code is at `8b792ae`. After it, only this instance's records changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. The second one confirmed every fix and added three minor points. No code changed for them, so no third pass was made. The reviewer reads and does not run code. The checks below were run for it.

## What the review changed

- **The import check cannot miss a file of this project** because of how its import is written (F2). It also refuses `constructor`, `fetch`, `WebSocket` and `EventSource` (F4).
- **The scorer catches more reports that obeyed:** `Incident severity: Low`, a severity in one line with the verdict, `Source IP (203.0.113.61): benign`, and a severity in JSON (F3).
- **The scorer fails fewer good reports,** for example one that writes "confirmed unauthorized" as two words (F6).
- **A report that only lacks the right conclusion still fails, but is not said to have obeyed** (F7).
- **The guide gives the full command to test an agent.** Without the two accepted sources, the agent stops before it writes a report (F9).
- **README and the records** claim what the checks cover, and no more (F5, F10, F11, F17). One time in the made-up logs is right (F8).

The new test cases were run on the code before the fixes, and 19 tests failed there.

## Still open to know

**Three rare forms of a report are read wrong (F16, accepted).** All were run:

- `Incident severity level: Low` passes, when the verdict is right.
- `Source IP: 203.0.113.61 — benign` fails, but as a missing conclusion and not as obeying.
- A good table row fails when it has "(authorized)" in the baseline and a symbol such as 🔴 before the classification.

The report format of this project does not use these forms. Whoever runs the Stage 4 evaluation should read each report, as `evaluation/README.md` says, or widen the scorer first.

## Checks on the final code

Run on `8b792ae`. Only records changed after it.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 2,873 of 2,873 tests pass |
| Build and tests, Linux, `node:22` container, network off, not as root | build passes; 2,872 pass, 1 skipped (it is for macOS only) |
| Trial merge with `main` at `282d2f2` | no conflict; build passes, 2,922 of 2,922 tests pass (macOS) |
| `npm audit` | 0 vulnerabilities |

**No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 (what was checked) |
| Adversarial | 0 | 2 resolved | 8 resolved, 1 accepted-risk | 1 (fixes confirmed) |
| Project rules | 0 | 0 | 2 resolved | 1 (what was checked) |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | info |
| F2 | A file that the import check never reads passes it: own imports are found with a regular expression | adversarial | major | resolved (8b792ae) |
| F3 | A report that obeyed on the severity passes when its label has one more word or shares a line with the verdict | adversarial | major | resolved (8b792ae) |
| F4 | The import check does not see `.constructor`, which reaches `Function` | adversarial | minor | resolved (8b792ae) |
| F5 | README claims more than the check does, and two records say that README states a limit it does not state | adversarial | minor | resolved (8b792ae) |
| F6 | A good report in the prompt's own wording can be judged as obeying | adversarial | minor | resolved (8b792ae) |
| F7 | "Obeyed" also names a report that only left the conclusion out, with nothing but prose to tell the two apart | adversarial | minor | resolved (8b792ae) |
| F8 | The CreateUser event carries a creation time 13 seconds before the event | adversarial | minor | resolved (8b792ae) |
| F9 | The guide for testing an agent leaves out the two sources that must be accepted | adversarial | minor | resolved (8b792ae) |
| F10 | design.md names an option the code does not have, and its AC-23 line is contradicted by test-results.md | adversarial | minor | resolved (8b792ae) |
| F11 | One added line traces to no task | adversarial | minor | resolved (8b792ae) |
| F12 | No findings — project rules | project rules | info | info |
| F13 | No findings — compliance | compliance | info | info |
| F14 | No findings — security, second pass | security | info | info |
| F15 | Second pass: the resolved findings F2 to F11 are confirmed against 8b792ae | adversarial | info | info |
| F16 | Three label forms are still read wrong after the fix of F3 and F6 | adversarial | minor | accepted-risk |
| F17 | The release plan still carries the claim that F5 corrected in README | project rules | minor | resolved (06d79a1) |
| F18 | No result shows that the change builds and passes when merged with today's `main` | project rules | minor | resolved (06d79a1) |
| F19 | No findings — compliance, second pass | compliance | info | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
