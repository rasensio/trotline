# Code review: neutral tool names, filters and cross-class search

**Result:** the change is ready for a pull request. No finding is open. The one major finding, F6, is fixed: Rodrigo decided to correct the agent's prompt before the merge, and amendment 1 did it. All fourteen minor findings are fixed too.

- **Reviewed:** `git diff main...54d3665`, the whole change, tests, docs and records included. Only this instance's records changed after it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, eight passes. The last one found nothing new. It reads and does not run code. The checks below were run for it.

## What the review changed

- **The prompt** now says that `evidence_search` and `evidence_aggregate` cover seven classes of event, how `classes` limits them, and what the answer covers. Before, it called the first one a search of CloudTrail events, so the agent could take a count over all logs for a count of API calls (F6).
- **Two requirements in the spec delta** now say that a filter can leave out a source and its scopes, and that `coverage` is a list in these two tools (F26).
- **The list `classes`** takes at most seven names (F1).
- **The descriptions of the two event tools** say that a filter can leave out a log, and its scopes with it. Before, they promised every scope whatever the filters (F19).
- **Two tests** now fail where they could have passed without checking anything (F3, F4), and the tests for F6 name it (F41).
- **The docs and the release plan** were corrected in seven places (F7, F8, F12, F14, F25, F30, F32), and so was the question to a person (F15).

## Checks on the final code

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0, on `54d3665` | build passes; 2216 of 2216 tests pass |
| Build and tests, Linux, `node:22` container (Node 22.24.0), on `54d3665` | build passes; 2215 pass, 1 skipped. The skipped test runs on macOS only |
| Trial merge of `9c0dea7` with `main` at `0630095` | no conflict. `main` adds only two files of records, so the merged tree was not built or tested |
| `npm run benchmark`, 500,000 events, on `9c0dea7` | loading 5.8 s (target 60 s), slowest search 0.36 s (target 2 s). No server code changed after it |
| `npm audit` | 0 vulnerabilities |
| `evidence/`, `package.json`, `package-lock.json` | unchanged |

- **One result was close to its target.** Two earlier benchmark runs, in testing, took 1.63 and 1.79 s for the slowest search. The laptop was busy, which is the likely cause but was not proven.
- **The new tests for F1, F6 and F19 fail on the code before each fix.** For F6, 28 tests fail with the earlier prompt. The tests for F3 and F4 were not tried this way, because they only guard the tests themselves.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 8 (what was checked) |
| Adversarial | 0 | 0 | 5 resolved | 8 (what was checked) |
| Project rules | 0 | 1 resolved | 8 resolved | 8 (what was checked) |
| Compliance | 0 | 0 | 0 | 8 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | The new `classes` argument has no maximum length | security | minor | resolved (f1be299) |
| F2 | No findings — security, beyond F1 | security | info | info |
| F3 | The answer-size test for `evidence_search` rests on an assumption it does not assert | adversarial | minor | resolved (f1be299) |
| F4 | `translate()` drops a `minSeverity` it has no level for | adversarial | minor | resolved (f1be299) |
| F5 | No findings — adversarial, beyond F3 and F4 | adversarial | info | info |
| F6 | The system prompt still says `evidence_search` searches CloudTrail events | project rules | major | resolved (649a4f2) |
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
| F26 | The spec delta leaves a requirement in place that this change makes untrue | project rules | minor | resolved (663bc05) |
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
| F39 | No findings — security, seventh pass | security | info | info |
| F40 | No findings — adversarial, seventh pass | adversarial | info | info |
| F41 | F6 is marked `resolved`, and no test cites it | project rules | minor | resolved (5465bba) |
| F42 | No findings — project rules, beyond F41 | project rules | info | info |
| F43 | No findings — compliance, seventh pass | compliance | info | info |
| F44 | No findings — security, eighth pass | security | info | info |
| F45 | No findings — adversarial, eighth pass | adversarial | info | info |
| F46 | No findings — project rules, eighth pass | project rules | info | info |
| F47 | No findings — compliance, eighth pass | compliance | info | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
