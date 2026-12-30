# Code review: read the guidance on changing a feature at the start of each phase

**Result:** the change is ready for a pull request. The review found nothing critical or major, and two minor points. One is fixed and one is an accepted risk. No question to a person is open.

- **Reviewed:** `git diff main...f0aab77`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **F2:** the name of the wording tests said that they cover AC-4, "the page itself does not change". They also pass for a changed page that keeps their phrases. The name and `test-results.md` no longer say so: the diff shows AC-4.

## Accepted risk

- **F3:** the new knowledge entry `guidance-read-on-entry` and a line `metadata: {}` trace to no task or criterion. Both are accurate, change no behaviour and are named in `code-complete.md`.

## Checks on the final code

Run on `e7829e1`, on macOS with Node 24.15.0. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | exit 0; 101 files, 3,527 of 3,527 tests pass |
| `npm audit` | 0 vulnerabilities |
| `guidance.test.ts` with the index of `main` | the AC-1 test fails, the other 15 pass, as they should |
| `guidance.test.ts` with `mermaid-diagrams.md` not on-demand | the AC-5 test fails, the other 15 pass, as they should |

- **Linux with Node 22 was not run.** "Build and test" on the pull request does it.
- **`aidlc update` was not run,** so whether it writes anything different because of the new index is not confirmed (F8).
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 |
| Adversarial | 0 | 0 | 1 resolved, 1 accepted-risk | 2 |
| Project rules | 0 | 0 | 0 | 2 |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | open |
| F2 | The AC-4 tag is on tests that do not show the page is unchanged | adversarial | minor | resolved (e7829e1) |
| F3 | Two hunks in the knowledge entries trace to no task or criterion | adversarial | minor | accepted-risk |
| F4 | No further findings — adversarial | adversarial | info | open |
| F5 | No findings — project rules | project rules | info | open |
| F6 | No findings — compliance | compliance | info | open |
| F7 | No findings — security, re-review | security | info | open |
| F8 | No new findings — adversarial, re-review | adversarial | info | open |
| F9 | No findings — project rules, re-review | project rules | info | open |
| F10 | No findings — compliance, re-review | compliance | info | open |

An `info` block says what was checked. Its "open" asks for nothing.
