# Retrospective: correct three spec sentences about list_sources

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #27. The close-out wrote the new text into `.aidlc/specs/`. Two requirements now say ten tools, and "Count records that could not be read" names the four tools without `coverage`. "Build and test" passed on the pull request, the merge commit and the close-out commit.

## What surprised us?

- **The roadmap item was itself incomplete.** It named `list_sources` as the only tool without `coverage`. Three older tools never have it either (`unattended-stops.md` entry 2). With the item's wording alone, the corrected sentence would still have been false. Requirements found this by checking every tool.
- **The tools changed while they were being checked.** `20261227-compact-results` was merged about a minute before testing ended, and it changes five of the six tools that give `coverage`. The new text was still true, but the recorded checks were of older code (`code-review.md.review.md` F3).

## What would we do differently?

- Check statements about the code on a trial merge with the current `main`, and record both commits. The design planned to count the tools on the branch alone, which cannot show a tool that another item adds.
- After correcting a record, read the other sentences that the correction affects. Adding a second decision entry made the release plan's "one entry" wrong (F10).

## What took longer than expected?

- **Review:** 13m 36s, and $1.24 of the $2.90 total, for three sentences. It took two passes. All five minor findings were about the records, and the new spec text did not change.
- **Deployment:** 19m 54s. The last check on the pull request passed at 10:34 and the merge came at 10:50. The files read here do not say why.

## Review findings

- **By lens:** adversarial 4 minor, project rules 1 minor; security and compliance none. Four are resolved and one is an accepted risk (F5). The other seven entries only record what was checked. None was rejected.
- **By phase that could have caught it:** requirements 1 (F5), design 2 (F3, F6), implementation 0. The other two (F4, F10) began in the review phase itself.

There was no critical or major finding. One minor finding repeats an earlier lesson:

**F10, minor: the release plan gave the old number of decision entries** (`code-review.md.review.md` F10)

- **Could have been caught in:** none of the three earlier phases. The fix for F6 caused it.
- **What stops it next time:** the review skill already asks a fix to correct every copy of a claim. The fix did not follow it here, and the second review pass found the gap. [guidance: .aidlc/skills/aidlc-code-review.md]
- repeats: "After a tool was added, a diagram, its text alternative and a knowledge entry still gave the old number of tools." — from 20261227-evidence-honesty, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 53s |
| Design | 1m 46s |
| Implementation | 2m 06s |
| Testing | 1m 40s |
| Review | 13m 36s |
| Deployment | 19m 54s |
| Total | 40m 55s |

## Cost

From `aidlc cost`: $2.90 at API prices, 4.2M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 445k | $0.45 |
| Design | 564k | $0.52 |
| Implementation | 313k | $0.40 |
| Testing | 729k | $0.29 |
| Review | 2.2M | $1.24 |

## Queued

Nothing.

## Observed, not queued

- **The number of tools in the spec can go stale again.** No test compares the spec with the server, by decision. The decision entry `spec-keeps-number-of-tools` tells the next item that adds or removes a tool to change both requirements.
- `aidlc spec fold` refuses a requirement whose text has changed, but it does not notice that the tools have changed.
- Testing repeated the checks that implementation had made minutes earlier, on the same tools. For a change to the spec only, one of the two would have been enough.
- The roadmap item said that this is a lot of process for three sentences. The time and cost above are the measure of that.
- The autopilot watcher, not a person, kept the interpretation in `unattended-stops.md` entry 2.
- The description of pull request #27 is a list of commit titles. This change has no steps for users, so nothing was lost.
- No real Claude Code session was started. That the adapter offers all ten tools was read in its start script.
- The rollback has not been rehearsed.
- `lessons.md` is over 20 KB, the size at which consolidation is offered. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
