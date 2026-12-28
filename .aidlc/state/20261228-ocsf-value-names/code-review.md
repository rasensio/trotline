# Code review: official names for OCSF numbers

**Result:** no critical and no major finding. Both minor findings are fixed. They were wrong statements in documents and records; the code did not change in review.

- **Reviewed:** `git diff main...30047d0`, the whole change, tests, documents and records included. Only this instance's records changed after it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes

## Checks on the final code

All on `30047d0`.

| Check | Result |
|---|---|
| macOS, Node 24.15.0: clean, build, `npm test` | exit 0; 747 of 747 tests pass |
| Linux arm64, `node:22` container (Node 22.24.0), clean clone: `npm ci`, build, `npm test` | exit 0; 746 tests pass, 1 skipped |
| `npm run ocsf:update` on the pinned OCSF commit, in a clean clone | no difference |
| `npm audit` | 0 vulnerabilities |

The project has no lint or docs check, and `verify.command` is not set, so there is no test receipt.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 open (nothing found) |
| Adversarial | 0 | 0 | 2 resolved | 6 open (what was checked; fixes confirmed) |
| Project rules | 0 | 0 | 0 | 3 open (nothing found) |
| Compliance | 0 | 0 | 0 | 3 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | README and NOTICE say the type names are "kept", but the build script composes them | adversarial | resolved (588659c), with a test of the wording |
| F3 | The rebuild from the OCSF source has no check result in this pass | adversarial | info; run for the second and third pass, no difference |
| F4 | Correctness, criteria, tests, records and hunk tracing: nothing else | adversarial | info |
| F5 | No findings — project rules | project rules | info |
| F6 | No findings — compliance | compliance | info |
| F7 | No findings — security, second pass | security | info |
| F8 | F2 confirmed | adversarial | info |
| F9 | Two knowledge entries say every allowed value has a name | adversarial | resolved (d9543a4), records only |
| F10 | Correctness and the rest, second pass: nothing else | adversarial | info |
| F11 | No findings — project rules, second pass | project rules | info |
| F12 | No findings — compliance, second pass | compliance | info |
| F13 | No findings — security, third pass | security | info |
| F14 | F2 and F9 confirmed | adversarial | info |
| F15 | Correctness and the rest, third pass: nothing else | adversarial | info |
| F16 | No findings — project rules, third pass | project rules | info |
| F17 | No findings — compliance, third pass | compliance | info |

## Not seen yet

- **x64 Linux.** "Build and test" on the pull request runs it.
