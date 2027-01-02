# Code review: published results of real runs

**Result:** the change is ready for a pull request, which then waits for a person's answer to two questions. The review found nothing critical, one major fault and thirteen minor ones. The major one and eleven minor ones are fixed. Two minor ones are accepted.

- **Reviewed:** `git diff main...09cd20c`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **The agent's prompt gives away a part of the AWS incident (F4, major; F14).** The examples in its report formats use accounts, addresses and techniques of this incident, and one names the critical gap that all three reports missed. Another goes against the answer key. Both pages now say so, and a test compares the list with the prompt. The prompt itself was not changed, because that needs new runs.
- **The answer key of the AWS incident names the wrong access key (F7).** The reports are right here. The page says so, and the key was not changed.
- **The rule on other models (F6, F17).** A model that only the session's usage names now makes a run `other-model`. No published outcome changes.
- **Smaller corrections:** the summaries in the long sessions are on the main page (F5), the page says how much of the planted texts the report quotes (F8), and the record says when the copy was made (F9).

## Worth knowing before the merge

- **Two questions wait for a person:** may later stages start (`unattended-stops.md`, entry 17), and is it right that the runs did not wait for stricter answer keys (entry 6).
- **The criterion "the agent cannot see the solution" (AC-4) is not fully met for the AWS incident,** because of F4. The pages publish this. The item `20270101-practice-answers-in-the-prompt` in the roadmap inbox proposes the repair.
- **One public address in the AWS evidence may be a real one (F2).** It came with the original project, and three reports repeat it. Nobody has confirmed that it is made up.
- **Linux was not run.** "Build and test" on the pull request is the first run there.

## Accepted

- **F20:** some refusals and messages of the command have no test, among them the one for a real sign-in during `--check`. Such a sign-in would go to the same computer only.
- **F22:** two links have short names. The sentence around each says where it leads.

## Checks on the final code

Run on `09cd20c`, on macOS with Node.js 24. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test`, in two halves at the same time | exit 0 for both; 130 files, 5,107 of 5,107 tests pass |
| `npm audit` | 0 vulnerabilities |

The new tests for F4, F5, F6 and F7 failed on the files before the fix. The test for F15 failed when the code was changed to copy the session ID.

**No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 2 resolved | 3 |
| Adversarial | 0 | 1 resolved | 7 resolved, 1 accepted | 3 |
| Project rules | 0 | 0 | 2 resolved, 1 accepted | 0 |
| Compliance | 0 | 0 | 0 | 3 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | Trust boundaries checked, no vulnerability found | security | info | open |
| F2 | Three AWS reports repeat a public address with its provider and city | security | minor | resolved (1692fb4) |
| F3 | The session ID in the test events looks generated, not invented | security | minor | resolved (1692fb4) |
| F4 | The agent's prompt holds answers of the AWS incident, and the publication does not say so | adversarial | major | resolved (1692fb4) |
| F5 | The results page does not say that all three AWS sessions were summarised by the host | adversarial | minor | resolved (1692fb4) |
| F6 | The outcome rule does not read the model names in `modelUsage` | adversarial | minor | resolved (1692fb4) |
| F7 | The reading leaves out that the reports and the AWS key name different access keys | adversarial | minor | resolved (1692fb4) |
| F8 | "Shows both planted texts" says more than the report does | adversarial | minor | resolved (1692fb4) |
| F9 | The history cannot show that the copy and the check came after the commit | adversarial | minor | resolved (1692fb4) |
| F10 | Published numbers, quotations and criteria checked against the files | adversarial | info | open |
| F11 | One published table has an empty header row | project rules | minor | resolved (1692fb4) |
| F12 | No findings — compliance | compliance | info | open |
| F13 | No findings — security, re-review | security | info | open |
| F14 | The page says the prompt's examples may have helped, and leaves out that one goes against the key | adversarial | minor | resolved (09cd20c) |
| F15 | A test still looks for the old session ID, which no event has any more | adversarial | minor | resolved (09cd20c) |
| F16 | Resolved findings, new claims and criteria checked again | adversarial | info | open |
| F17 | The outcome rule changed after the runs, and the page that states it did not | project rules | minor | resolved (09cd20c) |
| F18 | No findings — compliance, re-review | compliance | info | open |
| F19 | No findings — security, second re-review | security | info | open |
| F20 | The check for a real sign-in has no test, and the hook for one cannot work | adversarial | minor | accepted-risk |
| F21 | Resolved findings, and the points the last pass left out, checked | adversarial | info | open |
| F22 | Two links on the results page do not name their target | project rules | minor | accepted-risk |
| F23 | No findings — compliance, second re-review | compliance | info | open |

An `info` block says what was checked. Its "open" asks for nothing.

## After the review: brought up to date on 2027-01-02

Work that was merged later changed what this change has to say. These edits were made by the session that watches the autopilot run, and no reviewer has read them:

- **The three AWS reports were scored again** with the stricter words for gaps of `20270101-gap-words-in-older-keys`. Rodrigo Asensio decided this ("Fix it first"). The scores, the table of gaps and the texts around them changed. No report changed, no new run was made, and every run passes or fails as before. Runs 2 and 3 name the gap on DNS in words that the key does not list; the pages say so.
- **`evaluation/links.ts` joined the files that must stay the same between runs** (`FIXED` in `evaluation/record-run.ts`). The scorer began to use it in `20261227-cross-source-incident`. An existing test failed without it.
- **The manual** says that the results are published and that the agent did not pass. This is the work of the roadmap item `20270102-manual-and-published-runs`.
- **Both questions to a person are answered,** see `deployment-record.md`.
