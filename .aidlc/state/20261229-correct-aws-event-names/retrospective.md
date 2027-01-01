# Retrospective: give the AWS links the event names that CloudTrail records

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #43 on 2027-01-01. CI passed on the branch and on the merge commit. Nine AWS links have a corrected event name. Of the 130 names, 60 are right, 9 were wrong, and 61 could not be confirmed.
- **Checked after the merge:** in a copy of `main` at `9870597`, each of the nine new names gives a technique, and `signin:SwitchRole` gives two. Each of the nine old names gives none, as intended.

## What surprised us?

- **Another item had built a workaround for the wrong names.** `20261227-sigma-import` was merged after the requirements were written. It turned `logs` into `cloudwatch` to match the pack, and its tests expected a wrong name. The design found this by reading the new `main` (`design.md`, "`main` changed after the requirements"; `unattended-stops.md`, entry 8).
- **Nearly half of the names could not be confirmed.** AWS says for many services that all calls are recorded, but does not show the names. About 16,900 pages were searched (`code-complete.md`).
- **The texts claimed more than the record showed** (`code-review.md.review.md` F2). The requirements already said that two of the new names were not confirmed. The pack and its README still said that CloudTrail records all nine, and a test held those sentences in place.
- **Our own sample logs have some of the names that are not confirmed.** This was found for this retrospective. `ssm:SendCommand`, `iam:CreateLoginProfile`, `iam:ListUsers` and `iam:ListRoles` are in `evidence/sample-incident/cloudtrail-mgmt.jsonl`, which the README calls a scrubbed sample. The comparison counted only AWS pages, so it does not mention them. No lookup depends on it.

## What would we do differently?

- Write the texts for users from the results of the comparison, not before it. The design fixed the `description` of the pack in advance, without the names that are not confirmed.
- Group the rows by the kind of evidence before closing the comparison, and check that each kind gives one result. That would have shown F3 and F4.
- Look in the sample logs as well as in the AWS pages, and name them as a separate kind of source.
- Read every file on the list in full during implementation. Two sources were only searched until the review asked (F7). Reading them changed nothing.

## What took longer than expected?

The record gives no expected times to compare with.

- **Implementation was the longest working phase,** with 27 minutes. It includes the comparison of 130 names and a second agent's check of the sources.
- **Review cost the most,** $9.35 of $18.97. It had two passes, and another agent checked all 130 rows again.
- **Deployment took 41 minutes, 34 of them waiting for a person to merge.** Autopilot's log says that the code had changed after the review record. The branch had taken in `main`.

## Constitution and register

There is no constitution. `design.md` names one entry of the decision register:

- **ADR-0001** (the package `yaml`): named only to say that this work does not touch it. Whether it should change was not asked, because the run was unattended.

## Review findings

- **By lens:** adversarial 1 major and 3 minor, project rules 2 minor, security and compliance none above info. All 6 are resolved. 1 more was rejected.
- **By phase that could have caught it:** design 2 (F2, F14), implementation 3 (F3, F4, F7), testing 1 (F5). This is the judgement of this retrospective.

Listed are the major finding, and the minor one that repeats an earlier lesson.

**F2, major: three corrected names were stated as recorded, and the record says they are not confirmed** (`code-review.md.review.md` F2)

- **Could have been caught in:** design, which wrote the sentence although the requirements named two of the three as not confirmed.
- **What stops it next time:** a test reads the three names from the rows and expects the texts to name the limit. It does not find a new claim of this kind. [test: tools/src/__tests__/aws-pack-event-names.test.ts]
- repeats: "A test that pinned the wording of two documents passed while the wording was wrong." — from 20261228-ocsf-value-names, 2026-12-28

**F14, minor: the spec delta kept the claim that F2 had corrected elsewhere** (`code-review.md.review.md` F14)

- **Could have been caught in:** design, which wrote this sentence too, and again when F2 was fixed.
- **What stops it next time:** the guidance asks for every other file that repeats a corrected statement, and it was not followed for the spec delta. `20270101-specs-in-change-guidance`, already in the backlog, adds the specs to its list. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected." — from 20261229-no-short-test-limits, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 33s |
| Design | 5m 57s |
| Implementation | 27m 9s |
| Testing | 3m 7s |
| Review | 16m 3s |
| Deployment | 40m 55s, most of it waiting |
| Total | 1h 35m 44s |

## Cost

From `aidlc cost`: $18.97 at API prices, 18.8M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 968k | $1.25 |
| Design | 2.3M | $2.15 |
| Implementation | 8.2M | $5.91 |
| Testing | 766k | $0.31 |
| Review | 6.6M | $9.35 |
| Deployment | no data | no data |

**Autopilot's log gives more:** $21.44 for five sessions. The record does not explain the difference.

## Queued

Nothing. No finding is open, and the gap behind F14 is already in the backlog.

## Observed, not queued

- 61 names are still not confirmed. Four of them are in the scrubbed sample logs (see "What surprised us?"). `ec2:CreateSnapshot` and `iam:GetUser` are only in the synthetic demo logs, which prove nothing.
- AWS does not fully confirm `cognito-idp:SignUp`, `rds:CopyDBSnapshot` and `signin:SwitchRole`. A real record of each would settle it.
- The wrong names have not been reported to the authors of the Threat Technique Catalog. That was out of scope.
- The console of Identity Center may record group and user changes under `sso-directory`, and the public API records them under `identitystore`. The pack links only the first. Adding links was out of scope.
- The reviewer raised F12 after reading only the first part of an AWS page. The list that answers it is further down on the same page.
- The text of the pull request lists only commit titles. It does not say that the nine old names now give no technique.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
