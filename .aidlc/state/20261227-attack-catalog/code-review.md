# Code review: build the technique catalog from official ATT&CK data

**Result:** the change is ready for a pull request. The review found nothing critical or major, and seven minor points. Six are fixed, and one is accepted with its reason (F4). No question to a person is open.

- **Reviewed:** `git diff main...86784e2`, the whole change, tests, docs and records included. After it, only records of this instance changed. The last pass confirmed every fix and found nothing new.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **`catalog:update` stops a download larger than 200 MB** (F2). Before, only the time limit stopped it.
- **`catalog:update` stops when it is started in `dist/`** (F3). Before, it wrote a second catalog there, which the server would have used instead of the real one.
- **The documents say what the lookup leaves as it is** (F5, F6). The longer AWS descriptions are no longer returned, and an AWS-only technique can name a revoked parent.
- **`evaluation/README.md` names the catalog queries that two older comparisons leave out** (F8).
- **`docs/product/architecture.html` shows the new size of the catalog.** This was corrected before the first pass (`unattended-stops.md`, entry 13).

**Accepted (F4):** the descriptions of `T1189`, `T1213.001`, `T1213.002`, `T1677` and `T1685.006` end with a sentence that introduces a list, without the list. Each answer has the address of the official page.

**Different from the design:** section 1 of `design.md` still describes the command without the size limit and with the earlier check of the folder.

## Checks on the final code

Run on `08934d6`, on macOS with Node 24.15. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | exit 0; 90 files, 3,059 of 3,059 tests pass |
| `npm audit` | 0 vulnerabilities |
| The new tests for F2 and F3 with the old `update.ts` | both fail, as they should |
| `npm run catalog:update`, real download | exit 0; `attack.json` identical to the committed file |

- **Linux** was last run in the testing phase, at `43f008c`, before the fixes. "Build and test" on the pull request runs the final code there.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 resolved | 2 |
| Adversarial | 0 | 0 | 4 resolved, 1 accepted-risk | 1 |
| Project rules | 0 | 0 | 1 resolved | 2 |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | Trust boundaries checked, no vulnerability found | security | info | info |
| F2 | The download is read into memory without a size limit | security | minor | resolved (08934d6) |
| F3 | Run from `dist/`, `catalog:update` writes a copy that hides the real catalog | adversarial | minor | resolved (08934d6) |
| F4 | Descriptions end mid-sentence, and the markup test misses some forms | adversarial | minor | accepted-risk |
| F5 | The AWS descriptions are no longer returned, and no user document says so | adversarial | minor | resolved (08934d6) |
| F6 | "Always with current IDs" is more than the lookup does for AWS-only entries | adversarial | minor | resolved (08934d6) |
| F7 | The correction of `architecture.html` traces to no task, and its commit cannot be reverted alone | adversarial | minor | resolved (08934d6) |
| F8 | Two texts about the catalog were left as they were | project rules | minor | resolved (08934d6) |
| F9 | Other project rules checked | project rules | info | info |
| F10 | No findings — compliance | compliance | info | info |
| F11 | No findings — security, second pass | security | info | info |
| F12 | No findings — adversarial, second pass | adversarial | info | info |
| F13 | No findings — project rules, second pass | project rules | info | info |
| F14 | No findings — compliance, second pass | compliance | info | info |
