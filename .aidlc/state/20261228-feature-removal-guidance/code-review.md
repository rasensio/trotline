# Code review: guidance for removing a feature

**Result:** no critical or major finding. Six minor findings: five fixed, one accepted with a reason.

- **Reviewed:** `git diff main...db672f7`, the whole change, tests and records included
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes
- **Checks on `69b228e`** (only this instance's records changed after it): build and all 216 tests pass on macOS (Node 24.15.0) and on arm64 Linux (Node 22.24.0). `npm audit` reports no vulnerabilities.
- **Trial merge with `main` at `9fdbdf5`:** no conflict; build and all 452 tests pass on macOS.
- **After the last pass:** `961bfb0` fixed F9. It changes only this instance's records, and the reviewer has not read it. The guidance, index entry and test are the ones the reviewer read.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 1 open (nothing found) |
| Adversarial | 0 | 0 | 4 resolved, 1 accepted-risk | 1 open (every criterion met, every change traces) |
| Project rules | 0 | 0 | 1 resolved | 0 |
| Compliance | 0 | 0 | 0 | 1 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | The guidance says one source was left off the list; six were | adversarial | resolved (69b228e) |
| F3 | The path test does not check `prompt.md`, and passes with one path left | adversarial | resolved (69b228e), with a stricter test |
| F4 | The Linux, audit and trial-merge rows rest on the record alone | adversarial | resolved (d77ffca) |
| F5 | `CLAUDE.md` lists every other layer in the index, but not the new one | adversarial | accepted-risk: out of scope in `requirements.md`, and `aidlc update` would rewrite other framework text too |
| F6 | Every criterion is met and every hunk traces | adversarial | info |
| F7 | One design decision is not in the knowledge graph | project rules | resolved (69b228e) |
| F8 | No findings — compliance | compliance | info |
| F9 | The trial merge was made with a `main` that has since gained a merged pull request | adversarial | resolved (961bfb0) |

## Not seen yet

- **x64 Linux.** "Build and test" on the pull request runs it.
