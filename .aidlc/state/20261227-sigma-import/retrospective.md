# Retrospective: suggest mapping pack entries from Sigma rules

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #38 on 2027-01-01, where "Build and test" passed. `npm run catalog:suggest` turns local Sigma rules into suggested links for AWS CloudTrail events. No lookup uses one before a person marks it as reviewed.
- **Checked after the merge:** in a fresh copy of `main` at `2cc371a`, the command read the 10 made-up rules and wrote 4 entries, all with `"reviewed": false`. `cloudtrail:StopLogging` still gives `T1685.002`. `deployment-record.md` asks for both.

## What surprised us?

- **Small files were the danger, not large ones.** A rule of 21 KB could use all memory, and three files of 256 KB could end the run without a list (`code-review.md.review.md` F1, F11). The size limit of 256 KB for a file did not help.
- **The design's measurement missed the slow case.** It gave half a second as the largest cost of a file. A file with 32,000 keys took 12.7 seconds (`unattended-stops.md`, entry 13).
- **The documented way to use a reviewed pack failed four tests.** The review predicted two, and following the steps in a copy showed two more (F5).

## What would we do differently?

- Write down in the design, for input from outside, what one rule, one file and the whole run may cost in time, memory and output. The limits came one by one, in implementation, testing and two review passes.
- Follow each documented procedure once in a copy before the review. Implementation tested the text for `NOTICE`, but not all the steps together.
- Ask of each test for "this change adds nothing" whether it should still hold after the next change.

## What took longer than expected?

- **Review was the longest phase of work,** with 39m 3s of 70m 50s before deployment. It had three passes, and the second found a major fault that the first had missed (F11).
- **The merge came almost three days after the pull request.** It waited for the owner's answer about the package `yaml`, and because code had changed in a merge conflict after the review. The whole run was also paused on 2026-12-30.
- The record gives no expected times to compare with.

## Constitution and register

- **ADR-0001,** read YAML with the package `yaml`: should it change? Not asked, because this was written unattended. The owner accepted it on 2027-01-01.
- There is no constitution and no `constitution-crossings.md`.

## Review findings

- **By lens:** security 2 major and 3 minor; adversarial 1 major and 4 minor; project rules 1 rejected; compliance none, because no pack is installed. Of the 10 that were not rejected, 8 are resolved and 2 are accepted risks. None was critical. The other 10 entries only record what was checked.
- **By phase that could have caught it:** requirements 0, design 5 (F1, F3, F6, F11, F17), implementation 5 (F2, F5, F7, F8, F18). This is the judgement of this retrospective.

Listed are the major findings, and the minor ones that repeat an earlier lesson.

**F1, major: one small rule could use all memory** (`code-review.md.review.md` F1)

- **Could have been caught in:** design. It limited the parts of a condition, but not the lists that grow when parts are joined.
- **What stops it next time:** a limit on the work for a whole rule, tested with the rule of the finding. [test: tools/src/__tests__/sigma-rule.test.ts]
- repeats: "A limit on the length of one value from a log did not limit the list that holds it: 20 values just under the limit could still make every answer too long to read." — from 20261227-typed-scopes, 2026-12-28

**F11, major: a few files could end the run without a list** (`code-review.md.review.md` F11)

- **Could have been caught in:** design, or when F1 was fixed. Every limit was for one rule, and none for the run.
- **What stops it next time:** a limit of 20 MB for the written file, tested with 20 rules at the limits of one rule. [test: tools/src/__tests__/sigma-suggest.test.ts]
- repeats: the same lesson as F1, from 20261227-typed-scopes, 2026-12-28

**F5, major: a pack added as the README says failed the tests** (`code-review.md.review.md` F5)

- **Could have been caught in:** implementation, by following the README in a copy.
- **What would stop it next time:** following the steps in a copy. The new test runs the pack checks on a made-up reviewed pack, but the review notes that it also passes on the old code. [observation]

**F6, minor: deleting the field with the rules also switched off the licence check** (`code-review.md.review.md` F6)

- **Could have been caught in:** design. It said that a test cannot see what was removed.
- **What stops it next time:** a reviewed link without its rules is now reported. An entry that loses both the mark and the rules still cannot be recognised. [test: tools/src/__tests__/mapping-packs.test.ts]
- repeats: "A check that compares each value with a setting would have passed for every file if the setting was missing, because a comparison with a missing value is never true." — from 20261229-no-short-test-limits, 2026-12-29

**F8, minor: three guards could be removed without a failing test** (`code-review.md.review.md` F8)

- **Could have been caught in:** implementation. An earlier check stopped every case that was tried.
- **What stops it next time:** a test for the guard that keeps an existing file. The other two guards still have none, for the reasons in the finding. [test: tools/src/__tests__/sigma-suggest.test.ts]
- repeats: "Tests for a check that refuses unsafe input passed although parts of the check could be removed." — from 20261228-launcher-eval, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 28s |
| Design | 5m 49s |
| Implementation | 18m 9s |
| Testing | 5m 21s |
| Review | 39m 3s |
| Deployment | 67h 5m, nearly all of it waiting |
| Total | 68h 16m |

## Cost

From `aidlc cost`: $9.97 at API prices, 13.8M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 375k | $0.47 |
| Design | 978k | $1.58 |
| Implementation | 5.2M | $3.93 |
| Testing | 1.7M | $0.61 |
| Review | 5.5M | $3.39 |

**Autopilot's log gives more:** $23.73 for six sessions, of which $14.45 is the review and $0.29 the merge conflict. The reviewer agents may explain part of the difference, but the record does not say.

## Queued

Nothing.

## Observed, not queued

- **`20261229-correct-aws-event-names`, now in progress, will make two tests of this change fail.** In a copy of `main`, renaming `cloudwatch:DeleteLogGroup` and the other log and Cognito events in `aws.json` failed two tests in `sigma-suggest.test.ts`, which expect the old name. The table `OTHER_NAMES` in `catalog/suggest.ts` then has no use either. The requirements of that item say only that the tests have to run on the merged code.
- Until then, the command takes over such a name from the AWS pack for a new link too, so it can suggest `cloudwatch:DeleteLogGroup`, which CloudTrail probably never records. A test expects this.
- F17 and F18 stay as accepted: one hostile file can use up the 20 MB, and the printed reason overstates the size.
- Implementation again had a first run without a network that did not count, because its block let connections through (`code-complete.md`, "Checks"). `20261229-network-block-for-checks` is in the backlog for this.
- Most suggestions from the 58 public AWS rules look poor (`code-complete.md`). Nobody has reviewed any of the 106.
- The public rules were not read again after the merge.
- The text of the pull request lists only commit titles. It does not say that `npm ci` is needed for the new package.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
