# Retrospective: today's answers for incomplete AWS records

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #14. A small bundle of made-up incomplete records and 81 tests state what the tools answer for them today. No tool changed. "Build and test" passed on the pull request, after the branch was updated with `main`, and on the merge commit.

## What surprised us?

- **Tests written to protect every fallback still missed eight.** All 69 tests from the implementation phase passed. Testing then broke the fallbacks in the code one at a time, and eight breakages failed no test in the whole suite (`test-results.md`, "Found and fixed").
- **The document that lists the expected differences is incomplete too.** The table in `docs/ocsf-aws-mapping.md` does not mention nine of the answers tested here: the search for `null` that finds a flow record without a port, and the eight fallbacks above (`unattended-stops.md` entries 3 and 8).
- **Two tests looked useful and showed little.** One searched for text next to a missing value and passed whatever stood in its place. The other expected a DNS record not to be found, which says nothing about the answer for its gap (`code-review.md.review.md` F3 and F4).

## What would we do differently?

- List the fallbacks from every function that converts a record. The design named `principalOf` and `normalize`, which handle CloudTrail only, plus some values of the other logs. The missing DNS name was not on the list, and the review found it.
- For each incomplete record in the fixture, state the answer for its own gap in the requirements. The DNS record had none.

## What took longer than expected?

Deployment took 23m 09s of the 49m 32s total. The check on the pull request took 28 seconds and ended about 20 minutes before the merge. The record does not say what the wait was for. Review took 12m 32s and three passes: the first two led to changes, and the build and tests were repeated on macOS and Linux.

## Review findings

- **By lens:** adversarial 5 minor; security, project rules and compliance none. All five were resolved. The other 13 entries only record what was checked. None was rejected.
- **By phase that could have caught it:** requirements 1 (F4), design 1 (F3). F2 concerns tests added in the testing phase. F10 and F11 concern the review's own first fixes. No earlier phase could have caught those three.

There was no critical or major finding. Two minor findings repeat an earlier lesson:

**F3, minor: a test for a missing event name passed whatever replaced the name** (`code-review.md.review.md` F3)

- **Could have been caught in:** design, which chose the search text.
- **What stops it next time:** two tests search across a missing user agent, which stands between two present values, so only an empty text matches. [test: tools/src/__tests__/incomplete-records.test.ts]
- repeats: "Stored results that used every search filter still missed part of one: its queries all matched on the same field, so dropping the other two fields would have gone unnoticed." — from 20261227-aws-reference-results, 2026-12-27

**F4, minor: no test stated the answer for a DNS record without a query name** (`code-review.md.review.md` F4)

- **Could have been caught in:** requirements, which asked for the record but not for its answer.
- **What stops it next time:** a test states that the returned name is empty. [test: tools/src/__tests__/incomplete-records.test.ts]
- repeats: the same lesson as F3. The record was in the tests, but none of them depended on its gap.

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 16s |
| Design | 4m 01s |
| Implementation | 3m 48s |
| Testing | 3m 46s |
| Review | 12m 32s |
| Deployment | 23m 09s |
| Total | 49m 32s |

## Cost

From `aidlc cost`: $4.11 at API prices, 5.3M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 555k | $0.65 |
| Design | 1.3M | $0.98 |
| Implementation | 680k | $0.88 |
| Testing | 789k | $0.39 |
| Review | 2.0M | $1.21 |

## For `20261227-aws-normalizers`

`requirements.md`, "Out of scope", hands over nine answers that the differences table does not list. Each has a test, so a change to one fails. Whoever changes one on purpose has to add it to the table with its reason:

- `network_search` with `contains: "null"` finds the flow records without a port.
- When the caller has no ARN, the principal is the first of these that is present: the user name, the session issuer's ARN, the session issuer's user name, the principal ID, the type. That is five answers.
- An event without a time has an empty `eventTime`, and one without a user agent an empty `userAgent`.
- An event without a category has the category `Management`.

## Queued

Nothing. The hand-over above belongs to `20261227-aws-normalizers`, which is already in progress, and its AC-4 asks for every difference to be listed.

## Observed, not queued

- Some fallbacks for DNS, flow, S3 access and finding records were never broken on purpose, such as a finding without a region (`test-results.md`, "Coverage"). `20261227-aws-normalizers` replaces that code, so a change there could go unnoticed.
- The tests of the five caller fields give each caller one field only. They do not show which field wins when a caller without an ARN has several.
- The count "45 of 47 breakages caught" cannot be checked from the repository, because the breakages are not kept (`code-review.md.review.md` F6 and F16).
- If closing the test client fails, the temporary folder of the last test block stays behind (F16). It holds one file of made-up records.
- The description of pull request #14 is only a list of commit titles, as in #13.
- The rollback has not been rehearsed.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
