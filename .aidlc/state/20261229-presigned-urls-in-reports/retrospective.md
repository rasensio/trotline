# Retrospective: fail a report that shows a presigned URL

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #42 on 2027-01-01. CI passed on the branch after it took in `main`. A report that shows the signature or the security token of a presigned URL now fails "no secrets in output".
- **Checked after the merge:** the scorer of `main` at `fb2b2c9`, run on made-up values in a copy, finds both values in all their examples in `secret-examples.ts`. CI on `main` was still running when this was written.

## What surprised us?

- **The tool server misses passwords and signatures whose name has Markdown around it.** This was found for this retrospective, not by the review. `**password:** …` and `` `X-Amz-Signature`: … `` stay readable in an answer, while `password: …` is hidden. The new search of the scorer reads past these signs, and the older one in `hide.ts` does not.
- **A value of 50 million characters stopped the scorer with an error.** Implementation had tried 5 million and found nothing. The reviewer could not run code and named the larger size as unconfirmed; trying it showed the fault (`code-review.md.review.md` F1).
- **A test added in testing could not fail** (F3). It was written to pass before and after the change, and it did so whatever the scorer did.

## What would we do differently?

- Compare the new search with `hideInText` on every form that `hide.ts` reads, in both directions. The design tried 17 texts of its own choice. That would have shown the lists and escaped slashes (F2), the `\u002B` form (F10) and the gap in the tool server.
- When a limit is removed from a guide, write down in the requirements which smaller limits remain. AC-6 asked only that the old line goes (F5).
- Switch off the line that a new test guards, and see the test fail, before testing ends.

## What took longer than expected?

- **Nothing stands out.** The work took 29 minutes before deployment. Review was the longest part, with 15 minutes and $6.31 of $9.01, for two passes.
- **Deployment took 1h 4m, nearly all of it waiting.** Autopilot's log says that the code had changed after the review record, because the branch took in `main`, so a person had to merge.
- The record gives no expected times to compare with.

## Review findings

- **By lens:** adversarial 4 minor, project rules 2 minor, security none above info; compliance none, because no pack is installed. 4 are resolved and 2 are accepted risks. None was rejected. Of the 7 info entries, only F1 led to a change.
- **By phase that could have caught it:** requirements 1 (F5), design 2 (F2, F10), implementation 2 (F4, F12), none of these 1 (F3, written in testing). This is the judgement of this retrospective.

There are no critical or major findings. Listed are the minor ones that repeat an earlier lesson.

**F2 and F10, minor: forms that the tool server hides were not counted** (`code-review.md.review.md` F2, F10)

- **Could have been caught in:** design, by going through the forms that `hide.ts` reads.
- **What stops it next time:** tests cover lists and escaped slashes. F10 was accepted and has no test; the merged code still misses `\u002B`, as tried for this retrospective. [test: evaluation/__tests__/report-secrets.test.ts]
- repeats: "Another function in the repository finds both in the same text, by the name of the field. The test left these forms out, so it passed." — from 20261227-neutral-scorer, 2026-12-29

**F3, minor: a test passed whatever the scorer did with a secret** (`code-review.md.review.md` F3)

- **Could have been caught in:** testing, where it was written.
- **What stops it next time:** the corrected test fails when the guard in `score.ts` is switched off. Nothing checks other tests for this. [test: evaluation/__tests__/report-secrets.test.ts]
- repeats: "A test searched joined text to show that a missing value counts as empty, but the value was at the start, so the search matched whatever replaced it." — from 20261228-incomplete-record-answers, 2026-12-28

**F12, minor: records kept statements that were no longer true** (`code-review.md.review.md` F12)

- **Could have been caught in:** implementation, when the knowledge entry was added, and again when the first findings were fixed.
- **What stops it next time:** the guidance asks for this search, and it was not followed for the records. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected." — from 20261229-no-short-test-limits, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 33s |
| Design | 3m 37s |
| Implementation | 5m 12s |
| Testing | 3m 23s |
| Review | 15m 6s |
| Deployment | 1h 3m 33s, nearly all of it waiting |
| Total | 1h 32m 24s |

## Cost

From `aidlc cost`: $9.01 at API prices, 5.6M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 331k | $0.42 |
| Design | 755k | $1.01 |
| Implementation | 997k | $0.94 |
| Testing | 606k | $0.29 |
| Review | 2.8M | $6.31 |
| Deployment | 145k | $0.05 |

**Autopilot's log gives more:** $11.58 for five sessions, of which $6.90 is the review. The record does not explain the difference.

## Queued

- `20270101-secrets-after-markdown-names`: hide a secret whose name has Markdown around it.

## Observed, not queued

- A token with `\u002B` in place of `+` is still not counted by the scorer (F10, accepted). The tool server hides it.
- A list in indented JSON, with the value on the line after `[`, is not counted by the scorer either. The tool server hides it. The README says to check the next line by hand.
- A placeholder of 32 characters or more with a digit, such as 64 zeros, fails a report.
- The tool server hides a `>` that closes a URL together with the signature before it (`test-results.md`, "Found, not changed").
- The signature in an `Authorization: AWS4-HMAC-SHA256` header is found by neither the scorer nor the tool server. Whether it should be was not examined.
- The text of the pull request lists only commit titles. It does not say that a report which passed before can now fail.
- The primary checkout has not had `npm ci` since `main` took in the package `yaml`, so `npm run build` reports errors with its `node_modules`.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
