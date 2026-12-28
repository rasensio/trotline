# Code review: find failed sign-ins with the errors-only filter

**Result:** no critical and no major finding. Of five minor findings, four are fixed and one is accepted with a reason. The review changed no code of the tools, only docs, records and the name of one test.

- **Reviewed:** `git diff main...156d119`, the whole change, tests, docs and records included. After it, only this instance's records changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run code; the checks below were run for it.

## For the owner

- **The agent's instructions still read success or failure from `errorCode`** (F3). A failed sign-in can lack one, so the agent could record it as a success. Only the tool description warns of this. No roadmap item tracks the correction of the three files yet.
- **A long list of failures can be cut** (F2, F10). `evidence_search` returns 100 events unless told otherwise, and the added sign-ins count towards that.

## Checks on the final code

Each was run on `156d119`.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 1004 of 1004 tests pass |
| Build and tests, Linux, `node:22` container, after `npm ci` | build passes; 1003 pass, 1 skipped, which runs on macOS only. The tests ran in two halves |
| Update of the stored reference results | no further difference |
| `npm audit` | 0 vulnerabilities |
| `evidence/` and the package files | unchanged since the branch left `main` |

The project has no lint or docs check, and `verify.command` is not set, so there is no test receipt.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 open (nothing found) |
| Adversarial | 0 | 0 | 4 resolved, 1 accepted-risk | 1 open (fixes confirmed) |
| Project rules | 0 | 0 | 0 | 2 open (nothing found) |
| Compliance | 0 | 0 | 0 | 2 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | With `limit`, the added sign-ins can push events with an error code out of the answer | adversarial | resolved (156d119), docs and records only |
| F3 | `errorsOnly` now returns events that the agent's instructions tell it to record as successes | adversarial | accepted-risk: the roadmap item does not cover the three files, and unfiltered searches had the problem before |
| F4 | The test of a non-boolean `errorsOnly` cites AC-1, which it does not test | adversarial | resolved (156d119), name and comment of the test only |
| F5 | A decision record was added although `design.md` says none is | adversarial | resolved (156d119), records only |
| F6 | No findings — project rules | project rules | info |
| F7 | No findings — compliance | compliance | info |
| F8 | No findings — security, re-review | security | info |
| F9 | Earlier findings checked against 156d119 | adversarial | info |
| F10 | The roadmap item still says that every earlier event is returned | adversarial | resolved (9f71520), records only, after the last pass |
| F11 | No findings — project rules, re-review | project rules | info |
| F12 | No findings — compliance, re-review | compliance | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
