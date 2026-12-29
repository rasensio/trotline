# Code review: move event-to-technique links into mapping packs

**Result:** the change is ready for a pull request. The review found nothing critical or major, and six minor points. All six are fixed. No question to a person is open.

- **Reviewed:** `git diff main...d7c15b7`, the whole change, tests, docs and records included. After it, only records of this instance changed. The last pass confirmed every fix and found nothing new.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **The order of the packs no longer decides whether an answer says that an ID was replaced** (F4). Before, a pack registered ahead of the AWS pack could hide it. No answer of today was affected, because there is only one pack.
- **Three reasons in the AWS pack claimed more than AWS documents** (F2, F9): `ecs:DeleteService`, `sts:SwitchRole` and `rds:CopySnapshot`. The reviewer read all 138 in each pass.
- **`catalog/README.md` says how to write a source** (F4): letter case matters there, and the links of a source are all in one pack. No check enforces this across packs.
- **A test covers CloudTrail events of a technique without an AWS entry** (F3), which is a deviation from the design (`unattended-stops.md`, entry 12).
- **The records match the code again** (F5, F10).

**For a later item:** AWS documents no call named `sts:SwitchRole` or `rds:CopySnapshot`, so these two links probably never match a real record. They come from the Threat Technique Catalog, and correcting links is out of scope here.

## Checks on the final code

Run on `f691318`, on macOS with Node 24.15. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test`, as three shards | exit 0 each; 93 files, 3,110 of 3,110 tests pass |
| `npm audit` | 0 vulnerabilities |
| The new tests for F3 and F4 without the code they test | both fail, as they should |

- **Linux** was last run in the testing phase, at `75f5365`, before the fixes. "Build and test" on the pull request runs the final code there.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 |
| Adversarial | 0 | 0 | 6 resolved | 2 |
| Project rules | 0 | 0 | 0 | 3 |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | info |
| F2 | Two reasons in the AWS pack say more than the call supports (AC-6) | adversarial | minor | resolved (1339646) |
| F3 | The deviation that shows CloudTrail events without an AWS entry has no test | adversarial | minor | resolved (1339646) |
| F4 | Three cases of links across packs are neither handled nor tested | adversarial | minor | resolved (1339646) |
| F5 | Two records say that test files are unchanged which the branch changed | adversarial | minor | resolved (1339646) |
| F6 | No findings — project rules | project rules | info | info |
| F7 | No findings — compliance | compliance | info | info |
| F8 | No findings — security, second pass | security | info | info |
| F9 | The reason of rds:CopySnapshot states as fact what a call of another name does (AC-6) | adversarial | minor | resolved (f691318) |
| F10 | Three records still state what the fixes of F2 and F4 changed | adversarial | minor | resolved (f691318) |
| F11 | The fixes of F2 to F5 hold, second pass | adversarial | info | info |
| F12 | No findings — project rules, second pass | project rules | info | info |
| F13 | No findings — compliance, second pass | compliance | info | info |
| F14 | No findings — security, third pass | security | info | info |
| F15 | The fixes of F9 and F10 hold, third pass | adversarial | info | info |
| F16 | No findings — project rules, third pass | project rules | info | info |
| F17 | No findings — compliance, third pass | compliance | info | info |
