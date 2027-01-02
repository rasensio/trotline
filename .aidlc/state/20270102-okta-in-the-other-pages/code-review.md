# Code review: say in the other pages that Okta logs work today

**Result:** the change is ready for a pull request. The review found eight minor faults and nothing worse. Four are fixed, and four are accepted because they are in places that the requirements keep. **One question still needs a person before the merge:** are D-2 and D-4 decided?

- **Reviewed:** `git diff main...0d6b69ee`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **The README says who requires `cloudtrail-mgmt.jsonl` (F2).** `start.sh` refuses a folder that has neither this file nor a manifest. The tool server itself starts and reports CloudTrail as absent. This was confirmed by running it.
- **The PRD gives a date (F3).** Okta exports are read "since 2027-01-01", not "today".
- **Two safety notes no longer name only AWS (F6).** The tool server has no path into the systems that the logs come from.
- **The release plan and the requirements** match the corrected text (F11, and the lists asked for in F13).

## Worth knowing before the merge

- **D-2 and D-4 are written as decided, and no record shows that a person confirmed them.** The question and its options are in `requirements-questions.md`, question 1.
- **Some places still name only AWS or show built parts as planned (F5, F7, F12, F13, accepted).** The clearest is the "Target" diagram of the architecture page. `deployment-record.md`, "Known after the release", lists them. No roadmap item exists for them yet.

## Checks on the final code

On 7e7a342f, macOS, Node.js 24:

| Check | Result |
|---|---|
| `npm run build` | passed |
| `npm test` | 5,831 tests in 134 files passed |
| `npm audit` | 0 vulnerabilities |
| Trial merge with `origin/main` | no conflict; the tests were not run on the merged result |

Not run: Linux with Node.js 22, which "Build and test" does on the pull request.

## Count by lens

| Lens | Critical | Major | Minor |
|---|---|---|---|
| Security | 0 | 0 | 0 |
| Adversarial | 0 | 0 | 3, all resolved |
| Project rules | 0 | 0 | 5: 1 resolved, 4 accepted-risk |
| Compliance | No pack installed | | |

## Findings

"Open" on an `info` row means only that there was nothing to fix.

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | open |
| F2 | The README still says `cloudtrail-mgmt.jsonl` is required, but only `start.sh` requires it | adversarial | minor | resolved (7e7a342f) |
| F3 | "Today" in the PRD has no date, and now means two different moments on the same page | adversarial | minor | resolved (7e7a342f) |
| F4 | What was checked and holds | adversarial | info | open |
| F5 | The Target diagram of the architecture page still marks working parts as planned | project rules | minor | accepted-risk |
| F6 | Other places repeat "no access to AWS" and are in neither list of the requirements | project rules | minor | resolved (7e7a342f) |
| F7 | "Evidence sources and their limits" in ARCHITECTURE.md lists only AWS sources | project rules | minor | accepted-risk |
| F8 | No findings — compliance | compliance | info | open |
| F9 | No findings — security, re-review | security | info | open |
| F10 | Earlier findings confirmed, and what else holds, re-review | adversarial | info | open |
| F11 | The release plan gives results from before the fix | adversarial | minor | resolved (a2a6ae8e) |
| F12 | AGENTS.md still says "never add a call to AWS", and no list names it | project rules | minor | accepted-risk |
| F13 | The places that the fix corrected or left are in no list of the requirements, and the left parts have no status of their own | project rules | minor | accepted-risk |
| F14 | No findings — compliance, re-review | compliance | info | open |
