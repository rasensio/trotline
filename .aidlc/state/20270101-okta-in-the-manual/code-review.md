# Code review: say in the manual that Okta logs work today

**Result:** the change is ready for a pull request. The review found nine minor faults. Seven are fixed, and two are accepted because they are about other files. No question to a person is open.

- **Reviewed:** `git diff main...32cabd2`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **The manual says more about Okta (F4, F5, F7).** It says that the rules have not been tried with a real export yet, and links to how to prepare one. It says that with a manifest only the listed files are loaded. "Manifest" and "Tenant" are in the list of words.
- **The decisions D-2 and D-4 are honest about the PRD (F6).** They say that it still lists them as proposals.
- **The test is stricter (F2, F3).** It reads only the names marked as working today, and compares the sections with a written list. The knowledge entry about it was corrected too (F13).

## Worth knowing before the merge

- **Other files still speak only of AWS logs (F8, F9, accepted).** The roadmap item covers only the manual. `deployment-record.md`, "Known after the release", lists the places. No roadmap item exists for them yet.

## Checks on the final code

On 32cabd2, macOS, Node.js 24:

| Check | Result |
|---|---|
| `npm run build` | passed |
| `npm test` | 5,018 tests in 127 files passed |
| `npm audit` | 0 vulnerabilities |
| The changed sections in headless Chromium, 375 and 1280 pixels, light theme | no sideways scrolling; looked at on fe7c5ce, and the manual has not changed since |

Not run: Linux with Node.js 22, which "Build and test" does on the pull request, and the dark theme.

## Count by lens

| Lens | Critical | Major | Minor |
|---|---|---|---|
| Security | 0 | 0 | 0 |
| Adversarial | 0 | 0 | 6, all resolved |
| Project rules | 0 | 0 | 3: 1 resolved, 2 accepted-risk |
| Compliance | No pack installed | | |

## Findings

"Open" on an `info` row means only that there was nothing to fix.

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | open |
| F2 | The test passes when the cell no longer says that OCSF files work today | adversarial | minor | resolved (fe7c5ce) |
| F3 | The menu test does not show what AC-8 asks, and no task or design section names it | adversarial | minor | resolved (fe7c5ce) |
| F4 | "It works today" has no word that no real Okta export was tried, and no link to the page on loading one | adversarial | minor | resolved (fe7c5ce) |
| F5 | The manual does not say that a manifest has to list the AWS files too | adversarial | minor | resolved (fe7c5ce) |
| F6 | D-2 and D-4 read "Decided" while the PRD, which the section points to, calls them proposals | adversarial | minor | resolved (fe7c5ce) |
| F7 | "Tenant" and "manifest" are explained once and are not in "Words used here" | adversarial | minor | resolved (fe7c5ce) |
| F8 | Pages that the manual links still say AWS only, the list of such files missed one, and no item is recorded for them | project rules | minor | accepted-risk |
| F9 | The guide for a new source does not name the manual, so its row "Evidence" goes out of date with the next source | project rules | minor | accepted-risk |
| F10 | No findings — compliance | compliance | info | open |
| F11 | No findings — security, re-review | security | info | open |
| F12 | Re-review: F2 to F7 are fixed by fe7c5ce, and every hunk traces | adversarial | info | open |
| F13 | The decision register entry still describes the check as it was before F2 | project rules | minor | resolved (b1a9cb5) |
| F14 | Re-review: the reasons for accepting F8 and F9 hold | project rules | info | open |
| F15 | No findings — compliance, re-review | compliance | info | open |
| F16 | No findings — security, last pass | security | info | open |
| F17 | Last pass: the criteria hold, every hunk traces, and the release plan agrees with the code | adversarial | info | open |
| F18 | Last pass: F13 is fixed by b1a9cb5, and the project rules hold | project rules | info | open |
| F19 | No findings — compliance, last pass | compliance | info | open |
