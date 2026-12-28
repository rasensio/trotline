# Code review: free the root agent instructions

**Result:** no critical or major finding. Four minor findings, all fixed.

- **Reviewed:** `git diff main...ee4b99e`, the whole change, tests and docs included
- **Reviewer:** `aidlc-reviewer` in a fresh context, on `claude-fable-5-2`, two passes
- **Checks on `ee4b99e`:** `npm run build` and `npm test` pass (9 files, 75 tests; macOS, Node 24.15.0)
- **After the last pass:** `9baa2f9` fixed F6 and F7. It changes only this instance's records, and the reviewer has not read it. The code, tests and docs are the ones the reviewer read.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 1 open (nothing new found) |
| Adversarial | 0 | 0 | 2 resolved | 0 |
| Project rules | 0 | 0 | 1 resolved | 1 open (nothing found) |
| Compliance | 0 | 0 | 0 | 1 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | The `/mcp` check does not show that the investigator profile loaded | security | resolved (40483e8), with a test |
| F2 | The release plan's cleanup step can delete a profile the person already had | adversarial | resolved (40483e8) |
| F3 | No findings — project rules | project rules | info |
| F4 | No findings — compliance | compliance | info |
| F5 | No new findings — security (re-review) | security | info |
| F6 | The release plan leaves the test profile behind when Codex fails to start | adversarial | resolved (9baa2f9) |
| F7 | One copy of the claim corrected for F1 remains in `design.md` | project rules | resolved (9baa2f9) |

## Not seen yet

- **A real Codex investigation start.** It needs a person's Codex sign-in, before the merge. The steps are in `deployment-record.md`.
- **Linux with Node 22, with the test added for F1.** The earlier 74 tests passed there. "Build and test" on the pull request runs all 75.
