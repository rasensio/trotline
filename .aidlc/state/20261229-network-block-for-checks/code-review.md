# Code review: a tested way to run the checks without a network

**Result:** the change is ready for a pull request. Nothing critical or major was found in three passes. Of eight minor points, seven are fixed and one is accepted. No question to a person is open: Rodrigo answered question 1, and amendment 1 builds the answer, so the block now also stops name lookups.

- **Reviewed:** `git diff main...ff439d1`, the whole change, records included. This was the third pass, and the first after amendment 1. It confirmed the earlier fixes and found F13 to F15.
- **Not read by a reviewer:** the fixes of F14 and F15 (`ed36f4d`). They change four sentences in the records of this instance. `AGENTS.md` is as the reviewer read it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`. It reads and does not run the tests. The checks below were run for it.

## What the last pass changed

- **The release plan says when to stop** (F14). After the merge with `main`, the code block runs once more. If a test fails under the rules, no pull request is opened.
- **Two records point to the right trial of a local proxy** (F15): the one under the three rules, in `test-results.md`.
- **One wording stays** (F13). `AGENTS.md` says that looking up a name fails, but `localhost` is still found. Nothing gets out because of it.

## Checks

Run on `ff439d1`, on macOS 27.2.1 with Node 24.15.0. Only records of this instance changed after it.

| Check | Result |
|---|---|
| The code block of `AGENTS.md` in a file run by `zsh`, with `npm run build` and `npm test` | exit 0; `EPERM` first, then 114 files and 4,027 tests pass |
| The block with rules known to be open | `CONNECTED`, exit 1, checks did not start |
| `dns.lookup("example.org")` | `ENOTFOUND` under the rules, an address without them |
| `npx tsc --noEmit` | exit 0 |
| `npm audit` | 0 vulnerabilities |

- **Run on `e9143a2` only,** with the same `AGENTS.md`: the block in `bash`, pasted into an interactive `zsh`, and inside another sandbox (`test-results.md`).
- **Not run with the newest `main`.** `origin/main` has 231 commits that this branch does not have. A trial merge found no conflict. The release plan merges them and runs the block again.
- **Linux with Node 22 was not run.** "Build and test" on the pull request does it.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 2 |
| Adversarial | 0 | 0 | 6 resolved, 1 accepted-risk | 3 |
| Project rules | 0 | 0 | 0 | 3 |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | The stated limit names only name lookups, but the rules also let traffic out through any local service | security | minor | resolved (2d24289) |
| F2 | The section does not name the result an agent gets inside its own sandbox | adversarial | minor | resolved (2d24289) |
| F3 | The block as written was recorded only from a script file run by `zsh` | adversarial | minor | resolved (1db3490) |
| F4 | The release plan puts the person's answer before the pull request that waits for it | adversarial | minor | resolved (2d24289) |
| F5 | No findings — adversarial, criteria and hunk tracing | adversarial | info | info |
| F6 | No findings — project rules | project rules | info | info |
| F7 | No findings — security, second pass | security | info | info |
| F8 | Three sentences in the records were not brought in line with the fixes | adversarial | minor | resolved (3a2b126) |
| F9 | No findings — adversarial, second pass | adversarial | info | info |
| F10 | No findings — project rules, second pass | project rules | info | info |
| F11 | No findings — compliance | compliance | info | info |
| F12 | No findings — security, after amendment 1 | security | info | info |
| F13 | "Looking up a name fails" is wider than the recorded results: `localhost` is still found | adversarial | minor | accepted-risk |
| F14 | The release plan's new step 2 does not say what follows when the run fails | adversarial | minor | resolved (ed36f4d) |
| F15 | Two records still point to a four-rule trial that `test-results.md` no longer holds | adversarial | minor | resolved (ed36f4d) |
| F16 | No findings — adversarial, after amendment 1 | adversarial | info | info |
| F17 | No findings — project rules, after amendment 1 | project rules | info | info |
| F18 | No findings — compliance, after amendment 1 | compliance | info | info |
