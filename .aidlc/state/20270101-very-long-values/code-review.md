# Code review: shorten very long values in search results

**Result:** the change is ready for a pull request. The reviewer found nothing critical or major, and seven minor points. Four are fixed and three are accepted risks. No question to a person is open.

- **Reviewed:** `git diff main...252d5433`, the whole change from the merge base `5580d798`, with tests, docs and records. The code is that of `b0d57832`. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run the code. The checks below were run for it.
- **Last pass:** it confirmed the fixes and found two new minor points (F11, F12). Both were accepted after the pass, so that the code it read is the code that ships.

## What the review changed

- **A short value with many secrets in it is now shortened too** (F2). In `passwd=['a','a',…]`, each secret of one character becomes a marker of 28, so a value of at most 170 characters could take more than 1,024 in the answer. Two tests failed before the fix.
- **Tests check the time to shorten hostile values** (F4).
- **Two documents are corrected:** `adapters/claude-code/README.md` says when a large result may still not fit (F6), and `docs/ocsf-aws-mapping.md` says that the shown part of `recipientAccountId` is not an account ID (F3).

## Accepted risks

- **The agent's prompt** describes `secretsNotShown` only for fields that are not shown (F7). The requirements leave the prompt as it is, and the tool descriptions say the rest.
- **The time tests would not notice a value that is ten times slower** (F11). The time was measured instead: 15 ms for 1,000 ordinary events, and at most 0.3 ms for one of 148,000 random hostile values.
- **One comment in `long-values.test.ts` is wrong** (F12). It says that no text of a log can be in `notShown`, but its names come from the log. Their length is limited and tested.

## Checks on the final code

Run on `b0d57832`, macOS, Node 24.15.

| Check | Result |
|---|---|
| `npm run build` | passes |
| `npm test`, in three parts at the same time | 133 files, 5,719 of 5,719 tests pass |
| `npm audit` | 0 vulnerabilities |
| Linux, Node 22 | not run; "Build and test" on the pull request is the first run there |
| The final code with `main` merged | not run; the code before the review passed with `main` at `896b7cd7` (`test-results.md`) |

**No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 2 (what was checked) |
| Adversarial | 0 | 0 | 3 resolved, 2 accepted-risk | 2 (what was checked) |
| Project rules | 0 | 0 | 1 resolved, 1 accepted-risk | 1 (what was checked) |
| Compliance | 0 | 0 | 0 | 2 (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | A value of at most 170 characters can be written in more than 1,024 | adversarial | resolved (b0d57832) |
| F3 | `recipientAccountId` shows the beginning of an ID that `scope.id` leaves out | adversarial | resolved (b0d57832) |
| F4 | No test limits the time of shortening for hostile values | adversarial | resolved (b0d57832) |
| F5 | Every hunk traces to a task | adversarial | info |
| F6 | The adapter's README still gives the statement that `docs/ARCHITECTURE.md` corrected | project rules | resolved (b0d57832) |
| F7 | The agent's prompt describes `secretsNotShown` only for fields that are not shown | project rules | accepted-risk |
| F8 | No findings — compliance | compliance | info |
| F9 | No findings — security, re-review | security | info |
| F10 | Earlier adversarial findings confirmed, and every hunk of the fix traces — re-review | adversarial | info |
| F11 | The timing tests cannot fail on the rounds that F4 named, and nothing times the values that the fix of F2 now searches | adversarial | accepted-risk |
| F12 | A test comment says that no text of a log can be in `notShown[]` | adversarial | accepted-risk |
| F13 | No findings — project rules, re-review | project rules | info |
| F14 | No findings — compliance, re-review | compliance | info |
