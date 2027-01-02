# Retrospective: a synthetic incident that crosses Okta and AWS

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #55 on 2027-01-02, with a merge commit. There is now a practice incident in which one person has two names, and a report fails unless it says so.
- **Checked:** "Build and test" passed on the pull request. On the merge commit and the close-out commit it was still running. For this retrospective, `links.test.ts` and `wexcombe-incident.test.ts` were run on the branch at `af48d56`: 268 of 268 tests pass. The good sample report passes with 100, and the one without the link fails with 100. In the history of `main`, the key (`9089bdc`) comes before the evidence (`3fe7e6c`).

## What surprised us?

- **Many fair ways to state the link fail.** Twelve were tried for this retrospective, and nine count as missing, such as "`imogen.tarrant` appears in AWS as `wx20417`". Testing and review had corrected mostly the opposite fault, reports that pass wrongly. Queued.
- **The words that deny or doubt a link needed four corrections,** one in testing and three in review (`test-results.md`; F2, F10, F15). Some are still read wrongly, which was accepted (F20).
- **The new key has a weakness that was already known.** Two sentences that name no gap get 86 for gaps, where 75 is enough. They claim, for example, that "data was read from the database". The lesson about this reached `main` 14 minutes before the key was committed, and this branch took it in later. `20270101-gap-words-in-older-keys` has a test for every key.

## What would we do differently?

- Write the fair sentences and the wrong ones together, before the scorer is changed, and try both after each correction.
- Score a text that names no gap while the key is written. The retrospective of `20261227-non-aws-incident` says the same.
- Queue an untrue sentence in the agent's prompt when it is found. The requirements found it, and it was only recorded until now.

## What took longer than expected?

- **The wait for a person took 10.5 of the 11.8 hours,** from 02:45 to 13:14 UTC. This was planned: the merge had to wait until a person had judged the answers (`unattended-stops.md`, entry 5).
- **Review took 37 minutes** and 62 % of the cost, for four passes. Three of them led to another correction of the scorer.
- The record gives no expected times to compare with. The roadmap item said "days".

## Review findings

- **By lens:** security none; adversarial 3 major and 4 minor; project rules 2 minor; compliance none, because no pack is installed. Seven are resolved and two are accepted risks. None was rejected. The other 14 entries only record what was checked.
- **By phase that could have caught it:** requirements 2 (F7, F12), design 2 (F3, F4), implementation 5 (F2, F5, F10, F15, F20). This is the judgement of this retrospective.

Listed are the major ones, and the minor ones that repeat an earlier lesson or led to a follow-up.

**F2 and F10, major: a report that denies or only guesses the link can pass**

- **Could have been caught in:** implementation. The first correction of F2 covered three words, and F10 is the rest of the same fault.
- **What stops it next time:** the sentences are now tests. A new wording can still pass. [test: evaluation/__tests__/links.test.ts]
- repeats: "Testing had just corrected two other forms, and only those." — from 20261227-read-only-and-injection-tests, 2026-12-29

**F3, major: words such as "same user" are also found in "same user agent"**

- **Could have been caught in:** design, which chose the words.
- **What stops it next time:** tests with such phrases, in the scorer and for this key. [test: evaluation/__tests__/links.test.ts]
- repeats: "The review found that a few common phrases were enough to pass one score." — from 20261227-non-aws-incident, 2027-01-01

**F4, minor: the key misses plain statements of the link**

- **Could have been caught in:** design.
- **What stops it next time:** two forms were added before the merge. The others are queued as `20270102-more-ways-to-state-a-link`. [test: evaluation/__tests__/links.test.ts]

**F7 and F12, minor: two documents still said that one search finds a person in every log**

- **Could have been caught in:** requirements, which found the same claim in the prompt and in `docs/ocsf-okta-mapping.md`.
- **What stops it next time:** the guidance already asks for every copy. The copy in the prompt is queued as `20270102-two-names-in-the-prompt`. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "After it was corrected there, a document and the spec still made the same claim, one of them in other words, so a search for the sentence did not find it." — from 20261227-neutral-tools, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 21s |
| Design | 7m 55s |
| Implementation | 20m 54s |
| Testing | 7m 11s |
| Review | 36m 48s |
| Deployment, with the wait for a person | 10h 35m 25s |
| Total | 11h 50m 34s |

## Cost

From `aidlc cost`: $25.58 at API prices, 18.9M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.8M | $1.23 |
| Design | 2.4M | $2.96 |
| Implementation | 5.9M | $5.02 |
| Testing | 1.7M | $0.58 |
| Review | 8.0M | $15.77 |
| Deployment | no data | no data |

**Autopilot's record gives more:** $27.78 and 21.2M tokens for five sessions, of which $16.40 is the review. The record does not explain the difference.

## Queued

- `20270102-more-ways-to-state-a-link`: should come before an agent is first run on this incident.
- `20270102-two-names-in-the-prompt`: the agent is told that one search by name covers everything.

## Observed, not queued

- **The branch of `20270101-gap-words-in-older-keys` fails two tests once it has the new `main`,** because the Wexcombe key has no report without gaps there. This was tried in a copy. Step 2 of its release plan expects it. The key probably needs stricter words too, not only the report.
- **The text for the pull request was not used, for the third time,** after `20261227-remove-live-aws` and `20261227-non-aws-incident`. The description is a list of commits. No harm was done, because it was merged with a merge commit. Autopilot writes the description, and its code is not in this repository.
- **Three records are out of date since the last change to the key (`8416970`).** `code-review.md`, also posted on the pull request, says that the key did not change. F4 says that the two added forms stay out. `deployment-record.md` says under "Known after the release" that one of them is missing.
- That change and its test (`372b751`) came after the four review passes. CI passed on them, and no reviewer read them.
- **Rodrigo judged the answers from a summary that Claude wrote,** not from the key itself. Claude compared the attacker's records with the key and found no difference.
- The attacker's browser is the same in both logs, and nobody else uses it. This may make the link too easy to find (F4).
- No agent has investigated this incident, and no run is planned. `20270102-second-evaluation-runs` leaves it out, and says that a pass on such an unseen incident would be stronger proof.
- No real connection of Okta to AWS was compared with the evidence.
- `.aidlc/knowledge/modules/source-guide.yaml` is not valid YAML, so `aidlc knowledge` skips it with a warning. It came from `20261227-add-a-source-guide`.
- The autopilot watcher, not a person, kept ten interpretations in `unattended-stops.md`: entries 2, 3, 4, 7, 8, 9, 13, 15, 16 and 17.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 70 KB and has more than 25 sections, so consolidation is due. That needs a person.
