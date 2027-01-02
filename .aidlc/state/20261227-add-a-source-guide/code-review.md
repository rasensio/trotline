# Code review: a guide for adding a source

**Result:** the code is ready for a pull request. The review found no critical or major fault and twelve minor ones, and all twelve are fixed. **The merge waits for the trial by a person,** entry 5 in `unattended-stops.md`, which nobody has done yet.

- **Reviewed:** `git diff main...a5bfdcf`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the tests. The checks below were run for it.

## What changed in the review phase

- **`main` was merged first.** It now lets `catalog_lookup` find an event with its service before it, and the guide said that this does not work. Step 6 of the guide has the line to add (entry 15 in `unattended-stops.md`).
- **A test of the Okta pack was corrected.** It failed for every new source that links a technique of Okta, as the guide's own example does (entry 16).
- **The guide (F5, F8, F9, F11, F17)** explains three more words, names the activity List, says where all activities are, and has a real check in step 4 and distinct link texts.
- **The tests (F1, F6, F7)** refuse a file of the guide outside the project, allow another source with an event of the same name, and report the output of a program that they stop.
- **The records (F3, F4, F12, F15)** say what was run and where the design differs now.

## Worth knowing before the merge

- **`npm test` runs the code in the guide.** Review a change to its code blocks as a change to code.
- **No stored answer changed,** so none needs approval.
- **No agent has tried the guide since the changes made here.** Tests follow its code, but not its text.

## Checks on the final code

Run on `2767183`. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build`, `npx tsc --noEmit` | exit 0 |
| `npm test`, macOS, Node.js 24, in three parts | exit 0; 124 files, 4,886 tests pass |
| `npm test`, Linux, Node.js 22, fresh clone, in three parts | exit 0; 4,875 pass, 11 skipped, as on `main` |
| `npm audit` | 0 vulnerabilities |
| The commands of the guide in a clone from GitHub, at `91cd741` | exit 0; 4,895 tests pass with the added source |

**No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 3 |
| Adversarial | 0 | 0 | 8 resolved | 3 |
| Project rules | 0 | 0 | 3 resolved | 1 |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | The text of the guide is run by `npm test`, and its paths are not kept inside the copy | security | minor | resolved (91cd741) |
| F2 | Trust boundaries that the diff touches | security | info | open |
| F3 | AC-3 is not met for every command as written, and not at the reviewed code | adversarial | minor | resolved (91cd741) |
| F4 | Two records say more than was done | adversarial | minor | resolved (91cd741) |
| F5 | The guide's lists of activities and its rule for `readOnly` are narrower than the code | adversarial | minor | resolved (91cd741) |
| F6 | The tests of the example fail when a real source links an event of the same name to another technique | adversarial | minor | resolved (91cd741) |
| F7 | A program that is stopped at the time limit may never report | adversarial | minor | resolved (91cd741) |
| F8 | The test for "each step says how to see that it worked" passes for a step that says there is no check | adversarial | minor | resolved (91cd741) |
| F9 | "Tool", "agent" and "analyst" are used without an explanation or a link | adversarial | minor | resolved (91cd741) |
| F10 | Hunk trace, and tests read for passing with the code removed | adversarial | info | open |
| F11 | Two links in the table of words have the same text, "its website" | project rules | minor | resolved (91cd741) |
| F12 | The `design.md` of the instance still describes the lookup and the list of shared files as before the two merges | project rules | minor | resolved (91cd741) |
| F13 | No findings — compliance | compliance | info | open |
| F14 | No findings — security, re-review | security | info | open |
| F15 | Two records do not name what the first review pass changed | adversarial | minor | resolved (2767183) |
| F16 | Fixes confirmed, hunk trace and statements against the code, re-review | adversarial | info | open |
| F17 | The fix of F5 added a second link with the text "The website of OCSF", to another page | project rules | minor | resolved (2767183) |
| F18 | No findings — compliance, re-review | compliance | info | open |
| F19 | No findings — security, last re-review | security | info | open |
| F20 | No findings — adversarial, last re-review | adversarial | info | open |
| F21 | No findings — project rules, last re-review | project rules | info | open |
| F22 | No findings — compliance, last re-review | compliance | info | open |

An `info` block says what was checked. Its "open" asks for nothing.
