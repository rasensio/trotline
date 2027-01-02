# Code review: give the guidance on changing a feature a name that fits

**Result:** the change is ready for a pull request. The review found nothing critical or major, and three minor points, all fixed. No question to a person is open.

- **Reviewed:** `git diff main...d5f0550`, the whole change, tests and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **F2:** the requirements did not say how to repeat the check that allows the rename. Now they do. The check was repeated from the session transcripts, with the same result: one of three counted sessions did not read the page. The reviewer could not read the transcripts.
- **F3:** a test title and its comment still described the old name as kept. They now say what is checked.
- **F9:** the list of files with the old name left out the roadmap file of this item. It was added after the last pass, so the reviewer has not read that line.

## Worth knowing before the merge

- **The rename rests on one reading of AC-1:** that adding Okta as a source changes a feature. Without that item, only two sessions count, and the criterion asks for three. See stop 3 in `unattended-stops.md`, which also says how to switch.
- **`20270101-specs-in-change-guidance` changes the same page and test.** Whichever is merged second has to follow "Merging with" in `test-results.md`.

## Checks on the final code

Run on `d5f0550`, on macOS with Node 24. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | exit 0; 115 files, 4,444 of 4,444 tests pass |
| `npm audit` | 0 vulnerabilities |

- **Linux with Node 22 was not run.** "Build and test" on the pull request does it.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 |
| Adversarial | 0 | 0 | 2 resolved | 2 |
| Project rules | 0 | 0 | 1 resolved | 1 |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | open |
| F2 | The check that allows the rename (AC-1) cannot be confirmed from the repository | adversarial | minor | resolved (417bf21) |
| F3 | A test title says "keeps its file and name" for an entry whose file and name this change alters | adversarial | minor | resolved (417bf21) |
| F4 | No other findings — adversarial | adversarial | info | open |
| F5 | No findings — project rules | project rules | info | open |
| F6 | No findings — compliance | compliance | info | open |
| F7 | No findings — security, re-review | security | info | open |
| F8 | No findings — adversarial, re-review | adversarial | info | open |
| F9 | The list of files with the name leaves out this item's own roadmap file | project rules | minor | resolved (633f533) |
| F10 | No findings — compliance, re-review | compliance | info | open |

An `info` block says what was checked. Its "open" asks for nothing.
