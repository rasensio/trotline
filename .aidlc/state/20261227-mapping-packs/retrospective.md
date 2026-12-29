# Retrospective: move event-to-technique links into mapping packs

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #36, where "Build and test" passed. All 138 AWS links are in `catalog/packs/aws.json`, an event without a link gets `noMapping`, and the 32 techniques outside ATT&CK are labelled.

## What surprised us?

- **At least eight of the 138 links probably never match a real record.** Their event names are not the ones CloudTrail writes. The code review named two, `sts:SwitchRole` and `rds:CopySnapshot` (`code-review.md`, "For a later item"). `requirements.md`, "Risks", gave `cloudwatch:DeleteLogGroup` as an example. This retrospective found the rest by comparing the service names with the AWS documentation and the sample evidence. The list is in `20261229-correct-aws-event-names`.
- **This matters more since the change.** An analyst who looks up `logs:DeleteLogGroup`, a way to destroy evidence, is now told that there is no mapping. Before, the list was empty.
- **The order of the packs could hide that an ID was replaced** (`code-review.md.review.md` F4). The test for a second source had registered it only after the AWS pack.
- **The first run without a network did not count,** because its sandbox let connections through. Checking that `curl` and Node were refused showed it (`code-complete.md`, "Checks").
- Testing found no defect, and the review found nothing critical or major.

## What would we do differently?

- Check the names in a data set against the system that produces them, before writing a reason for each. The move was proved complete, but not that the links work.
- Try a second pack both before and after the first.
- After correcting a statement, search all records for it. The second review pass found three that still had the old one (F10).

## What took longer than expected?

- **Review was the longest phase:** 45m 26s of 1h 21m 41s. About 27 minutes of that were a wait: the session reached its usage limit, and the phase went on when the limit was reset. Three passes for six minor points took the rest.
- **Implementation took 18m 49s,** with 138 reasons written by hand.
- The record gives no expected times to compare with.

## Review findings

- **By lens:** adversarial 6 minor, all resolved; security, project rules and compliance none. No compliance pack is installed. None was rejected. The other 11 entries only record what was checked.
- **By phase that could have caught it:** requirements 0, design 1 (F4), implementation 3 (F2, F3, F9). F5 and F10 are about records that went out of date in testing and in the review itself.

**F9, minor: one more reason described a call that does not exist under that name** (`code-review.md.review.md` F9)

- **Could have been caught in:** implementation. F2 had corrected the same fault for `sts:SwitchRole`, and the other names were compared with the AWS service models only after F9.
- **What stops it next time:** a test of the event names, queued as `20261229-correct-aws-event-names`. [test: tools/src/__tests__/aws-pack-event-names.test.ts]
- repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28

**F10, minor: three records still stated what the fixes had changed** (`code-review.md.review.md` F10)

- **Could have been caught in:** none of the three phases. The fixes were made in the review.
- **What stops it next time:** the page on changing a feature asks for a search for other copies after a review finding. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "The three were corrected, but the fourth repeated the wrong claim in two other lines, one of them in the rollback steps." — from 20261229-knowledge-entries-in-guidance, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 44s |
| Design | 3m 59s |
| Implementation | 18m 49s |
| Testing | 5m 09s |
| Review | 45m 26s |
| Deployment | 5m 34s |
| Total | 1h 21m 41s |

## Cost

From `aidlc cost`: $7.80 at API prices, 10.6M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 445k | $0.60 |
| Design | 768k | $1.37 |
| Implementation | 3.8M | $2.90 |
| Testing | 1.6M | $0.62 |
| Review | 3.7M | $2.25 |
| Deployment | 221k | $0.06 |

**The real cost was higher.** Autopilot's log gives $14.38 for the last review session alone. The reviewer agents may be the difference, but the record does not say.

## Queued

- `20261229-correct-aws-event-names`: correct the AWS links whose event names CloudTrail does not use.

## Observed, not queued

- No check compares packs with each other. Two packs can write the same source differently or repeat a link, and only `catalog/README.md` says not to (F4). This matters from the second pack on, which is `20261227-okta-source`.
- F10 is one more case for `20261229-read-change-guidance-early`, which is in the inbox. Neither `requirements.md` nor `design.md` of this instance names the page. A person may want to add this there.
- Some links fit only indirectly, such as `ec2:DeleteSubnet` and `account:GetRegionOptStatus` (`code-complete.md`). Whether to keep them is not decided.
- `metadata.counts.withCloudtrailEvents` in `ttc.json` still says 40, although the file holds no events. `catalog/README.md` explains it.
- The answer keys still expect `T1562.008` and Defense Evasion until `20261227-current-tactics`.
- No run showed that the new tests fail on the old code, except those for F3 and F4: `verify.baseline` is not configured. `verify.command` is not configured either, so there is no test receipt.
- The rollback has not been rehearsed.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
