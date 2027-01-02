# Code review: a synthetic incident with no AWS data

**Result:** the change is ready for a pull request. The reviewer found nothing critical or major, and eleven minor points: eight are resolved and three are accepted risks. **The merge still waits for a person who reads the answer key** (`unattended-stops.md`, entry 4).

- **Reviewed:** `git diff main...32336bc`, the whole change from the merge base `9d7403f`, with tests, docs and records. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the code. The checks below were run for it. It sampled the log and did not read all 638 records.

## What the review changed

- **Two made-up application names were real products** (F2). Mailwright and Orchard CRM are now Larkfield Mail and Larkfield CRM. Nothing else in the log changed, and the answer key does not name them. A test holds the names of applications and companies, so that a new one is looked up first (F11).
- **Tests are stricter** (F6, F7): the documented score of the careless report, 23, and the gap about the one-time code.
- **Texts and records are corrected** (F8, F9, F13).

## For the person who reads the key

The key was not changed. Entry 4 of `unattended-stops.md` says what to read and asks about these:

- **Loose words** (F5, F13): a report that names no gap could pass the score for gaps by chance, with 83 where 75 is enough.
- **Weak facts** (F4): two of the reasons why `tomas.lindqvist` is innocent are also true of the attack. They are not scored.
- **Forgotten passwords** (F17): five people forget a password that they had used the same day.
- **`Fileharbor`** is also the name of an empty project on GitHub.

## Checks

| Check | Result |
|---|---|
| `npm run build`, `npm test`, macOS, Node 24.15, on `32336bc` | pass: 120 files, 4,719 tests |
| The same on a copy merged with `main` at `988fa5d` | no conflict, pass: 123 files, 4,905 tests. The branch was one commit earlier, and that commit changes only the release plan |
| `npm audit` | 0 vulnerabilities |
| Linux | not run; "Build and test" on the pull request is the first run |

No test receipt exists, because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 2 resolved | 2 (what was checked) |
| Adversarial | 0 | 0 | 5 resolved, 3 accepted-risk | 3 (what was checked) |
| Project rules | 0 | 0 | 1 resolved | 1 (what was checked) |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | Names of applications and network operators are not checked as made up | security | resolved (319c587) |
| F3 | The answer key agrees with the evidence; criteria and hunks trace | adversarial | info |
| F4 | Two of the key's facts for the innocent user are also true of the attack | adversarial | accepted-risk |
| F5 | Some gap keywords can be earned without naming the gap | adversarial | accepted-risk |
| F6 | The test for the gap "how the code was obtained" looks at four minutes only | adversarial | resolved (319c587) |
| F7 | No test holds the documented score of the careless report | adversarial | resolved (319c587) |
| F8 | An empty comment above the last group of tests | adversarial | resolved (319c587) |
| F9 | `evaluation/README.md` still says "the three bundles" | project rules | resolved (319c587) |
| F10 | No pack installed | compliance | info |
| F11 | The list of looked-up names leaves out the network operators and the company itself | security | resolved (5f90bcc) |
| F12 | The fixes in 319c587 hold, and the whole change was read again | adversarial | info |
| F13 | The record tells the person that loose gap words give "a few points"; they can pass the coverage score alone | adversarial | resolved (5f90bcc) |
| F14 | On the merge with main, two tests failed in a copy without a git repository | adversarial | resolved (3906a72, no change needed) |
| F15 | Third pass: no vulnerability, and F2 and F11 hold | security | info |
| F16 | Third pass: F6 to F9, F13 and F14 hold, and the reasons of F4 and F5 stand | adversarial | info |
| F17 | Each person who "forgot" a password had signed in with it earlier that day | adversarial | accepted-risk |
| F18 | No findings — project rules | project rules | info |
| F19 | No pack installed | compliance | info |
