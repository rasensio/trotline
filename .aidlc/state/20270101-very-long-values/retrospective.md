# Retrospective: shorten very long values in search results

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #60 on 2027-01-02, with a merge commit. One very long value no longer makes an answer of the five search tools too long, and the event names the field and the full length.
- **Checked for this retrospective:** "Build and test" passed on the pull request, the first run on Linux. On `main` it was still running for the merge commit. In a clone of `main` at `e4adfed1`, the build passes, and so do seven test files for this change and for answer sizes, 741 tests. The spec on `main` has the new text.

## What surprised us?

The first two points were measured in that clone, with made-up records.

- **Two other tools have the same fault, and one of them needs no long value.** The requirements had noted one long actor in `evidence_aggregate` (200,964 characters). With 1,000 users who have short names, its answer has 86,813 characters, and `limit` has no effect there. One long user ID makes an `inventory_search` answer of 401,649 characters. The prompt for Claude Code tells the agent to narrow the filters of `evidence_aggregate`, which does not help in every case. Queued.
- **Forty events with a user agent of 1,000 characters still make a default answer too long:** 62,392 characters. With 5,000 characters each, it is 65,352. A `limit` of 20 brings both below 34,000. The roadmap item left this case out. The prompt for Claude Code tells the agent to ask again with a lower `limit`.
- **Hiding a secret can make a text longer.** The design took 170 characters as always short enough, because one character can take six in the answer. A secret of one character becomes a marker of 28. The review found this by reading, and two new tests confirmed it (`code-review.md.review.md` F2).
- **Genuine CloudTrail user agents are mostly cut at 1 KB by AWS.** The requirements looked this up, which answered the item's challenge for that field. Other fields and sources have no known limit.

## What would we do differently?

- **Queue a fault when it is put out of scope.** The requirements recorded the two other tools "so that it can become an item of its own", and no item existed until this retrospective.
- **Try many ordinary values, not only one extreme value.** The trials of the requirements and the design put 200,000 characters into one record, and none had many records with names of their own.
- **List every document that makes the corrected statement in the requirements.** They named two documents. The design added `README.md`, and the review found the adapter's README (F6).

## What took longer than expected?

- **The review:** 20 of 62 minutes and $8.02 of $14.13, in two passes. It found nothing critical or major.
- **Nothing else stands out.** The design was tried in a copy before it was written down, and the implementation then had no differences from it (`code-complete.md`).

## Review findings

- **By lens:** adversarial 5 minor, of which 3 are resolved and 2 are accepted risks (F11, F12). Project rules 2 minor, 1 resolved (F6) and 1 accepted risk (F7). Security found nothing, and no compliance pack is installed. None was rejected. The other 7 entries only record what was checked.
- **By phase that could have caught it:** requirements 3 (F3, F6, F7), design 2 (F2, F4), implementation 1 (F12). F11 is about corrections made during the review. This is the judgement of this retrospective.

No finding is critical or major. Three minor ones repeat an earlier lesson.

**F6, minor: the adapter's README still made the statement that `docs/ARCHITECTURE.md` corrected**

- **Could have been caught in:** requirements. The guidance asks for a list of every file that repeats a corrected statement.
- **What stops it next time:** the guidance, which the reviewer applied. A word check now covers this one statement. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "After it was corrected there, a document and the spec still made the same claim, one of them in other words, so a search for the sentence did not find it." — from 20261227-neutral-tools, 2026-12-29

**F7, minor, accepted risk: the agent's prompt describes `secretsNotShown` only for fields that are not shown**

- **Could have been caught in:** requirements. They left the prompt out of scope, because the tool descriptions say the rest.
- **What stops it next time:** nothing for this sentence. AC-7 of the queued item includes the prompt, but for other tools. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "The documents were corrected, and the prompt still makes the claim." — from 20261227-cross-source-incident, 2027-01-02

**F11, minor, accepted risk: new timing tests cannot notice a value that takes ten times longer**

- **Could have been caught in:** the correction of F4, by making the code slow in a copy.
- **What stops it next time:** nothing yet. A count of the rounds for each hostile value would. It is not queued, because the slowest of 148,000 values took 0.3 ms. [test: tools/src/__tests__/shorten.test.ts]
- repeats: "Making the new code slow in a copy shows which tests reach it." — from 20270101-secrets-after-markdown-names, 2027-01-01

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 53s |
| Design | 8m 58s |
| Implementation | 11m 47s |
| Testing | 4m 4s |
| Review | 20m 16s |
| Deployment, with the pull request and the merge | 13m 52s |
| Total | 1h 1m 50s |

## Cost

From `aidlc cost`: $14.13 at API prices, 10.7M tokens, most of them cache reads. There is no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 1.0M | $1.22 |
| Design | 1.3M | $1.51 |
| Implementation | 3.9M | $3.08 |
| Testing | 0.8M | $0.32 |
| Review | 3.7M | $8.02 |

## Queued

- `20270102-long-group-and-inventory-answers`: limits for `evidence_aggregate` and `inventory_search`.

## Observed, not queued

- `get_original` has no limit: 201,110 characters for a record with one actor of 200,000. This was left out on purpose, and the deployment record says so.
- `recipientAccountId` can show the beginning of an ID that `scope.id` leaves out (F3). `docs/ocsf-aws-mapping.md` says that this part is not an account ID.
- A comment in `long-values.test.ts` is wrong: names in `notShown` do come from the log (F12).
- Shortening 1,000 ordinary events takes 15 ms, and took 0.3 ms before the correction of F2 (`test-results.md`).
- The cases that testing tried by hand, such as long lists inside a field, are not permanent tests (`test-results.md`).
- The autopilot watcher, not a person, kept the six interpretations in `unattended-stops.md`: entries 1, 2, 3, 5, 11 and 12.
- The rollback has not been rehearsed.
- `.aidlc/knowledge/modules/source-guide.yaml` is not valid YAML, so `aidlc knowledge` skips it (`code-complete.md`). The retrospective before this one noted it too.
- `lessons.md` is over 80 KB and has more than 25 sections, so consolidation is due. That needs a person.
