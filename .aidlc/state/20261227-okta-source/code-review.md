# Code review: Okta System Log as a source

**Result:** the change is ready for a pull request. Four passes found nothing critical or major, and 10 minor points. 8 are fixed and 2 are accepted risks. No question to a person is open.

- **Reviewed:** `git diff main...64b8337`, with `main` at `0d43caa`: the whole change, tests, documents and records included. After it, only records of this instance changed.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`. It reads and does not run the tests. The checks below were run for it.

## What the review changed

No product code changed. The fixes are in documents, tests and records.

- **Documents that were out of date with a second pack and source** now name Okta: `catalog/README.md` (F5), `README.md` and the diagram in `docs/ARCHITECTURE.md` (F10), and `evaluation/README.md` (F14).
- **The list of what still ties the project to AWS is complete** (F2, F8): the code for Okta loads six AWS files through shared code. A test compares the list with the imports.
- **`catalog_lookup` knows an Okta event by its type alone** (F9). An agent that asks for `Okta:user.session.start`, the form in the description of the tool, gets no technique. This is now documented and tested, and not changed: AC-18 does not allow another description in this item.
- **A test covers an Okta file that cannot be opened** (F3).
- **The records say that the changed stored answers are approved** (F18). Rodrigo Asensio kept them on 2027-01-01 in the autopilot watcher, while the review ran.

## Accepted risks

- **F4:** the list of changed shared files is compared with the branch by hand. Last done on `9091892`: 31 files outside `.aidlc/`, which are the 16 listed, 12 of Okta and the 3 registrations.
- **F15:** the manual and the architecture page in `docs/product/` still name only AWS logs as today's evidence. They follow the stages of the product plan, and Stage 4 ends with a later item, `20261227-non-aws-incident`.

## Checks on the final code

Run on `64b8337`.

| Check | Result |
|---|---|
| `npm run build`, macOS with Node 24.15 | exit 0 |
| `npm test`, macOS with Node 24.15 | exit 0; 117 files, 4,226 of 4,226 tests pass |
| `npm run build` and `npm test`, Linux arm64 with Node 22, clean clone | exit 0; 4,225 tests pass, 1 skipped |
| `npm audit` | 0 vulnerabilities |
| `aidlc spec fold --dry-run` | all 6 entries apply |
| The new tests for F3, F8 and F9 | fail without the fix, or with the fault put in |

- **One timing test failed once on Linux,** in the first run, on `5fcdcdd`: "can be nested as deep as it likes" in `hide-json.test.ts` took 376 ms of processor time, with a limit of 320 ms, while the computer was busy. This branch does not touch that test or the code it measures. Alone it passed 3 of 3 times here and on `main`, and it passed in every later full run.
- **Not run:** a lint or docs check, because the project has none. `verify.command` is not set, so there is no test receipt.
- **Not tried:** a real Okta export, and x64 Linux. "Build and test" on the pull request runs the second.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 4 (nothing found) |
| Adversarial | 0 | 0 | 5 resolved, 1 accepted risk | 1 (nothing found) |
| Project rules | 0 | 0 | 3 resolved, 1 accepted risk | 1 (nothing found) |
| Compliance | 0 | 0 | 0 | 4 (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1, F7, F12, F17 | No findings — security, each pass | security | info |
| F2 | The list of ties to AWS leaves out the imports of `okta-shape.ts` | adversarial | resolved (96822d7) |
| F3 | No test shows what the documents say about an Okta file that cannot be opened | adversarial | resolved (96822d7) |
| F4 | The list of design faults is compared with a hand-written list, not with the branch | adversarial | accepted risk |
| F5 | `catalog/README.md` still describes a catalog with one pack | project rules | resolved (96822d7) |
| F6, F11, F16, F20 | No findings — compliance, each pass | compliance | info |
| F8 | The new sentence about AWS files names five, and the code loads six | adversarial | resolved (073419d) |
| F9 | `catalog_lookup` finds no technique for an Okta event in the form that its description gives | adversarial | resolved (073419d) |
| F10 | `README.md` still says that `catalog_lookup` maps CloudTrail events | project rules | resolved (073419d) |
| F13 | No findings — adversarial, third pass | adversarial | info |
| F14 | `evaluation/README.md` still says that only `ocsf` is left out | project rules | resolved (9091892) |
| F15 | The product manual still gives AWS logs as the only evidence today | project rules | accepted risk |
| F18 | A record says that the open question is answered, and three others call it open | adversarial | resolved (28ce87b) |
| F19 | No findings — project rules, fourth pass | project rules | info |
