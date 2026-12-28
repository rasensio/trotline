# Code review: hide secrets, stay offline and handle large bundles

**Result:** no critical finding. Both major findings are fixed, each with a test. Of twelve minor findings, ten are fixed and two are accepted with a reason. Nothing is left for a later phase.

- **Reviewed:** `git diff main...594c80d`, the whole change, tests, docs and records included. Only this instance's records changed after it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, four passes. It reads and does not run code. The checks below were run for it, and each suspicion about behaviour was run before anything was changed.

The two major findings:

- **F1:** a password in quotes written as `\'`, as PHP, Python and JavaScript log them, was shown.
- **F15:** the first fix for URL passwords (F2) hid the port of a URL that has no password. The second pass found it before release.

## Limits that stay

`docs/ARCHITECTURE.md`, "Hiding secrets", lists what is not found. The review added these to it:

- Some URL passwords with a `/`, `?` or `#` that is not percent-encoded.
- With many searches, a caller can work out a hidden value in a field that filters search, one character at a time.

## Checks on the final code

Run on `594c80d`. The benchmark ran on `b4ec34c`, which has the same code.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 1782 of 1782 tests pass |
| Build and tests, Linux, `node:22` container (Node 22.24.0), clean clone after `npm ci` | build passes; 1781 pass, 1 skipped. The skipped test runs on macOS only |
| Trial merge with `main` at `204d104` | no conflict; build passes; 1791 of 1791 tests pass |
| `npm run benchmark`, 500,000 events | loading 5.7 s (target 60 s), slowest search 0.22 s (target 2 s), peak memory 1.2 GB |
| `npm audit` | 0 vulnerabilities |
| `evidence/`, `evaluation/reference-results/`, `package-lock.json` | unchanged |

The tests for the fixes of behaviour fail on the code before each fix. The project has no lint or docs check, and `verify.command` is not set, so there is no test receipt.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 1 resolved | 7 resolved, 1 accepted-risk | 4 open (what was checked) |
| Adversarial | 0 | 1 resolved | 2 resolved, 1 accepted-risk | 4 open (what was checked) |
| Project rules | 0 | 0 | 1 resolved | 4 open (what was checked) |
| Compliance | 0 | 0 | 0 | 4 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | A setting whose value starts with an escaped single quote is never hidden | security | resolved (9332197), with a test |
| F2 | A URL password with `/`, `?` or `#` in it is shown whole | security | resolved (9332197), with a test |
| F3 | Some named secrets are missed, or the wrong text is hidden and counted | security | resolved (9332197), with a test |
| F4 | Substring filters let a caller recover a hidden value | security | resolved (9332197), docs only |
| F5 | Hiding in answers is a convention of each tool | security | resolved (9332197), with a test |
| F6 | The offline check does not see a process that the code waits for | security | resolved (9332197), with a test |
| F7 | What the security pass covered | security | info |
| F8 | The scorer no longer flags a secret key on the line after its name | adversarial | resolved (9332197), with a test |
| F9 | Hunks traced, criteria checked, and claims compared | adversarial | info |
| F10 | The decision register disagrees with the design | project rules | resolved (9332197), records only |
| F11 | What the project-rules pass covered | project rules | info |
| F12 | No findings — compliance | compliance | info |
| F13 | F1 to F6 confirmed, second pass | security | info |
| F14 | A password that begins with a bracket is shown where the code before the fix hid it | security | resolved (b4ec34c), with a test |
| F15 | A URL with a port and no `@` loses the port, and it is counted as a password | adversarial | resolved (b4ec34c), with a test |
| F16 | Behind an escaped quote, `null` or a number is still hidden and counted | adversarial | resolved (b4ec34c), with a test |
| F17 | F8 confirmed, hunks traced, second pass | adversarial | info |
| F18 | F10 confirmed, project rules, second pass | project rules | info |
| F19 | No findings — compliance, second pass | compliance | info |
| F20 | F14 confirmed, third pass | security | info |
| F21 | The guides state the URL rule more narrowly than the code works | security | resolved (be74ecf), docs only |
| F22 | F15, F16 and F8 confirmed, third pass | adversarial | info |
| F23 | `null` or a number is still counted when an escaped line break or the punctuation of a sentence follows | adversarial | accepted-risk: a false count in rare text; no secret is shown |
| F24 | Project rules, third pass | project rules | info |
| F25 | No findings — compliance, third pass | compliance | info |
| F26 | F21 confirmed, fourth pass | security | info |
| F27 | A URL password whose first part ends in punctuation also stays | security | accepted-risk: rare, never hidden before, and the guide says that such a password is not always found |
| F28 | The reason for F23 holds, records compared, fourth pass | adversarial | info |
| F29 | Project rules, fourth pass | project rules | info |
| F30 | No findings — compliance, fourth pass | compliance | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
