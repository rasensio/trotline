# Code review: a tested way to run the checks without a network

**Result:** the change is ready for a pull request. The review found nothing critical or major, and five minor points. All five are fixed. **One question to a person is open and holds the merge:** question 1 in `requirements-questions.md`, whether the block should also stop name lookups.

- **Reviewed:** `git diff main...e17497b`, the whole change, records included. The last pass confirmed the fixes of F1 to F4 and found F8. After it, only records of this instance changed, among them the three sentences of F8, so no reviewer has read that fix.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **`AGENTS.md` says what the rules do not stop** (F1). They refuse direct connections only. A trial through a small forwarder on this computer reached `1.1.1.1` although the first line would say `EPERM`. AC-5 now asks for this limit too (`unattended-stops.md`, entry 15). The rules are the same.
- **`AGENTS.md` explains the message of a shell that is already in a sandbox** (F2), which an agent can meet.
- **The code block was run as written in two more ways** (F3): in `bash`, and pasted into an interactive `zsh`.
- **The release plan opens the pull request before the open question is answered** (F4), and only the merge waits.

## Checks on the final code

Run on `2d24289`, on macOS 27.2.1 with Node 24.15.0. Only records of this instance changed after it.

| Check | Result |
|---|---|
| The code block of `AGENTS.md` in `bash`, with `npm run build` and `npm test` | exit 0; `EPERM` first, then 114 files and 4,027 tests pass |
| The same, pasted into an interactive `zsh` | the same |
| The block with rules known to be open | `CONNECTED`, exit 1, checks did not start |
| The block inside another sandbox | exit 71, checks did not start |
| `npx tsc --noEmit` | exit 0 |
| `npm audit` | 0 vulnerabilities |

- **Linux with Node 22 was not run.** "Build and test" on the pull request does it.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 1 |
| Adversarial | 0 | 0 | 4 resolved | 2 |
| Project rules | 0 | 0 | 0 | 2 |
| Compliance | 0 | 0 | 0 | 1 (No pack installed) |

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
