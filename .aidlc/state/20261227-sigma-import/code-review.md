# Code review: suggest mapping pack entries from Sigma rules

**Result:** the change is ready for a pull request. Three major and five minor points are fixed, two minor points are accepted, and one was rejected with a reason. Nothing critical was found.

**One question to a person is open:** whether to accept the package `yaml` (ADR-0001, `design-questions.md`). The pull request can be opened before the answer, but not merged.

- **Reviewed:** `git diff main...46314b7`, the whole change, tests, docs and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **A small hostile rule can no longer stop the command** (F1). A rule of 21 KB used all memory. The work for one rule now has a limit, and such a rule is skipped in 0.13 seconds.
- **The written file has a limit of 20 MB** (F11). Three files of 256 KB gave more text than Node can write, and the command stopped without a list.
- **A reviewed pack passes the tests** (F5). Whoever followed `catalog/README.md` got failing tests. Four older or new tests refused any second pack or any link from Sigma rules. The README now also says when to renew the stored answers.
- **Smaller fixes:** hidden characters are visible in the written file (F2), printed lists are limited (F3), a reviewed link without its rules is found (F6), `--rules-url` needs a folder (F7), and the protection of an existing file has a test (F8).

## Accepted

- **One hostile file can use up the 20 MB,** so that the rules after it are skipped (F17). The command lists them, and the user can leave the file out.
- **The reason "would be larger than 20 MB" comes too early,** at about 7 to 12 MB (F18). The count is too high on purpose. The 58 public AWS rules need 61 KB.

## Checks on the final code

Run on `46314b7`, on macOS with Node 24.15. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test`, as three shards | exit 0 each; 97 files, 3,274 of 3,274 tests pass |
| `npm audit` | 0 vulnerabilities |
| Public AWS rules of SigmaHQ at `7e5653f` | 58 rules read, 106 suggestions, 13 rules skipped, 4 links already there, as before the review |
| Hostile files of 256 KB | each less than 2 seconds |
| Trial merge with `main` at `a8c67e3`, in a temporary copy | one conflict in a comment, see `deployment-record.md`; 3,328 of 3,328 tests pass |

- **The README steps for a reviewed pack** were followed in a copy with 106 real links, on the code of `4267178`. All tests passed after `npm run reference:update`. This was not repeated after the fix of F11.
- **The tests of F2, F3, F6, F7 and F8 fail on the old code,** and the file with the test of F1 runs out of memory there. The test of F11 was not run on the old code. The fault itself was reproduced before the fix.
- **Linux with Node 22 was not run.** "Build and test" on the pull request does it.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 2 resolved | 2 resolved, 1 accepted | 3 |
| Adversarial | 0 | 1 resolved | 3 resolved, 1 accepted | 2 |
| Project rules | 0 | 0 | 1 rejected | 2 |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | One small rule can use all memory or minutes of processor time, and stops the whole run | security | major | resolved (4267178) |
| F2 | The written pack keeps control and direction characters of a rule as they are | security | minor | resolved (4267178) |
| F3 | Printed lists and the total input have no limit | security | minor | resolved (4267178) |
| F4 | Other security checks, nothing to report | security | info | info |
| F5 | Following the README to put a reviewed pack into use makes two tests fail | adversarial | major | resolved (4267178) |
| F6 | A link with `reviewed` and without `sigmaRules` passes every check, so the attribution can be lost unseen | adversarial | minor | resolved (4267178) |
| F7 | `--rules-url` with a file path gives an address that does not exist | adversarial | minor | resolved (4267178) |
| F8 | Three guards of AC-14 and AC-15 have no test | adversarial | minor | resolved (4267178) |
| F9 | The change of "The links of a source are all in one pack" has no entry in the decision register | project rules | minor | rejected |
| F10 | No findings — compliance | compliance | info | info |
| F11 | One file of 256 KB can give an output of several hundred MB, and a few such files end the run | security | major | resolved (9670dd5) |
| F12 | Fixes of F1, F2 and F3 confirmed | security | info | info |
| F13 | No findings — adversarial | adversarial | info | info |
| F14 | No findings — project rules | project rules | info | info |
| F15 | No findings — compliance, second pass | compliance | info | info |
| F16 | Fix of F11 confirmed, and F1 to F3 still hold | security | info | info |
| F17 | One hostile file can use up the 20 MB, and every real rule after it is then skipped | security | minor | accepted-risk |
| F18 | The reason "would be larger than 20 MB" is given at about a third to a half of that size | adversarial | minor | accepted-risk |
| F19 | Fixes of F5 to F8 still hold, and 9670dd5 traces to F11 | adversarial | info | info |
| F20 | No findings — project rules, third pass | project rules | info | info |
| F21 | No findings — compliance, third pass | compliance | info | info |
