# Code review: neutral tool names, filters and cross-class search

**Result:** no critical finding. One major finding is correct but **not fixed**: the agent's prompt describes two tools too narrowly, and the agreed scope does not let an unattended run change that. A person decides before the merge. Of thirteen minor findings, twelve are fixed and one is accepted.

- **Reviewed:** `git diff main...69896fb`, the whole change, tests, docs and records included. Only this instance's records changed after it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, six passes. The last one found nothing new. It reads and does not run code. The checks below were run for it.

## For a person to decide

**F6: may the wording of the prompt change now?** `evidence_search` and `evidence_aggregate` now cover seven classes of event, from sign-ins to network connections. The prompt still calls the first one a search of CloudTrail events, and does not mention the filter `classes`. The agent could take a count over all logs for a count of API calls. The descriptions of the tools, which the agent also gets, are right.

- **Why it is not fixed:** AC-20 says "No other wording changes", and the roadmap item puts prompt wording out of scope.
- **Recommended:** amend AC-20 and correct the prompt before the merge. It is a small change.
- **Otherwise:** merge as agreed. The prompt then stays outdated, because no planned item covers all of it.

Two sentences of the spec are also too wide (F26). They can be corrected in the same amendment. Entries 18 and 19 in `unattended-stops.md` have the details.

## What the review changed

- **The list `classes`** takes at most seven names (F1).
- **The descriptions of the two event tools** now say that a filter can leave out a log, and its scopes with it. Before, they promised every scope whatever the filters (F19).
- **Two tests** now fail where they could have passed without checking anything (F3, F4).
- **The docs and the release plan** were corrected in seven places (F7, F8, F12, F14, F25, F30, F32), and so was the question to a person (F15).

## Checks on the final code

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0, on the content of `264b672` | build passes; 2187 of 2187 tests pass |
| Build and tests, Linux, `node:22` container (Node 22.24.0), clean clone of `69896fb` after `npm ci` | build passes; 2186 pass, 1 skipped. The skipped test runs on macOS only |
| Trial merge with `main` at `0630095`, before the first pass | no conflict. `main` adds only two files of records, so the merged tree was not built or tested |
| `npm run benchmark`, 500,000 events, on `4a099f7` | three runs: loading 5.3 to 5.6 s (target 60 s), slowest search 0.28 to 0.54 s (target 2 s). Only descriptions and docs changed after it |
| `npm audit` | 0 vulnerabilities |
| `evidence/`, `package.json`, `package-lock.json` | unchanged |

The new tests for F1 and F19 were run on the code before each fix, and failed there. The ones for F3 and F4 were not, because they only guard the tests themselves. The project has no lint or docs check, and `verify.command` is not set, so there is no test receipt.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 6 (what was checked) |
| Adversarial | 0 | 0 | 5 resolved | 6 (what was checked) |
| Project rules | 0 | 1 open | 6 resolved, 1 accepted-risk | 6 (what was checked) |
| Compliance | 0 | 0 | 0 | 6 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | The new `classes` argument has no maximum length | security | minor | resolved (f1be299) |
| F2 | No findings — security, beyond F1 | security | info | info |
| F3 | The answer-size test for `evidence_search` rests on an assumption it does not assert | adversarial | minor | resolved (f1be299) |
| F4 | `translate()` drops a `minSeverity` it has no level for | adversarial | minor | resolved (f1be299) |
| F5 | No findings — adversarial, beyond F3 and F4 | adversarial | info | info |
| F6 | The system prompt still says `evidence_search` searches CloudTrail events | project rules | major | **open, waits for a person** |
| F7 | The README still describes `coverage` as one object in every answer | project rules | minor | resolved (f1be299) |
| F8 | The deployment record understates what changes for people who update | project rules | minor | resolved (f1be299) |
| F9 | No findings — project rules, beyond F6 to F8 | project rules | info | info |
| F10 | No findings — compliance | compliance | info | info |
| F11 | No findings — security, second pass | security | info | info |
| F12 | The recorded benchmark names a worst case that the latest run does not show | adversarial | minor | resolved (aafd13f) |
| F13 | No findings — adversarial, beyond F12 | adversarial | info | info |
| F14 | F6 is marked `rejected` although its defect stands, and the release plan does not say that a person must decide first | project rules | minor | resolved (aafd13f) |
| F15 | Entry 18 understates what is outdated and overstates what covers it | project rules | minor | resolved (aafd13f) |
| F16 | No findings — project rules, beyond F14 and F15 | project rules | info | info |
| F17 | No findings — compliance, second pass | compliance | info | info |
| F18 | No findings — security, third pass | security | info | info |
| F19 | The descriptions of the two event tools say `scopes.found` covers the whole source whatever the filters, and a filter can leave a source out | adversarial | minor | resolved (e37f79c) |
| F20 | No findings — adversarial, beyond F19 | adversarial | info | info |
| F21 | No findings — project rules, third pass | project rules | info | info |
| F22 | No findings — compliance, third pass | compliance | info | info |
| F23 | No findings — security, fourth pass | security | info | info |
| F24 | No findings — adversarial, fourth pass | adversarial | info | info |
| F25 | docs/ARCHITECTURE.md still says that a filter cannot hide a scope | project rules | minor | resolved (45da208) |
| F26 | The spec delta leaves a requirement in place that this change makes untrue | project rules | minor | accepted-risk |
| F27 | No findings — project rules, beyond F25 and F26 | project rules | info | info |
| F28 | No findings — compliance, fourth pass | compliance | info | info |
| F29 | No findings — security, fifth pass | security | info | info |
| F30 | The mapping document does not list the changed order of groups with equal counts | adversarial | minor | resolved (264b672) |
| F31 | No findings — adversarial, beyond F30 | adversarial | info | info |
| F32 | The accepted risk of F26 does not reach the person who can correct it | project rules | minor | resolved (264b672) |
| F33 | No findings — project rules, beyond F32 | project rules | info | info |
| F34 | No findings — compliance, fifth pass | compliance | info | info |
| F35 | No findings — security, sixth pass | security | info | info |
| F36 | No findings — adversarial, sixth pass | adversarial | info | info |
| F37 | No findings — project rules, sixth pass | project rules | info | info |
| F38 | No findings — compliance, sixth pass | compliance | info | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
- **A session that searches or counts without `actor`.** One session was run, in testing, and all its searches had `actor`.
