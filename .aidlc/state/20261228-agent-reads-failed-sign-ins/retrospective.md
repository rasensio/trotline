# Retrospective: tell the agent how to recognise a failed sign-in

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #20. The system prompt and the timeline format now use the same rule as the tools: a call failed when it has an `errorCode`, or when it is a sign-in whose response says `Failure`. The timeline has a new value, `unknown`, for a sign-in that shows no result. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **The new test missed the most likely place for a wrong sentence.** It skipped any list item that held the parts of the right rule. A sentence such as "A call without an `errorCode` succeeded", added to that same item, passed (`code-review.md.review.md` F2).
- **The deliberate breakages did not show this.** Implementation and testing put the old text back, and wrong sentences were tried only as separate items (`code-complete.md`, "What was checked"; F2).
- **The fix left old statements behind.** Five places in three records still gave the earlier reason or test counts (`code-review.md.review.md` F8).

## What would we do differently?

- When a check skips text that looks right, try a wrong sentence inside the skipped text during design.
- When a fix changes how a check works, search all records for the old explanation and the old counts, not only the places the finding lists.

## What took longer than expected?

- **Review:** 12m 13s, for two changed list items and one group of tests. It took three passes. The second confirmed the fix for F2 and found F8; the third found nothing.
- **Deployment:** 12m 57s. The check on the pull request passed at 21:26:56 UTC and the merge came at 21:36:37 UTC. The files read here do not say why.
- Each other phase took under four minutes.

## Review findings

- **By lens:** adversarial 2 minor, both resolved; security, project rules and compliance none. The other 12 entries only record what was checked. None was rejected.
- **By phase that could have caught it:** design 1 (F2). F8 came from the fix made during review, so no earlier phase could have caught it.

There was no critical or major finding. Both minor findings repeat an earlier lesson:

**F2, minor: a sentence added to the rule's own list item is not caught by the test** (`code-review.md.review.md` F2)

- **Could have been caught in:** design, which described the check that way.
- **What stops it next time:** the check now removes only the exact sentences of the rule and looks at everything that is left. Two test cases add a wrong sentence to the rule's own item. [test: tools/src/__tests__/guides.test.ts]
- repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

**F8, minor: the fix left the earlier reasoning and test counts in three records** (`code-review.md.review.md` F8)

- **Could have been caught in:** no earlier phase; it was made during review.
- **What stops it next time:** the rule in step 4 of the review skill, that a fix corrects every copy of a claim in the same commit. The rule already existed and was missed; the second review pass caught it. [check: .aidlc/skills/aidlc-code-review.md]
- repeats: "After a tool was added, a diagram, its text alternative and a knowledge entry still gave the old number of tools. The test for the number read only the files that the task had listed, so it passed." — from 20261227-evidence-honesty, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 30s |
| Design | 2m 46s |
| Implementation | 3m 08s |
| Testing | 2m 24s |
| Review | 12m 13s |
| Deployment | 12m 57s |
| Total | 34m 58s |

## Cost

From `aidlc cost`: $2.51 at API prices, 3.8M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 430k | $0.32 |
| Design | 531k | $0.41 |
| Implementation | 674k | $0.48 |
| Testing | 667k | $0.28 |
| Review | 1.5M | $1.01 |

## Queued

Nothing.

## Observed, not queued

- `20261227-neutral-workflow` (Stage 2) will remove vendor names from both texts, and the new rule names `signin.amazonaws.com`. That item does not mention the rule or its test. The test compares whole sentences in these two files, so it will fail when the rule is moved or reworded, and has to move with it.
- No agent run was done, so the effect on an investigation is not known. The roadmap item accepts this.
- The test does not find the same mistake without the words "error code", such as "a sign-in with no error succeeded" (`design.md`, Risks).
- Nothing compares the rule in the instructions with the rule in `tools/src/aws/cloudtrail.ts`, so the two can drift apart (`design.md`, Risks).
- `verify.command` is not configured, so there is no test receipt.
- The rollback has not been rehearsed.
- The description of pull request #20 is only a list of commit titles, as in #17.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
