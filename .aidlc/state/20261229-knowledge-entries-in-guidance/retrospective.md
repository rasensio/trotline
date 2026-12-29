# Retrospective: name the knowledge entries in the guidance on changing a feature

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #34. The page on changing a feature now names the knowledge entries, and says to look for other copies of a statement when it is corrected. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **The change ran into the fault it describes.** The page now says to look for every other file that repeats a corrected statement. In the review of this same change, a wrong count of the changed files was corrected in three records, and a fourth kept it (`code-review.md.review.md` F2, F7).
- **The new knowledge entry was missing from the records.** The design phase added one, and `design.md`, `code-complete.md` and `test-results.md` counted the change without it (F2).
- The page, its test and the knowledge entry did not change in review. All three findings were about records.

## What would we do differently?

- When the design adds a knowledge entry, count it in the design's summary and name it in `tasks.md`.
- When a finding names the files that hold a wrong claim, read the instance's other records for the same claim before committing the correction. Include files that are correct in another place.

## What took longer than expected?

- **Review:** 11m 40s of 27m 22s, and $0.98 of $2.22, for three minor points in records. It had three passes. The second found a copy that the first correction had missed, and the third found an unclear plural that the second correction had added (F12).
- The record gives no expected times to compare with.

## Review findings

- **By lens:** security none; adversarial 3 minor (all resolved); project rules none; compliance none, because no pack is installed. None was rejected. The other 12 entries only record what was checked.
- **By phase that could have caught it:** design 1 (F2). The other two (F7, F12) came from the review's own corrections.

**F7, minor: a corrected claim stayed wrong in a fourth record** (`code-review.md.review.md` F7)

- **Could have been caught in:** the review itself, when F2 was corrected. F2 named three files, and said of the fourth only that it names the entry. That was true of one line, while two others repeated the wrong claim.
- **What stops it next time:** the page says to look for other copies, also after a review finding, and step 4 of the review skill asks the same for records. Both were in place here and did not prevent it; the next review pass found it. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected." — from 20261229-no-short-test-limits, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 21s |
| Design | 3m 3s |
| Implementation | 2m 47s |
| Testing | 1m 29s |
| Review | 11m 40s |
| Deployment | 7m 2s |
| Total | 27m 22s |

## Cost

From `aidlc cost`: $2.22 at API prices, 2.5M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 199k | $0.19 |
| Design | 491k | $0.58 |
| Implementation | 282k | $0.29 |
| Testing | 347k | $0.17 |
| Review | 1.2M | $0.98 |
| Deployment | no data | no data |

## Queued

Nothing.

## Observed, not queued

- **The page is full.** It has 50 of 50 lines and 448 of 450 words, so the next addition has to shorten something first.
- **Nothing makes an agent open the page.** It is on-demand, and its description and opening are the only prompts to read it.
- **The page speaks of statements about a feature.** The wrong claim in F7 was about the change itself, so a reader may not think the page applies. The review skill covers that case.
- No test checks whether a knowledge entry is true. The roadmap item left this out of scope.
- The new knowledge entry's `lastVerified` is from the design phase, before the page changed. The later reading is recorded only in `code-complete.md` (F8).
- The autopilot watcher, not a person, kept the one interpretation, entry 2 in `unattended-stops.md`, which added AC-4.
- The description of pull request #34 is a list of commit titles.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
