# Code review: tell the agent how to recognise a failed sign-in

**Result:** no critical and no major finding. Both minor findings are fixed. The review changed one test and records; the agent's instructions are as implementation left them.

- **Reviewed:** `git diff main...b28b671`, the whole change, tests and records included. After it, only this instance's records changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run code; the checks below were run for it.

## For the owner

- **The effect on a real agent run is not measured.** The roadmap item accepts this.
- **The test does not find every contradiction.** It rejects any mention of the error code outside the rule, but not the same mistake in other words, such as "a sign-in with no error succeeded".
- **Whoever rewords the rule must also change the test**, because it compares whole sentences. `20261227-neutral-workflow` will have to do this.

## Checks on the final code

Each was run on `b28b671`, except the last two. Those ran on `a85e0d8`; only records changed after it.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 1029 of 1029 tests pass |
| `npm audit` | 0 vulnerabilities |
| `compose-prompt.sh` run again | no difference |
| Tool code, stored reference results, evidence, `docs/` and package files | unchanged since the branch left `main` |
| Trial merge with `main` (`f03c682`), in a temporary clone | no conflict; build passes; 1278 of 1278 tests pass |
| A wrong sentence added to the rule in each file, and the old text put back, in a temporary copy | a test fails each time |

The project has no lint or docs check, and `verify.command` is not set, so there is no test receipt.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 open (nothing found) |
| Adversarial | 0 | 0 | 2 resolved | 3 open (what was checked; fixes confirmed) |
| Project rules | 0 | 0 | 0 | 3 open (nothing found) |
| Compliance | 0 | 0 | 0 | 3 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | A sentence added to the rule's own list item is not caught by the AC-5 test | adversarial | resolved (2185f82), with two test cases |
| F3 | Every hunk traces to a task, and the criteria are met | adversarial | info |
| F4 | No findings — project rules | project rules | info |
| F5 | No findings — compliance | compliance | info |
| F6 | No findings — security, re-review | security | info |
| F7 | F2 is fixed by 2185f82, with its test | adversarial | info |
| F8 | The fix left the earlier reasoning and test counts in three records | adversarial | resolved (03ecfd2), records only |
| F9 | No findings — project rules, re-review | project rules | info |
| F10 | No findings — compliance, re-review | compliance | info |
| F11 | No findings — security, third pass | security | info |
| F12 | No findings — adversarial, third pass | adversarial | info |
| F13 | No findings — project rules, third pass | project rules | info |
| F14 | No findings — compliance, third pass | compliance | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it. It is also the first run on Linux.
