# Code review: check AWS events against the official OCSF names

**Result:** no critical and no major finding. Of four minor findings, two are fixed and two are accepted with a reason. The review changed only tests.

- **Reviewed:** `git diff main...7306afa`, the whole change, tests and records included. After it, only this instance's records changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run code; the checks below were run for it.

## For the owner

- **A wrong activity for an IAM call can still pass in one case** (F2). For 32 of the 48 calls, the test takes the expected number from `docs/ocsf-aws-mapping.md` and compares no name. If the normalizer and that document get the same wrong activity, nothing fails. A mistake in the normalizer alone still fails. This reading of AC-4 was made unattended (`unattended-stops.md`, entry 7), and nobody has confirmed it. To close the gap, add the 32 calls with their names to the table in `aws-cloudtrail.test.ts`.

## Checks on the final code

Each was run on `7306afa`.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 1020 of 1020 tests pass |
| Build and tests, Linux arm64, `node:22` container (Node 22.24.0), after `npm ci` | build passes; 1019 pass, 1 skipped |
| `npm audit` | 0 vulnerabilities |
| Normalizers, `docs/`, stored reference results, evidence and package files | no difference from `main` |

The five names compared since the first pass were also replaced in a temporary copy of the schema: all four changed tests failed. The larger trials in `test-results.md` were not repeated, because only comments and added comparisons came after them.

The project has no lint or docs check, and `verify.command` is not set, so there is no test receipt.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 open (nothing found) |
| Adversarial | 0 | 0 | 2 resolved, 2 accepted-risk | 2 open (what was checked; fixes confirmed) |
| Project rules | 0 | 0 | 0 | 2 open (nothing found) |
| Compliance | 0 | 0 | 0 | 2 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | AC-4 does not hold for 32 of the 48 IAM calls | adversarial | accepted-risk: the design chose one call for each activity |
| F3 | The criterion comments trace to no task and do not match what the blocks compare | adversarial | resolved (a43f0d8), comments only |
| F4 | Two names still stand only in comments in the CloudTrail tests | adversarial | resolved (a43f0d8), with three more in the GuardDuty tests |
| F5 | No further findings — adversarial | adversarial | info |
| F6 | No findings — project rules | project rules | info |
| F7 | No findings — compliance | compliance | info |
| F8 | No findings — security, re-review | security | info |
| F9 | Two blocks that compare names since the fix carry no criterion comment | adversarial | accepted-risk: comments only, and both numbers are also compared in blocks that have one |
| F10 | No further findings — adversarial, re-review | adversarial | info |
| F11 | No findings — project rules, re-review | project rules | info |
| F12 | No findings — compliance, re-review | compliance | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
