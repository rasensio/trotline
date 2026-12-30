# Code review: a manifest for bundles, and OCSF files

**Result:** the change is ready for a pull request. Four passes found nothing critical or major, and 17 minor points. 13 are fixed and 4 are accepted risks. No question to a person is open.

- **Reviewed:** `git diff main...d975f2a`, the whole change, tests, docs and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`. It reads and does not run the tests. The checks below were run for it.

## What the review changed

- **A scope that cannot be read stays unknown** (F1). Before, a record whose account was written as a list, for example, got the scope that the manifest states. It could count as part of the case although it named another account.
- **One deeply nested OCSF event without a usable time no longer stops its whole file** (F4).
- **Messages quote the paths of a manifest, and characters that are not shown are refused** (F2), so that a file name cannot read as words of the server.
- **`get_original` names the files that were not loaded, without the counts of other files** (F21), as the documents say.
- **The documents and the text of `list_sources` say which failed files leave the other files usable** (F3, F7, F17): those of the source `ocsf`, not those of AWS.
- **The spec delta covers every requirement that the change makes stale** (F15, F25), and the decision register matches the code (F8, F16).

## Accepted risks

- **F9:** the answers from before the change are stored as digests. If that test fails later, it does not show the difference.
- **F13:** a deeply nested AWS record without a usable time still makes its source fail, as before this change. The message now calls it a fault in the tool server.
- **F23:** the watcher of autopilot added lines to `unattended-stops.md` during the review, and they went into a fix commit.
- **F28:** account IDs that an OCSF event writes as numbers, not as text, are rounded from about 16 digits on. Two of them could then look like one scope. Account IDs of AWS have 12 digits.

## Checks on the final code

Run on `d975f2a`. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build` | exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm test`, as three shards, macOS with Node 24.15 | exit 0 each; 104 files, 3,500 of 3,500 tests pass |
| `npm test`, merged with `main` at `e36d65a`, as two shards, Linux with Node 22.24, no network | exit 0 each; 110 files, 3,861 tests pass, 1 skipped |
| `npm audit` | 0 vulnerabilities |
| The new tests for F1, F2, F4 and F21, on the code before each fix | fail, as they should |
| `aidlc spec fold --dry-run` | all 8 entries apply |

- **The merge was made in a throwaway copy.** It had no conflict, and this branch does not hold it.
- **The measurement with 500,000 events was not repeated** after the fixes.
- **No export of a real product was tried,** and no test shows that a model follows the new rules of the prompt.
- **No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 2 resolved, 1 accepted-risk | 3 |
| Adversarial | 0 | 0 | 5 resolved, 2 accepted-risk | 4 |
| Project rules | 0 | 0 | 6 resolved, 1 accepted-risk | 4 |
| Compliance | 0 | 0 | 0 | 4 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | A record whose own scope cannot be read gets the scope of the manifest | security | minor | resolved (d81f506) |
| F2 | Text of the manifest reaches server-written fields unquoted, with few limits on its form | security | minor | resolved (d81f506) |
| F3 | One refused OCSF file removes the description of the files that did load from `list_sources` | adversarial | minor | resolved (d81f506) |
| F4 | A deeply nested line without a usable time stops its whole file | adversarial | minor | resolved (d81f506) |
| F5 | A test names the wrong criterion | adversarial | minor | resolved (d81f506) |
| F6 | Hunks traced to tasks | adversarial | info | info |
| F7 | Three documents say more about `notLoaded` than the code does | project rules | minor | resolved (d81f506) |
| F8 | The decision register and one record contradict the change | project rules | minor | resolved (d81f506) |
| F9 | The frozen answers are digests, so a failure shows no difference | project rules | minor | accepted-risk |
| F10 | Guidance layers and style guide checked | project rules | info | info |
| F11 | No findings — compliance | compliance | info | info |
| F12 | No findings — security | security | info | info |
| F13 | The fix of F4 changes the message for an AWS line, which its status says is unchanged | adversarial | minor | accepted-risk |
| F14 | Hunks of the fix commit traced, and what was not checked | adversarial | info | info |
| F15 | The spec delta leaves three statements of the specs false after the fold | project rules | minor | resolved (3f4a10f) |
| F16 | The register still gives the scope rule from before the fix of F1 | project rules | minor | resolved (3f4a10f) |
| F17 | The description of `list_sources` says of every failed source what holds for OCSF files | project rules | minor | resolved (3f4a10f) |
| F18 | Guidance layers, register and style guide checked again | project rules | info | info |
| F19 | No findings — compliance | compliance | info | info |
| F20 | No findings — security | security | info | info |
| F21 | `get_original` gives the three counts in `coverage`, which the documents and the delta say it never does | adversarial | minor | resolved (9732cfe) |
| F22 | One new test fails for a user that is root, where the others of this change are skipped | adversarial | minor | resolved (9732cfe) |
| F23 | Twelve hunks of the fix commit trace to no finding | adversarial | minor | accepted-risk |
| F24 | Resolved findings confirmed, hunks of 3f4a10f traced, and what was not checked | adversarial | info | info |
| F25 | Two more statements of the specs are no longer true for OCSF files after the fold | project rules | minor | resolved (9732cfe) |
| F26 | Guidance layers, register, style guide, documents and release plan checked again | project rules | info | info |
| F27 | No findings — compliance | compliance | info | info |
| F28 | A scope ID that an OCSF event writes as a very large number is rounded, so two accounts can become one scope | security | minor | accepted-risk |
| F29 | Trust boundaries read again, and the fix of the third pass | security | info | info |
| F30 | Resolved findings confirmed, accepted risks judged, hunks of 9732cfe traced, and what was not checked | adversarial | info | info |
| F31 | Guidance layers, register, style guide, documents, records and release plan checked again | project rules | info | info |
| F32 | No findings — compliance | compliance | info | info |
