# Retrospective: AWS evidence on OCSF

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #16. The five AWS log sources are converted to OCSF events, and the tools filter, group and order those events. Every stored reference answer is unchanged. Answers changed only for records with broken values, and `docs/ocsf-aws-mapping.md` lists them. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **The one mistake in the code was in a value that no tool shows yet.** When S3 logs a copy, the record for the object that was read became a Write (`code-review.md.review.md` F2). The stored answers could not show it, and neither sample holds such a record.
- **Broken values changed more answers than the design listed.** The design named 7 kinds of input and the mapping document now has 15 (`code-review.md.review.md` F7; `unattended-stops.md` entry 11). Comparing the old build with the new one found them.
- **A deliberate breakage looked caught when it was not.** Swapping two account values only failed the build check. Written so that it compiled, it passed every test (`test-results.md`, "Can the tests fail?").
- **A check handed to this item was not done.** `20261228-ocsf-value-names` left the comparison of AWS events with the official OCSF names to this item. The two ran at the same time. This item's requirements never named the check, and its tests do not use `namesIn`.

## What would we do differently?

- For each rule that reads part of a name, look up the source's other names with the same part before writing the rule. The first fix for F2 listed one exact name, and the second review pass found that a sibling would still be wrong (F13).
- When a claim is corrected, search for every copy of it in the same step. F14 and F19 were copies that the fixes before them had left.
- Read the hand-overs of items that merge while this one is open. `20261228-ocsf-value-names` merged during this item's review.

## What took longer than expected?

- **Review:** 24m 46s in three passes, longer than implementation (18m 07s). The first two passes each led to a small code fix and several corrections of text.
- **Deployment:** 24m 37s. The branch was ready about two minutes after the review ended, and the pull request was merged about 21 minutes later. The record does not say why.

## Review findings

- **By lens:** adversarial 10 minor (7 resolved, 3 accepted), project rules 1 minor (accepted), security and compliance none. The other 10 entries only record what was checked. None was rejected.
- **By phase that could have caught it:** design 2 (F2, F13), implementation 9 (F3 to F9, F14, F19).

There was no critical or major finding. One defect, found in two steps, repeats an earlier lesson:

**F2 and F13, minor: the source read of an S3 copy becomes Write** (`code-review.md.review.md` F2 and F13)

- **Could have been caught in:** design, which gave `COPY` the meaning Write without the variants that end in `_GET`.
- **What stops it next time:** test cases for both source reads and for the write of a part. [test: tools/src/__tests__/aws-s3-access.test.ts]
- repeats: "A list of the ways a new format would change today's answers missed six cases, such as events without a caller and the order of findings before a limit. The stored results could show only one of them, because the sample data held no records of the other kinds." — from 20261227-ocsf-types-and-validation, 2026-12-28

AWS documents `REST.COPY.OBJECT_GET`. That S3 also writes `REST.COPY.PART_GET` is not confirmed; the rule covers both.

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 08s |
| Design | 7m 27s |
| Implementation | 18m 07s |
| Testing | 8m 19s |
| Review | 24m 46s |
| Deployment | 24m 37s |
| Total | 1h 25m 24s |

## Cost

From `aidlc cost`: $13.32 at API prices, 16.3M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 714k | $0.69 |
| Design | 1.9M | $2.83 |
| Implementation | 7.7M | $6.59 |
| Testing | 2.9M | $1.00 |
| Review | 3.1M | $2.21 |

## Queued

- `.aidlc/roadmap/inbox/20261228-aws-event-names.md`: compare the numbers in converted AWS events with their official names, as the Okta tests do. No open item covers this.

## Observed, not queued

- The wider rule in F13 rests on the reviewer's memory of real logs, not on an AWS document.
- The comparison of the old and the new build covered one unusual value at a time, not combinations, and its script was not kept (F5, accepted).
- Very large files were not measured. `20261227-offline-safety-and-scale` owns that.
- Until `20261227-evidence-honesty` is done, lines that are not a JSON object are skipped without a count.
- The normalizers name some local values in snake_case after OCSF fields, and the style guide has no exception for that (F9, accepted).
- `aws-shape.ts` is temporary. Stage 2 has to remove it.
- The rollback has not been rehearsed.
- The description of pull request #16 is only a list of commit titles, as in #13 to #15.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
