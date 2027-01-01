# Retrospective: name the specs in the guidance on changing a feature

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #47 on 2027-01-01. Step 1 of `.aidlc/guidance/removing-a-feature.md` ("the page") now names the specs, and says that each requirement the change makes untrue belongs in the spec delta.
- **Checked after the merge:** the line is on `main`, and "Build and test" passed on the pull request, and the CI run on the merge commit passed.

## What surprised us?

- **Most later items do read the page.** The accepted risk was one more line that nobody follows. For this retrospective, the transcripts of the requirements sessions were searched for a sentence of the page. They belong to the five items that started on 2027-01-01, after the page became always-read, and are not about the page:

  | Item | Page read in requirements |
  |---|---|
  | `20261229-correct-aws-event-names` | yes |
  | `20261229-presigned-urls-in-reports` | yes |
  | `20261229-network-block-for-checks` | yes |
  | `20261229-stray-files-in-tests` | yes |
  | `20261227-okta-source` | no; its implementation session did |

  This shows that the text was opened, not that it was followed. None of these sessions had the new line.
- **The page had no room for the line.** It had 50 of 50 lines and 448 of 450 words, so other text was shortened (`unattended-stops.md`, entry 3).
- Otherwise nothing. The page, its test and the knowledge entry did not change in review.

## What would we do differently?

- Before naming a test as the proof of a criterion, compare what it reads with every part of the criterion (`code-review.md.review.md` F3).
- Look into a folder before a guidance page names it. `.aidlc/specs/` also holds `archive/`, and no record mentioned that before the review (F2).

## What took longer than expected?

- **Review was the longest phase,** with 7m 28s of 20m 19s and $3.11 of $4.52. It had two passes and found three minor points, on a change of one list line and its test.
- The record gives no expected times to compare with.

## Review findings

- **By lens:** security none; adversarial 3 minor (2 resolved, 1 accepted risk); project rules none; compliance none, because no pack is installed. None was rejected. The other 5 entries only record what was checked.
- **By phase that could have caught it:** requirements 1 (F4), design 2 (F2, F3). This is the judgement of this retrospective.

There are no critical or major findings. Listed is the minor one that repeats an earlier lesson.

**F3, minor: the tests named for a criterion do not check all of it** (`code-review.md.review.md` F3)

- **Could have been caught in:** design, which listed the existing test as the check of the description. The test reads only its second sentence. Testing repeated the claim.
- **What stops it next time:** the review compares each criterion with its test, and found it here. The records were corrected and the test was not extended. [check: aidlc-code-review]
- repeats: "A design said that an existing test already covered one criterion, and the task that named the criterion was closed without a test for it." — from 20261227-read-only-and-injection-tests, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 15s |
| Design | 3m 3s |
| Implementation | 3m 12s |
| Testing | 2m 13s |
| Review | 7m 28s |
| Deployment | 3m 8s |
| Total | 20m 19s |

## Cost

From `aidlc cost`: $4.52 at API prices, 2.8M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 184k | $0.21 |
| Design | 519k | $0.63 |
| Implementation | 312k | $0.37 |
| Testing | 304k | $0.19 |
| Review | 1.5M | $3.11 |
| Deployment | no data | no data |

**Autopilot's log gives more:** $6.60 for the five sessions, of which $3.59 is the review. The record does not explain the difference.

## Queued

Nothing.

## Observed, not queued

- **The page is full again,** with 50 lines and 448 words. Every addition has to shorten something first.
- **The new line does not exclude `.aidlc/specs/archive/`** (F2, accepted). Adding "current" would fit in the word limit.
- No test notices a change to the first sentence of the page's description (F3).
- The table under "What surprised us?" bears on AC-1 of `20261229-name-for-change-guidance`, which is in progress and asks for such a check.
- `CLAUDE.md` still does not list the page under "Guidance Layers".
- Whether spec deltas now miss fewer requirements can only be seen in later reviews.
- The autopilot watcher, not a person, kept the one interpretation, entry 3 in `unattended-stops.md`, which kept the size limit.
- The description of pull request #47 is a list of commit titles.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
