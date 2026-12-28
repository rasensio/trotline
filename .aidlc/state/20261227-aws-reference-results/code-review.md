# Code review: record reference results for the AWS evidence

**Result:** no critical or major finding. Four minor findings, all fixed and confirmed by the reviewer's last pass.

- **Reviewed:** `git diff main...ed77a1a`, the whole change, tests and docs included. The 199 generated result files were listed, sampled and searched for secrets and machine paths, not read line by line.
- **Reviewer:** `aidlc-reviewer` in a fresh context, on `claude-fable-5-2`, three passes
- **Checks on `ed77a1a`:** `npm run build` and `npm test` pass (9 files, 158 tests; macOS, Node 24.15.0), and `npm run reference:update` changes no file

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 open (nothing found) |
| Adversarial | 0 | 0 | 4 resolved | 3 open (nothing further found) |
| Project rules | 0 | 0 | 0 | 3 open (nothing found) |
| Compliance | 0 | 0 | 0 | 3 open (No pack installed) |

Each info count has one block per pass.

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | Parts of the `list_findings` `contains` filter are not recorded | adversarial | resolved (1823c51) |
| F3 | The update command cannot remove every file the test reports as unexpected | adversarial | resolved (ea8c6ba) |
| F4 | `test-results.md` says every test names its criteria, and four do not | adversarial | resolved (7f1db27) |
| F5 | No findings — hunk tracing and test strength | adversarial | info |
| F6 | No findings — project rules | project rules | info |
| F7 | No findings — compliance | compliance | info |
| F8 | No findings — security, re-review | security | info |
| F9 | Two sample `-other-case` queries do not change the letter case | adversarial | resolved (2f52fad) |
| F10 | No further findings — re-review | adversarial | info |
| F11 | No findings — project rules, re-review | project rules | info |
| F12 | No findings — compliance, re-review | compliance | info |
| F13 | No findings — security, third pass | security | info |
| F14 | No further findings — third pass | adversarial | info |
| F15 | No findings — project rules, third pass | project rules | info |
| F16 | No findings — compliance, third pass | compliance | info |

## Not seen yet

The 25 tests added after implementation have run on macOS only. The pull request check runs them on Linux with Node 22.
