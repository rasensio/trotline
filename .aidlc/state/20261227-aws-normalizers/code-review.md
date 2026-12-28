# Code review: AWS evidence on OCSF

**Result:** no critical and no major finding. Of 11 minor findings, seven are fixed and four are accepted with a reason. No answer of a tool changed during the review.

- **Reviewed:** `git diff main...237f00f`, the whole change, tests, docs and records included. Only this instance's records changed after it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run code; the checks below were run for it.

The one mistake in the code was in the new events, which no tool returns yet: when S3 logs the copying of an object, the record for the object that was read became a Write. It is now a Read (F2, F13).

## Checks on the final code

Each was run on `237f00f`.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 965 of 965 tests pass |
| Build and tests, Linux, `node:22` container (Node 22.24.0), clean clone after `npm ci` | build passes; 964 pass, 1 skipped. The skipped test runs on macOS only and is older than this branch |
| Scorer samples (AC-13) | `sample-incident-good.md` passes (100), `sample-incident-weak.md` fails (23) |
| `npm audit` | 0 vulnerabilities |
| `evidence/`, `evaluation/`, `incomplete-records.test.ts`, package files, `normalizer.ts`, `tools/src/ocsf/`, `third_party/` | unchanged since the branch left `main` |

The project has no lint or docs check, and `verify.command` is not set, so there is no test receipt.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 3 open (nothing found) |
| Adversarial | 0 | 0 | 7 resolved, 3 accepted-risk | 2 open (fixes confirmed) |
| Project rules | 0 | 0 | 1 accepted-risk | 2 open (nothing found) |
| Compliance | 0 | 0 | 0 | 3 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | The source read of an S3 copy becomes Write | adversarial | resolved (68296b2), with a test |
| F3 | A record without a time keeps an event with more invented values than the comment says | adversarial | resolved (68296b2), comment only |
| F4 | The mapping document leaves out three things the code does | adversarial | resolved (68296b2), docs only |
| F5 | The proof that the list of changed answers is complete cannot be repeated | adversarial | accepted-risk: the comparison needs a build of the old code, so its script would be of no use after the merge; stored answers and tests guard the answers from now on |
| F6 | An existing isolation check now ignores block comments in every file | adversarial | resolved (68296b2), the check is strict again except for one header |
| F7 | `design.md` still says what the code no longer does | adversarial | resolved (68296b2), records only |
| F8 | The `README.md` hunk traces to no task | adversarial | accepted-risk: one word, part of the docs update |
| F9 | Local names in snake_case against the style guide | project rules | accepted-risk: they repeat the OCSF field they fill |
| F10 | No findings — compliance | compliance | info |
| F11 | No findings — security, re-review | security | info |
| F12 | The resolved findings hold, and the accepted risks are reasonable | adversarial | info |
| F13 | The source read of a multipart copy would still become Write | adversarial | resolved (19a876e), with a test |
| F14 | Two document gaps of the kind that F3 and F4 closed remain | adversarial | resolved (19a876e), docs only |
| F15 | No findings — project rules, re-review | project rules | info |
| F16 | No findings — compliance, re-review | compliance | info |
| F17 | No findings — security, third pass | security | info |
| F18 | The resolved findings hold | adversarial | info |
| F19 | Two copies of what F14 corrected still name the address only | adversarial | accepted-risk: the copy in `design.md` is corrected; one row of the mapping document stays, true for the only values AWS writes |
| F20 | No findings — project rules, third pass | project rules | info |
| F21 | No findings — compliance, third pass | compliance | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
- **`REST.COPY.PART_GET` in AWS documents.** AWS names only `REST.COPY.OBJECT_GET`. The rule covers both.
