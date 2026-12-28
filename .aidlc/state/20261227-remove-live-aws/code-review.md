# Code review: remove live AWS access

**Result:** no critical finding. One major finding, fixed with a test and confirmed by the reviewer's second pass. Eight minor findings: four fixed, four accepted with a reason. The reviewer found no path to AWS in the committed files.

- **Reviewed:** `git diff main...8120a1b`, the whole change, tests, docs and records included
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes
- **Checks on `a509f04`** (only this instance's records changed after it): build and all 199 tests pass on macOS (Node 24.15.0) and on arm64 Linux (Node 22.24.0). Both Docker images build. `npm audit` reports no vulnerabilities.
- **After the last pass:** `db23967` fixed F12. It changes only this instance's records, and the reviewer has not read it. The code, tests and docs are the ones the reviewer read.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 accepted-risk | 1 open (no path to AWS found) |
| Adversarial | 0 | 1 resolved | 3 resolved, 3 accepted-risk | 1 open (every change traces to a task) |
| Project rules | 0 | 0 | 1 resolved | 0 |
| Compliance | 0 | 0 | 0 | 1 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | The launcher runs shell code held in `USER` when `HOME` is missing | security | accepted-risk: older than this change, and whoever sets `USER` can already run any command |
| F2 | No path to AWS found in the committed tree | security | info |
| F3 | The agent prompt still tells the analyst to reconnect the tool server to an account | adversarial | resolved (a509f04), with a test |
| F4 | The Linux and Docker rows in `test-results.md` have nothing behind them | adversarial | resolved (685a3b0) |
| F5 | The after-merge advice leaves live AWS working in a checkout that is not rebuilt | adversarial | resolved (a509f04) |
| F6 | The tests guard one package scope, while the guides promise no network calls | adversarial | accepted-risk: the general network test is SAF-005, Stage 1 |
| F7 | The guide tests read every file in the working folder, tracked or not | adversarial | accepted-risk: it can only fail a local run |
| F8 | Every hunk traces to a task | adversarial | info |
| F9 | `AGENTS.md` still frames the safety rule around calls to an AWS account | project rules | resolved (a509f04) |
| F10 | No findings — compliance | compliance | info |
| F11 | The blocked-phase closing line still asks only for a reply | adversarial | accepted-risk: wording only; a real session asked for the right thing |
| F12 | The warning that an old build keeps live AWS is only in this instance's records | adversarial | resolved (db23967) |

## Not seen yet

- **x64 Linux.** "Build and test" on the pull request runs it.
