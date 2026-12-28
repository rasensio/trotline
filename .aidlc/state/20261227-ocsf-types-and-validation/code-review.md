# Code review: OCSF event types, schema validation and the AWS mapping

**Result:** no critical finding. Three major findings, all in the mapping document, are fixed with tests and confirmed by a later pass. Of 11 minor findings, eight are fixed, two are accepted with a reason and one was rejected. The running tools do not change.

- **Reviewed:** `git diff main...092dfe2`, the whole change, tests, docs and records included. Only this instance's records changed after it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes
- **Checks on `092dfe2`:** build and all 433 tests pass on macOS (Node 24.15.0) and in an arm64 Linux container (Node 22). `npm audit` reports no vulnerabilities.
- **With `main`:** a trial merge with `8401823` has no conflicts, and its build and 441 tests pass.
- **Schema copy:** a rebuild from the pinned OCSF source gives identical files.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 2 open (nothing found) |
| Adversarial | 0 | 3 resolved | 7 resolved, 2 accepted-risk, 1 rejected | 3 open (every change traces to a task; fixes confirmed) |
| Project rules | 0 | 0 | 0 | 3 open (nothing found) |
| Compliance | 0 | 0 | 0 | 3 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | The update command trusts paths and names from the OCSF checkout | security | resolved (f3fb18b), with tests |
| F2 | `mutatingOnly` cannot be answered from `activity_id` alone | adversarial | resolved (f3fb18b), with a test |
| F3 | The list of differences from today misses some that the code shows | adversarial | resolved (f3fb18b), with tests |
| F4 | The rule that makes a failed sign-in a Failure is not written | adversarial | resolved (f3fb18b), with a test |
| F5 | The `sourceIP` grouping row contradicts the differences table | adversarial | resolved (f3fb18b), with a test |
| F6 | `resourceType` maps to a list without saying what it holds | adversarial | resolved (f3fb18b) |
| F7 | `test-results.md` lists two security tests that did not exist | adversarial | resolved (f3fb18b), by adding them |
| F8 | The build result is not confirmed | adversarial | rejected: the build had passed; the reviewer was asked before that was known |
| F9 | Every hunk traces to a task | adversarial | info |
| F10 | No findings — project rules | project rules | info |
| F11 | No findings — compliance | compliance | info |
| F12 | No findings — security, second pass | security | info |
| F13 | Adding a key or a policy was recorded as creating a user or role | adversarial | resolved (624f14e), with tests |
| F14 | Failed sign-in steps other than `ConsoleLogin` were marked as succeeded | adversarial | resolved (624f14e), with a test |
| F15 | Two more differences from today are not in the list | adversarial | resolved (624f14e), with tests |
| F16 | The answer's `account` is mapped to a field of each event | adversarial | resolved (624f14e), with a test |
| F17 | Earlier findings confirmed | adversarial | info |
| F18 | No findings — project rules, second pass | project rules | info |
| F19 | No findings — compliance, second pass | compliance | info |
| F20 | No findings — security, third pass | security | info |
| F21 | An IAM change or console sign-in marked `readOnly: true` gets an activity that is wrong for its class | adversarial | accepted-risk: it takes an altered or hand-made record, and none is converted yet |
| F22 | The `errorsOnly` difference names console sign-ins only | adversarial | accepted-risk: the full rule is in "What `status_id` says" |
| F23 | F13 to F16 confirmed, and all 48 IAM calls checked | adversarial | info |
| F24 | No findings — project rules, third pass | project rules | info |
| F25 | No findings — compliance, third pass | compliance | info |

## Not seen yet

- **x64 Linux.** "Build and test" on the pull request runs it.
