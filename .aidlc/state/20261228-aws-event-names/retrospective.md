# Retrospective: check AWS events against the official OCSF names

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #19. The tests of the five AWS sources now compare the official name of each number with a name written by hand. Only tests changed. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **No number was wrong.** All names matched with the normalizers unchanged (`test-results.md`, AC-5). The roadmap item had said that this could happen.
- **One criterion does not hold for 32 of the 48 IAM calls.** Their expected numbers are read from `docs/ocsf-aws-mapping.md`, so the same wrong activity in the normalizer and in that document passes. Testing showed it with `PutUserPolicy` (`test-results.md`, "Limit"; `code-review.md.review.md` F2). The design had accepted this limit, but AC-4 was not narrowed to match.
- **Five names still stood only in comments after testing** (`code-review.md.review.md` F4). The trial with replaced names could not show this, because the same numbers were compared in other tests.

## What would we do differently?

- When a design decision limits a criterion, narrow the criterion in the same step. Here testing had to interpret AC-4 (`unattended-stops.md` entry 7), and no person has confirmed that reading.
- When names move from comments into comparisons, search the test files for the comments that are left. The review did this by reading.
- After a fix, compare the commit message with every place it speaks of. The fix for F4 made the message about F3 untrue for two blocks (F9).

## What took longer than expected?

- **Review:** 9m 43s, more than a third of the total, for a change of tests only. It took two passes.
- **Design:** 5m 19s, longer than implementation. It tried the whole change in a temporary copy first, and testing then repeated the trials on the finished code. The early trial did settle that no number was wrong and that the schema check had to be soft.

## Review findings

- **By lens:** adversarial 4 minor (2 resolved, 2 accepted); security, project rules and compliance none. The other 8 entries only record what was checked. None was rejected.
- **By phase that could have caught it:** design 1 (F2), implementation 2 (F3, F4). F9 came from a fix made during the review.

There was no critical or major finding. One minor finding repeats an earlier lesson:

**F2, minor: AC-4 does not hold for 32 of the 48 IAM calls** (`code-review.md.review.md` F2)

- **Could have been caught in:** design, which knew the limit and did not change the criterion.
- **What stops it next time:** the table of 16 IAM calls with names written by hand catches a wrong number for an activity. It does not catch a call placed under the wrong activity in both the normalizer and the document. Adding the other 32 calls to the table would. [test: tools/src/__tests__/aws-cloudtrail.test.ts]
- repeats: "A test proved that every field and number in a mapping document existed in the schema, but not that they meant the right thing." — from 20261227-ocsf-types-and-validation, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 29s |
| Design | 5m 19s |
| Implementation | 2m 52s |
| Testing | 4m 10s |
| Review | 9m 43s |
| Deployment | 2m 19s |
| Total | 25m 51s |

## Cost

From `aidlc cost`: $3.11 at API prices, 4.8M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 424k | $0.34 |
| Design | 952k | $0.76 |
| Implementation | 1.0M | $0.68 |
| Testing | 882k | $0.34 |
| Review | 1.5M | $1.00 |

## Queued

Nothing.

## Observed, not queued

- The 32 IAM calls without a compared name. The design and the review both accepted this, and a mistake in the normalizer alone still fails. Whoever reads `unattended-stops.md` entry 7 can still decide otherwise.
- Two test blocks that compare names have no criterion comment (F9, accepted).
- The trials with 89 replaced names and five changed numbers ran before the review's fixes and were not repeated in full. The fixes changed only comments and added comparisons.
- The names in `docs/ocsf-aws-mapping.md` are not compared with the official ones. The roadmap item left this out.
- `verify.command` is not configured, so there is no test receipt.
- The rollback has not been rehearsed.
- The description of pull request #19 is only a list of commit titles.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
