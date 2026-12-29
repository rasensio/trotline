# Retrospective: an investigation workflow without vendor wording

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #28. The core workflow names no vendor, Phase 1 starts with a coverage report, and `list_sources` returns the AWS advice only when there is AWS evidence. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **A neutral word was narrower than the product name it replaced.** "CloudTrail" covered four classes of events, and "sign-ins and API activity" names only two of them. Three rules had this problem. Implementation found and corrected one (`unattended-stops.md` entry 11), and the review found the other two (`code-review.md.review.md` F2).
- **The list of safeguards was called complete, but had none of the new ones.** It was made from the old files, as AC-5 asked. The rules that this change added were missing until the review (F3).
- **The approved list of vendor names stayed empty.** Every example had a neutral form (`code-complete.md`).

## What would we do differently?

- When one reworded rule turns out to be too narrow, check every rule where the same old word was replaced, before going on.
- When a document is to list every rule, say in the requirements that the rules added by the change belong in it too.
- Give each sentence of a criterion its own check. The last sentence of AC-13 had none (F4), and one of the four report formats in AC-25 had none (F5).

## What took longer than expected?

- **Deployment:** 31m 26s, the longest phase. The check on the pull request had passed at 16:21 UTC, and the merge came at 16:48. The record does not say why.
- **Review:** 19m 09s in two passes, longer than implementation (16m 03s). The second pass confirmed the fixes and found one outdated record (F10).

## Review findings

- **By lens:** security none; adversarial 2 major and 3 minor; project rules none; compliance none. All five are resolved and none was rejected. The other eight entries only record what was checked.
- **By phase that could have caught it:** requirements 1 (F3), design 1 (F2), implementation 1 (F4), testing 1 (F5). F10 came from the review's own fix.

**F2, major: two reworded safeguards were narrower than before** (`code-review.md.review.md` F2)

- **Could have been caught in:** design, which chose the words, by comparing them with the classes that the old source holds. Implementation had a second chance when it corrected the third rule.
- **What stops it next time:** a test requires the same classes in all three rules. It does not compare the meaning of other reworded rules. [test: tools/src/__tests__/workflow-safeguards.test.ts]
- repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28

**F3, major: the list of safeguards left out every safeguard this change adds** (`code-review.md.review.md` F3)

- **Could have been caught in:** requirements. AC-5 covers only the workflow from before, while the spec text promised each safeguard.
- **What stops it next time:** a test fails when a sentence of the two new sections has no entry. A rule added elsewhere is found only if it has the word "stop" or is a phase or a loop-back rule. [test: tools/src/__tests__/workflow-safeguards.test.ts]
- repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

**F4, minor: the AWS advice held two limits that the core workflow lacked** (`code-review.md.review.md` F4)

- **Could have been caught in:** implementation, by reading the finished advice for limits and looking for each in the core workflow.
- **What stops it next time:** a test requires these two limits in both places. It does not find a new one. [test: tools/src/__tests__/guidance-for-sources.test.ts]
- repeats: "Tests that pinned the main statements of a guide left two required ones unprotected, and the deliberate breakages tried were only of statements the tests covered." — from 20261228-update-existing-copy, 2026-12-28

**F5, minor: no test held the columns of one of the four report formats** (`code-review.md.review.md` F5)

- **Could have been caught in:** testing, by comparing the cases of the new test with the four formats that AC-25 names.
- **What stops it next time:** the test now has the fourth format. [test: tools/src/__tests__/unchanged-behaviour.test.ts]
- repeats: the same lesson as F4.

**F10, minor: a record still described the state before the fix** (`code-review.md.review.md` F10)

- **Could have been caught in:** the review, when the fix was made, by searching the instance's records for the corrected claim.
- **What stops it next time:** step 4 of the review instructions already asks for this. [guidance: .aidlc/skills/aidlc-code-review.md]
- repeats: "After it was corrected there, a document and the spec still made the same claim, one of them in other words, so a search for the sentence did not find it." — from 20261227-neutral-tools, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 3m 50s |
| Design | 5m 58s |
| Implementation | 16m 03s |
| Testing | 7m 47s |
| Review | 19m 09s |
| Deployment | 31m 26s |
| Total | 1h 24m 13s |

## Cost

From `aidlc cost`: $10.04 at API prices, 13.7M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 1.0M | $1.32 |
| Design | 1.9M | $2.20 |
| Implementation | 8.3M | $4.75 |
| Testing | 325k | $0.09 |
| Review | 2.2M | $1.67 |

The two real Claude Code sessions in testing cost about $0.73 (`unattended-stops.md` entry 13). That is more than the whole testing phase above, so the total seems to leave them out.

## Queued

Nothing.

## Observed, not queued

- **No run shows the AWS advice in use.** The two real sessions covered Phase 1 only, before the corrections of the review. Whether the agent investigates as well as before is measured in Stage 4.
- **The backlog item `20261227-current-tactics` still names `workflow/schemas/ttc-coverage.md`** as a starting point. The file is now `technique-coverage.md`. Changing that item is a person's choice.
- **The description of pull request #28 is a list of commit titles.** It does not give the differences for users that the release plan lists, such as the renamed report format. The same happened with #22, #23, #24 and #27.
- An entry of `docs/workflow-safeguards.md` that is deleted together with its rule fails no test in most sections. The document says that a person has to compare.
- What a model does with a planted text that looks like guidance is not tested. `20261227-read-only-and-injection-tests` covers it.
- The autopilot watcher, not a person, kept eight interpretations that are still in force: entries 2 to 6, 8, 13 and 18 in `unattended-stops.md`.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB, the size at which consolidation is offered. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
