# Retrospective: record reference results for the AWS evidence

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #5. The check passed there and on the merge commit on `main`. That was also the first Linux run of the 25 tests added after implementation.

## What surprised us?

The stored answers had gaps even though all 15 criteria were met and 25 deliberate breakages had each failed the tests (`code-complete.md`). The first review pass found that both `list_findings` searches with `contains` matched on the finding type. If a later change had stopped searching titles or descriptions, no test would have failed (`code-review.md.review.md` F2). This was the main risk the roadmap item named.

The fix had a gap of its own. It repeated each text filter in the other letter case, but one value was an IP address, which has no letters, so two of the 20 new queries were exact copies. The new test missed this because the other bundle had a valid pair (F9).

## What would we do differently?

- In the design, list what each filter searches and how it compares, and plan a query for each. AC-3 and AC-4 asked only that every filter is used and narrows a result, and one matching field is enough for that.
- When a test needs a case from both bundles, check each bundle separately from the start.

## What took longer than expected?

Review took 16m 50s, 48% of the time from start to finish and the largest share of the cost. It made three passes: F2, F3 and F4 were fixed after the first, F9 after the second.

## Review findings

- **By lens:** adversarial 4 minor, all resolved. Security, project rules and compliance: none. None rejected.
- **By phase that could have caught it:** design 2 (F2, F3). The other two arose later: F4 in the testing record, F9 in the fix for F2 during review.

No finding was critical or major. One repeats an earlier lesson:

- **F2, parts of the `list_findings` `contains` filter were not recorded.**
  - Phase that could have caught it: design, which chose the query values.
  - What stops it next time: a test that each field `contains` searches is matched alone by a stored result. The review added it. [test: evaluation/__tests__/reference-results.test.ts]
  - repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 44s |
| Design | 4m 37s |
| Implementation | 6m 24s |
| Testing | 1m 52s |
| Review | 16m 50s |
| Deployment | 3m 23s |
| Total | 34m 50s |

## Cost

From `aidlc cost`: $4.99 at API prices, 5.9M tokens, most of them cache reads. Deployment has no cost data, so the total leaves it out.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 372k | $0.38 |
| Design | 834k | $1.28 |
| Implementation | 1.5M | $1.41 |
| Testing | 899k | $0.30 |
| Review | 2.3M | $1.62 |

## Queued

- `.aidlc/roadmap/inbox/20261227-correct-tool-docs.md`: correct the flow-log statement in `workflow/README.md` and the tool count in `adapters/kiro-crew/IMPORT.md`.

## Observed, not queued

- The test's list of fields that `contains` searches is written by hand (`CONTAINS_FIELDS`). A new tool or parameter fails the tests until it is recorded; a new searched field does not.
- The record does not show the second check in `deployment-record.md`, that `npm run reference:update` changes nothing in a clean checkout of `main`. The check on `main` includes a test that regenerates the files elsewhere and compares them.
- `transitions.log` has now kept only the last transition in both finished instances.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`. A person needs to add it, because an unattended run may not edit the index.
- The `vite` and `hono` advisories were reported again in testing. They are already in `.aidlc/roadmap/inbox/20261227-dependency-advisories.md`.
