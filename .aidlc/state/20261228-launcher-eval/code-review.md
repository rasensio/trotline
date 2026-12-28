# Code review: stop the server launcher from running shell code in USER

**Result:** no critical or major finding. Ten minor findings: seven fixed, three accepted as they are. The reviewer's second pass confirmed the seven fixes and raised the three that are accepted.

- **Reviewed:** `git diff main...e1bc03b`, the whole change, tests, docs and records included
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes
- **Checks:** build and all 465 tests pass on macOS (Node 24). On Debian and Alpine containers (Node 22), 464 pass and the one macOS-only test is skipped. `npm audit` reports no vulnerabilities.
- **After the last pass:** only this instance's records changed. The launcher and tests are the ones the reviewer read.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 open (nothing found, both passes) |
| Adversarial | 0 | 0 | 5 resolved, 2 accepted | 1 open (fixes confirmed) |
| Project rules | 0 | 0 | 2 resolved, 1 accepted | 0 |
| Compliance | 0 | 0 | 0 | 2 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | Part of the number refusal is not covered by any test | adversarial | resolved (4ace7a2), with a test |
| F3 | A colon in the account's full name makes the lookup read the wrong field | adversarial | resolved (4ace7a2), with a test |
| F4 | A Mac with a third-party `getent` skips the `id -P` lookup | adversarial | resolved (4ace7a2), with a test |
| F5 | The decision register entry traces to no task, and `design.md` says there is none | adversarial | resolved (4ace7a2) |
| F6 | `requirements.md` cites the wrong line for `set -euo pipefail` | adversarial | resolved (4ace7a2) |
| F7 | `design.md` does not state why `USER` gets no allowlist or length limit | project rules | resolved (4ace7a2) |
| F8 | The test helper `PATH` is a function named like a constant | project rules | resolved (4ace7a2) |
| F9 | No findings — compliance | compliance | info |
| F10 | No findings — security, re-review | security | info |
| F11 | Resolved findings F2 to F8 confirmed | adversarial | info |
| F12 | A lookup result that is not an absolute path is checked against the working directory | adversarial | accepted-risk |
| F13 | The decision register entry's `lastVerified` is older than its text | adversarial | accepted-risk |
| F14 | The test cases added for F2 do not cite the finding | project rules | accepted-risk |
| F15 | No findings — compliance, re-review | compliance | info |

F12 was found by reading and not reproduced. It needs an unusual `getent` on `PATH`, or a colon in an account's folder or shell. The reasons for all three are in `code-review.md.review.md`.

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
