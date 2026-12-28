# Code review: tell people with an existing copy to rebuild it

**Result:** no critical or major finding. Five minor findings, all fixed. The reviewer's second pass confirmed the first four; the fifth came from that pass.

- **Reviewed:** `git diff main...8f2c3b9`, the whole change, tests, docs and records included
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes
- **Checks on `8f2c3b9`:** build and all 209 tests pass on macOS (Node 24). `npm audit` reports no vulnerabilities.
- **After the last pass:** `3d802da` fixed F11. It changes only `requirements.md` in this instance's records, and the reviewer has not read it. The `README.md` and tests are the ones the reviewer read.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 open (nothing found, both passes) |
| Adversarial | 0 | 0 | 3 resolved | 2 open (every change traces to the task; fixes confirmed) |
| Project rules | 0 | 0 | 2 resolved | 1 open (nothing else found) |
| Compliance | 0 | 0 | 0 | 1 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | The AWS warning says access ends at the rebuild, but a running server keeps the old code | adversarial | resolved (6fef275), with a test |
| F3 | "before 2026-12-28" leaves out copies built on the day of the removal | adversarial | resolved (6fef275), with a test |
| F4 | Two required statements can be deleted from the section without a test failing | adversarial | resolved (6fef275), with a test |
| F5 | Every hunk traces to T1 or a cited criterion | adversarial | info |
| F6 | The decision entry does not name its design, and three of four decisions have no entry | project rules | resolved (6fef275) |
| F7 | No findings — project rules, other than F6 | project rules | info |
| F8 | No findings — compliance | compliance | info |
| F9 | No findings — security, re-review | security | info |
| F10 | The four resolved findings are fixed by 6fef275, and its hunks trace | adversarial | info |
| F11 | AC-2 in `requirements.md` still states the claim that F2 and F3 corrected | project rules | resolved (3d802da) |

## Not seen yet

- **Linux with Node 22.** "Build and test" on the pull request runs it.
