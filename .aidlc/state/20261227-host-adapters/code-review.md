# Code review: the Claude Code adapter allows exactly the server's tools

**Result:** the change is ready for a pull request. The reviewer found nothing critical or major, and nine minor points. Six are fixed, three are accepted with a reason, and no question to a person is open.

- **Reviewed:** `git diff main...8bc9932`, the whole change, tests, docs and records included. After it, only this instance's records changed: for F14 and F15, and for the review itself.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. The last one confirmed every fix and added F13 to F15, which are about records and the branch history, so no third pass was made. The reviewer reads and does not run code. The checks below were run for it.

## What the review changed

- **It is now shown that the list decides what is approved.** The real Claude Code ran `list_sources` with `start.sh` as released, and refused it with a copy that lacks this one name (F2, `test-results.md`).
- **The tests that start the server have 2 minutes, not 30 seconds,** as `main` now gives every test (F8).
- **Three older test cases run without Node.js on the path again,** so they still show that a plain start does not need it there (F4).
- **Records:** where the manual has its notice, the source of two decisions, one relationship without a basis, the log of the two real starts, where Linux was run, and a count (F5, F9, F14, F15).

`start.sh` and both guides did not change in the review.

## Checks on the final code

Run on `18e785d`. Only records changed after it.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 2,684 of 2,684 tests pass |
| Build and tests, Linux, `node:22` container, not as root | build passes; 2,683 pass, 1 skipped (it is for macOS only) |
| Trial merge with `main` at `0f5066d` | no conflict; build passes, 2,698 of 2,698 tests pass (macOS) |
| `npm audit` | 0 vulnerabilities |

- **Commit `4815ed3` alone does not build,** because of a type error in a test file. `18e785d` fixes it (F13).
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 2 (what was checked) |
| Adversarial | 0 | 0 | 1 resolved, 2 accepted-risk | 3 (what was checked) |
| Project rules | 0 | 0 | 4 resolved, 1 accepted-risk | 0 |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No vulnerability found — security | security | info | info |
| F2 | The proof that the list decides approval is two sentences in design.md | security | minor | resolved (4815ed3) |
| F3 | `npm test` now depends on a file in the lifecycle state folder | adversarial | minor | accepted-risk |
| F4 | The three old cases of the unchanged-arguments test now run with Node.js on PATH | adversarial | minor | resolved (18e785d) |
| F5 | The manual shows the command for the user's own logs with no notice before it | adversarial | minor | accepted-risk |
| F6 | The seven tests skipped on Linux are not from this change | adversarial | info | info |
| F7 | Criteria and tracing — what was checked | adversarial | info | info |
| F8 | After the merge with main, five new tests carry a 30-second limit that main just removed elsewhere | project rules | minor | resolved (4815ed3) |
| F9 | The knowledge records disagree with the design, and one relationship has no basis | project rules | minor | resolved (4815ed3) |
| F10 | No findings — compliance | compliance | info | info |
| F11 | No findings — security, second pass | security | info | info |
| F12 | Resolved findings confirmed, criteria and tracing checked again | adversarial | info | info |
| F13 | Commit 4815ed3 does not build | project rules | minor | accepted-risk |
| F14 | The log of unattended decisions has no entry for the two real starts in the review phase | project rules | minor | resolved (ac24af5) |
| F15 | The release plan points to a file that does not exist yet, and two lines in the records are out of date | project rules | minor | resolved (ac24af5) |
| F16 | No findings — compliance, second pass | compliance | info | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
