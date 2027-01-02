# Retrospective: more ways to say that two names are one person

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #59 on 2027-01-02, with a merge commit. The 17 sentences of the requirements count as stated, and the tested denials, doubts and sentences about another person do not.
- **Checked for this retrospective:** "Build and test" passed on the pull request. On `main` it was still running for the merge commit. In a clone of `main` at `1bbdf7bb`, the build and the three test files for this check pass, 577 tests. The good sample report passes with 100, and the one without the link fails with 100 and names the link. `df5bcf0c` is in `main`.

## What surprised us?

- **The longer list does not help with other wordings.** For this retrospective, 18 more fair sentences were given to the scorer. Three count as stated, and the same three count with the 14 old words alone. "`imogen.tarrant` is known in AWS as `wx20417`" and "`imogen.tarrant` (AWS session `wx20417`) opened the port" are missing. An agent that knew the list wrote these sentences, so this is no measure of real reports. Queued.
- **One comparison is enough to pass.** "The source address of `wx20417` corresponds to `imogen.tarrant`'s sign-in address in Okta" was added to the sample report without the link. The report then passes with 100. The review had accepted this risk (F18). Queued with the above.
- **Each new word opened new ways to pass wrongly.** With only the key changed, all 33 trial sentences about another person counted as stated (`design.md`, "Tests"). The design covered these, and the review found close variants that still passed (F2).
- **CI failed on the pull request** because of a checksum that another item had added to `main` (`unattended-stops.md`, entry 14).

## What would we do differently?

- **Write some test sentences after the words are chosen, and do not tune for them.** The twelve sentences of the item and their reversed forms were both the goal and the test, so passing them could not show how the list does with others.
- **Answer the item's own challenge first.** It said that a fixed place in the report may be simpler and more reliable. The requirements left it out of scope, because it changes the report format and the prompt.
- **Merge `main` and run the tests before opening the pull request.** The release plan asked for this in step 1. Pull request #58 was merged at 09:10, and the branch had no merge of `main` until 09:26, after the failure.

## What took longer than expected?

- **The review:** 23 of 60 minutes and $8.17 of $11.73, in three passes. Three of its nine minor findings came from its own corrections and the texts about them (F11, F12, F13).
- **The CI failure:** the first run started at 09:21, and the run that passed ended at 09:36.

## Review findings

- **By lens:** adversarial 9 minor, of which 7 are resolved and 2 are accepted risks (F3, F18). Security and project rules found nothing, and no compliance pack is installed. None was rejected. The other 12 entries only record what was checked.
- **By phase that could have caught it:** requirements 1 (F18), design 2 (F2, F3), implementation 2 (F5, F6). F4 came from the release plan, and F11 to F13 from corrections during the review. This is the judgement of this retrospective.

No finding is critical or major. Two minor ones repeat an earlier lesson.

**F2, minor: close variants of "someone other than" passed with the new link words**

- **Could have been caught in:** design, which listed the relations in the singular and only some words for somebody else.
- **What stops it next time:** tests hold the variants that were found. Others still pass, and the README says so. The queued item would make the result depend less on such lists. [test: evaluation/__tests__/links.test.ts]
- repeats: "Testing and three review passes each found wordings of denial or doubt that still passed, and each correction covered mainly the forms just found." — from 20261227-cross-source-incident, 2027-01-02

**F18, minor, accepted risk: a comparison of two addresses counts as the link**

- **Could have been caught in:** requirements. They name the risk of loose words, and no criterion covers a comparison.
- **What stops it next time:** nothing yet. AC-3 of the queued item asks for a test. [test: evaluation/__tests__/wexcombe-incident.test.ts]
- repeats: "The review found that a few common phrases were enough to pass one score." — from 20261227-non-aws-incident, 2027-01-01

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 1s |
| Design | 4m 51s |
| Implementation | 8m 53s |
| Testing | 3m 43s |
| Review | 23m 7s |
| Deployment, with the CI fix and the merge | 17m 49s |
| Total | 1h 0m 24s |

## Cost

From `aidlc cost`: $11.73 at API prices, 7.8M tokens, most of them cache reads. There is no data for deployment, so the CI fix is not in the table.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.7M | $0.63 |
| Design | 1.2M | $1.41 |
| Implementation | 1.6M | $1.30 |
| Testing | 0.6M | $0.23 |
| Review | 3.8M | $8.17 |

## Queued

- `20270102-link-in-a-fixed-place`: changes the agent's instructions, so it should not come between runs that are compared.

## Observed, not queued

- `evaluation/README.md` does not say that a comparison can count as the link. Only the pull request and the release plan do.
- "An account other than `imogen.tarrant`" and a table row with the other person in one cell still count as the link (F2, F3). The README names both.
- The change to the checksum test in `b5468977` was made after the last review pass, and no reviewer has read it.
- The autopilot watcher, not a person, kept the six interpretations in `unattended-stops.md`: entries 2, 3, 4, 6, 12 and 14. Entry 9, a deviation, has no review line.
- The full rollback has not been rehearsed. The smaller one was, before the last changes of the review.
- `.aidlc/knowledge/modules/source-guide.yaml` is not valid YAML, so `aidlc knowledge` skips it (`code-complete.md`).
- The primary checkout still does not have the package `yaml`, so `npm ci` is needed there before a build.
- `lessons.md` is over 80 KB and has more than 25 sections, so consolidation is due. That needs a person.
