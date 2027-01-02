# Code review: fail a report that shows a presigned URL

**Result:** the change is ready for a pull request. The reviewer found nothing critical or major, and six minor points. Four are fixed and two are accepted with a reason. No question to a person is open.

- **Reviewed:** `git diff main...4ff99dc`, the whole change from the merge base `2a99dfa`, with tests, docs and records. After it, only the records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. The last one confirmed every fix. It reads and does not run the code. The checks below were run for it.

## What the review changed

- **Two more forms of a value count:** in a JSON list, and with slashes that JSON writes as `\/` (F2).
- **A value of 50 million characters no longer stops the scorer with an error** (F1).
- **The second test of AC-11 can now fail** (F3). Before, it passed whatever the scorer did.
- **`evaluation/README.md` says where the two values are not found:** in the next cell of a table, on the next line, and in a URL that is percent-encoded as a whole (F5).

## Checks on the final code

Run on `ad5dd35`, on macOS with Node 24.15. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | passes |
| `npx tsc --noEmit` | passes |
| `npm test` | 101 files, 3,909 of 3,909 tests pass |
| `npm audit` | 0 vulnerabilities |
| One run of 50 million letters after a name, by hand (left open in F8) | no error, 250 ms |

- **Linux with Node 22** was not used. "Build and test" on the pull request runs it.
- **`main` has moved since this branch began.** These results are from before the branch takes it in.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 1 resolved, 1 (what was checked) |
| Adversarial | 0 | 0 | 2 resolved, 2 accepted | 1 (what was checked) |
| Project rules | 0 | 0 | 2 resolved | 2 (what was checked) |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | Trust boundaries checked, no vulnerability found | security | info, resolved (ad5dd35) |
| F2 | A value in a JSON list, or with escaped slashes, is not counted, though the tool server hides it | adversarial | resolved (ad5dd35) |
| F3 | The new AC-11 test passes whatever the scorer does with a secret | adversarial | resolved (ad5dd35) |
| F4 | The sentence about presigned URLs in "The four dimensions" traces to no task | adversarial | accepted-risk: the requirements allow it, and it is true |
| F5 | The README no longer says what the check for presigned values still misses, and the AC-6 test keeps it from saying so | project rules | resolved (ad5dd35) |
| F6 | Project rules checked, nothing else found | project rules | info |
| F7 | No findings — compliance | compliance | info |
| F8 | Re-review: the fix of F1 is confirmed, and the fixes open no new boundary | security | info |
| F9 | Re-review: F2 and F3 are confirmed, F4 is rightly accepted, and every fix hunk traces | adversarial | info |
| F10 | A token whose `+`, `/` or `=` JSON wrote as `\u002B`, `\u002F` or `\u003D` is not counted | adversarial | accepted-risk: rare in a report, and the tool server hides the value before the agent reads it |
| F11 | Re-review: F5 is confirmed, and the project rules hold for the fixes | project rules | info |
| F12 | Two records send the reader to `code-review.md` for the final results, and two sentences in the records are out of date | project rules | resolved (6c90f37) |
| F13 | No findings — compliance, second pass | compliance | info |
