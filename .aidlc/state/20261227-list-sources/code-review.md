# Code review: list the available evidence and its gaps

**Result:** the change is ready for a pull request. No critical or major finding came up. All six minor findings are fixed, and no question to a person is open.

- **Reviewed:** `git diff main...be0a6a5`, the whole change, tests, docs and records included. Only this instance's records changed after it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. The last one found nothing new. It reads and does not run code. The checks below were run for it.

## What the review changed

- **Guides and prompt** now say that `list_sources` has no `coverage`, and that its counts are in the entry of each source. Before, they said that every answer without `coverage` comes from a source that was read in full (F4). The guides also name the three other tools that never have it (F11).
- **The test of the manual** now fails when the manual does not list the tool as available (F2).
- **The records** agree on the benchmark runs (F6).
- **The spec** keeps three outdated sentences for now. This review had first corrected them by editing the finished requirements, which only an amendment may do, so the edit was taken back (F5). Rodrigo decided on 2026-12-29 to merge first. The backlog item `20261229-spec-text-for-list-sources` corrects them later (F12).

No server code changed in the review.

## Checks on the final code

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0, on `be0a6a5` | build passes; 2368 of 2368 tests pass, with the normal limit of 5 seconds and with 60 |
| Build and tests, Linux, `node:22` container (Node 22.24.0), on `be0a6a5` | build passes; 2367 pass, 1 skipped, with a limit of 60 seconds |
| Trial merge of `be0a6a5` with `main` at `120addb` | no conflict. `main` adds only files under `.aidlc/`, so the merged tree was not built or tested |
| `npm run benchmark`, 500,000 events, on `714597d` | loading 6.7 s (target 60 s), slowest search 0.77 s (target 2 s). No server code changed after it |
| `npm audit` | 0 vulnerabilities |
| `evidence/`, `package.json`, `package-lock.json` | unchanged |

- **Tests ran out of time twice during the review.** On an earlier commit, `315f502`, and on the files just before it, `npm test` with the normal limit had one and three failures on a busy laptop. The one was a time limit in `answer-size.test.ts`. The names of the three were not kept. The same commit passed with the longer limit. "Build and test" on GitHub could fail this way too, and the release plan says what to do.
- **The new tests for F2, F4 and F11 fail on the texts before each fix.**
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 (what was checked) |
| Adversarial | 0 | 0 | 1 resolved | 3 (what was checked) |
| Project rules | 0 | 0 | 5 resolved | 3 (what was checked) |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | info |
| F2 | The test of AC-20 for the manual passes without the change | adversarial | minor | resolved (315f502) |
| F3 | No findings — adversarial, beyond F2 | adversarial | info | info |
| F4 | Three texts say that an answer without `coverage` has no unreadable records, and `list_sources` never has `coverage` | project rules | minor | resolved (315f502) |
| F5 | The spec delta of the completed `requirements.md` was edited in place, and no person has to see it | project rules | minor | resolved (315f502) |
| F6 | The records do not agree on which benchmark runs missed the target | project rules | minor | resolved (315f502) |
| F7 | No findings — project rules, beyond F4 to F6 | project rules | info | info |
| F8 | No findings — compliance | compliance | info | info |
| F9 | No findings — security, second pass | security | info | info |
| F10 | No findings — adversarial, second pass | adversarial | info | info |
| F11 | Three guides now say that only `list_sources` has no `coverage`, and three other tools never have it | project rules | minor | resolved (30d5e00) |
| F12 | The release plan still waits for an answer that has been given, and does not say what it was | project rules | minor | resolved (30d5e00) |
| F13 | No findings — project rules, beyond F11 and F12, second pass | project rules | info | info |
| F14 | No findings — compliance, second pass | compliance | info | info |
| F15 | No findings — security, third pass | security | info | info |
| F16 | No findings — adversarial, third pass | adversarial | info | info |
| F17 | No findings — project rules, third pass | project rules | info | info |
| F18 | No findings — compliance, third pass | compliance | info | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
