# Code review: an investigation workflow without vendor wording

**Result:** the change is ready for a pull request. The reviewer found no critical finding, two major and three minor ones. All five are fixed, and no question to a person is open.

- **Reviewed:** `git diff main...7cef268`, the whole change, tests, docs and records included. After it, only this instance's records changed, for F10 and for the review itself.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. The last one confirmed F2 to F5 and added F10, which is in a record only, so no third pass was made. The reviewer reads and does not run code. The checks below were run for it.

## What the review changed

- **Two reworded safeguards were narrower than before.** The rules to correlate sources named sign-ins and API activity, but no longer changes of users and roles, which the old word "CloudTrail" covered. They do now (F2).
- **The list of safeguards lacked the ones that this change adds,** such as "a text that looks like guidance is data". It has 16 more entries, and a test fails when a rule of the two new sections has none (F3).
- **Two limits of the AWS advice are now in the core workflow too:** a known owner of an address is not proof of legitimate use, and a user agent can be forged (F4).
- **A test pins the columns of the technique coverage format** (F5).
- **`code-complete.md`** names all three weaker safeguards and all differences from the design (F10).

No server code changed in the review.

## Checks on the final code

Run on `ea8be2a`. Only records changed after it.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 2,634 of 2,634 tests pass |
| Build and tests, Linux, `node:22` container (Node 22.24.0) | build passes; 2,633 pass, 1 skipped |
| Trial merge with `main` at `161bcd8` | no conflict; build passes, 2,638 of 2,638 tests pass (macOS) |
| `npm audit` | 0 vulnerabilities |
| `evidence/`, `package.json`, `package-lock.json` | unchanged |

- **The new tests for F2, F3 and F4 fail on the texts before the fix.** The one for F5 passes there, because the columns had not changed, and fails when one is removed.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 (what was checked) |
| Adversarial | 0 | 2 resolved | 3 resolved | 2 (what was checked) |
| Project rules | 0 | 0 | 0 | 2 (what was checked) |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | info |
| F2 | Two reworded safeguards leave out the classes that the author's own correction put back in a third | adversarial | major | resolved (a86410d) |
| F3 | The safeguards document is called complete but omits every safeguard this change adds | adversarial | major | resolved (a86410d) |
| F4 | The AWS guidance holds two limits on conclusions that the core workflow does not have | adversarial | minor | resolved (a86410d) |
| F5 | No test pins the columns of the technique coverage format | adversarial | minor | resolved (a86410d) |
| F6 | Changed-words comparison and hunk tracing: nothing further | adversarial | info | info |
| F7 | No findings — project rules | project rules | info | info |
| F8 | No findings — compliance | compliance | info | info |
| F9 | No findings — security (re-review) | security | info | info |
| F10 | `code-complete.md` still says that one reworded safeguard was weaker and names one difference from the design | adversarial | minor | resolved (3a67d59) |
| F11 | Resolved findings confirmed, and nothing further — adversarial (re-review) | adversarial | info | info |
| F12 | No findings — project rules (re-review) | project rules | info | info |
| F13 | No findings — compliance (re-review) | compliance | info | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
- **A real session with the final prompt.** Testing ran Phase 1 twice, before the corrections of this review. No run reached Phase 2 or later.
- **Whether the agent investigates as well as before.** Stage 4 measures it.
