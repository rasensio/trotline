# Retrospective: a synthetic incident with no AWS data

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #51 on 2027-01-01 (local time), with a merge commit. There is now a practice incident with only an Okta log. Its good sample report passes, and the careless one fails.
- **Checked:** "Build and test" passed on the pull request and on the merge commit. On the close-out commit it was still running. For this retrospective, `larkfield-incident.test.ts` was run on the branch at `d8f8d65`: 70 of 70 tests pass. In the history of `main`, the key (`b77e085`) comes before the evidence (`041f080`).

## What surprised us?

- **A report could pass the score for gaps without naming a gap.** The design chose phrases so that this would not happen by chance. The review still found four loose ones, which together gave 83 where 75 is enough (`code-review.md.review.md` F5, F13). One was taken out before the merge.
- **The three AWS keys have the same weakness.** This was tried for this retrospective. Texts of two or three sentences that name no gap get 83, 75 and 100. The next backlog item publishes scores from such keys.
- **Two made-up product names were real products** (F2). The tests checked addresses, domains and IDs, but not names.
- **The pull request did not have the text that was written for it.** The item asks that it says to keep both commits (AC-2). The release plan had this text, and autopilot opened the pull request with a list of commits instead. No harm was done, because it was merged with a merge commit.

## What would we do differently?

- Score a text that names no gap while the key is written, before the evidence exists. The key could then have been corrected without a change after the evidence.
- Look up every invented name of a product or company before the evidence is generated.
- Queue an untrue statement that is found outside the scope. Implementation found one in `docs/product/manual.html`, and only the records of this instance named it.
- Write random data so that the attack does not differ in form. In the first draft, normal sign-ins began on whole minutes and the attack did not (`code-complete.md`). A test checks this now.

## What took longer than expected?

- **The wait for a person took 98 of the 156 minutes.** CI passed at 18:44 and the answer came at 20:21, local time. This was planned: the merge had to wait until a person had judged the answers (`unattended-stops.md`, entry 4).
- **Review took 22 minutes** and more than half of the cost, for three passes and eleven minor findings. `aidlc cost` counts 11 of the 22 minutes as active.
- The record gives no expected times to compare with. The roadmap item said "days".

## Review findings

- **By lens:** security 2 minor; adversarial 8 minor; project rules 1 minor; compliance none, because no pack is installed. Eight are resolved and three are accepted risks. None was rejected. The other 8 entries only record what was checked.
- **By phase that could have caught it:** requirements none, design 4 (F2, F4, F5, F17), implementation 5 (F6, F7, F8, F9, F11), none of these 2 (F13, F14, which came from the review itself). This is the judgement of this retrospective.

There was no critical or major finding. Listed are those that repeat an earlier lesson, and F5 with F13, because they led to a lesson.

**F5 and F13, minor: words that earn a gap without naming it, and a record that understated the effect**

- **Could have been caught in:** design, which chose the words.
- **What stops it next time:** a test for every key, queued as `20270101-gap-words-in-older-keys`. Today only the Larkfield key has one. [test: evaluation/__tests__/answer-keys.test.ts]

**F11, minor: the first list of names that were looked up left out the companies**

- **Could have been caught in:** implementation, when F2 was corrected.
- **What stops it next time:** the test now holds both lists, for this incident only. [test: evaluation/__tests__/larkfield-incident.test.ts]
- repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28

**F9, minor: `evaluation/README.md` still said "the three bundles"**

- **Could have been caught in:** implementation, which read this file in full.
- **What stops it next time:** the guidance already asks for this, and it was followed. It was still missed. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "A second source and a second data file made several documents incomplete, and one sentence untrue." — from 20261227-okta-source, 2027-01-01

**F14, minor: two tests failed in a copy without a git repository**

- **Could have been caught in:** no phase of this change. The copy was made for the review.
- **What stops it next time:** a message in `catalog-data.test.ts` and `catalog-update.test.ts` that names the missing repository. This is the third instance that lost a run to it. It is not queued, because two other items came first. [test: tools/src/__tests__/catalog-data.test.ts]
- repeats: "The test suite was run in a Linux container on a copy of the code without a git repository, and two tests failed although the code was right." — from 20261229-stray-files-in-tests, 2027-01-01

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 18s |
| Design | 7m 53s |
| Implementation | 9m 0s |
| Testing | 5m 2s |
| Review | 22m 13s |
| Deployment, with the wait for a person | 1h 49m 6s |
| Total | 2h 35m 32s |

## Cost

From `aidlc cost`: $18.26 at API prices, 14.5M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.9M | $1.19 |
| Design | 2.7M | $2.90 |
| Implementation | 3.6M | $3.36 |
| Testing | 1.5M | $0.54 |
| Review | 5.7M | $10.26 |
| Deployment | no data | no data |

**Autopilot's record gives more:** $20.41 and 16.8M tokens for five sessions, of which $10.77 is the review. The record does not explain the difference.

## Queued

- `20270101-gap-words-in-older-keys`: the same weakness in the three AWS keys. It should come before `20261227-published-evaluation-runs`.
- `20270101-okta-in-the-manual`: the manual says that only AWS logs work.

## Observed, not queued

- **The text for a pull request was not used, for the second time** (the first was `20261227-remove-live-aws`). Autopilot writes the description from the commits. It does post `code-review.md` as a comment, so a text that must be on the pull request could go there. `20261227-cross-source-incident` also needs its key committed before its evidence.
- **Rodrigo judged the answers from a summary that Claude wrote,** not from the key itself, as entry 4 had asked. Claude compared the key with the log and found no difference. Anyone who describes the published results should say it this way.
- The last change to the key and its test (`1676499`, `24327e1`) came after the three review passes. CI passed on it, and no reviewer read it.
- The text for the pull request in `code-complete.md` still says that the key did not change. Another section of the same file, and the release plan, name the one change.
- Three loose phrases stay in the Larkfield key. Alone they give 50, which fails.
- Two facts given for the innocent user are also true of the attack (F4), and five people forget a password that they had used the same day (F17). Both were accepted.
- No agent has investigated the incident yet, and no real Okta export was compared with it. Whether it is too easy is not known.
- The autopilot watcher, not a person, kept three interpretations: entries 2, 3 and 11 in `unattended-stops.md`.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 65 KB and has more than 25 sections, so consolidation is due. That needs a person.
