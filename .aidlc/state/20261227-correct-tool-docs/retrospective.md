# Retrospective: correct the flow-log statement in the workflow guide

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #8. `workflow/README.md` now says that `network_search` reads flow logs when the bundle includes them. "Build and test" passed on the pull request, which was the first x64 Linux run of this change, and on the merge commit on `main`.

## What surprised us?

- **The one-sentence correction was right the first time; the test that guards it was not.** All five minor review findings were in the new test or in this instance's records (`code-review.md`).
- **Fixing the test made it weaker.** It wrongly matched "not ready", so the review fix required the word to end after "read" or "search". The test then missed "never reads" and "never searches", which it had caught before. The second review pass found this by reading the pattern (`code-review.md.review.md` F8).

## What would we do differently?

- When making a text check less strict, also test phrases it must still catch. The fix for F4 came with a test for the harmless phrase only.
- Try a new check on the kinds of file it reads. The HTML breakage tried in implementation had no tag inside the sentence, although the HTML pages put tool and file names in `<code>` (F3).

## What took longer than expected?

Review took 10m 18s, half of the 20m 44s total, for a change of one list item. It needed three passes: one to find the problems, one that found F8 in the fixes, and one to confirm. The build and tests were repeated on macOS and Linux after the fixes.

## Review findings

- **By lens:** adversarial 4 minor; project rules 1 minor; security and compliance none. All five were resolved. Three more entries only record what was checked. None was rejected.
- **By phase that could have caught it:** design 1 (F6), implementation 2 (F3, F4). F5 was in the design and release records, and F8 came from a review fix.

There was no critical or major finding. One minor finding repeats an earlier lesson:

**F3, minor: the test missed the error when an HTML tag sat inside the sentence** (`code-review.md.review.md` F3)

- **Could have been caught in:** implementation, by trying a sentence with a tag in it.
- **What stops it next time:** two test cases with tags inside the sentence. [test: tools/src/__tests__/guides.test.ts] The test still knows only some wordings, so "flow logs are ignored" would pass. `design.md` accepts that risk.
- repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 07s |
| Design | 2m 24s |
| Implementation | 1m 48s |
| Testing | 1m 56s |
| Review | 10m 18s |
| Deployment | 3m 11s |
| Total | 20m 44s |

## Cost

From `aidlc cost`: $2.51 at API prices, 3.2M tokens, most of them cache reads. There is no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 384k | $0.26 |
| Design | 384k | $0.43 |
| Implementation | 506k | $0.43 |
| Testing | 543k | $0.21 |
| Review | 1.4M | $1.18 |

## Queued

Nothing. No problem found here needs a roadmap item of its own.

## Observed, not queued

- `network_search` reports `available: true` with `count: 0` when the bundle has no flow-log file, the same as when nothing matches (`test-results.md`, "Finding, not fixed"). The guides call both a visibility gap, so they are still right. AC-2 of the backlog item `20261227-list-sources` asks for that new tool to tell the two apart; it does not change `network_search`.
- The flow-log test also reports true sentences with a condition, such as "Without the file, flow logs cannot be searched". A comment on the check says to reword them (F4).
- The description of pull request #8 is only a list of commit titles, as in #7. Nothing was lost this time, because users have no steps to take.
- The rollback has not been rehearsed.
- `transitions.log` has kept only the last transition in all six finished instances.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`. A person needs to add it, because an unattended run may not edit the index.
