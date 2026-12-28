# Retrospective: guidance for removing a feature

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #11. `.aidlc/guidance/removing-a-feature.md` says how to remove or rename a feature without leaving instructions for it behind, and the guidance index lists it. "Build and test" passed on the pull request, after the branch was updated with `main`, and on the merge commit.

## What surprised us?

- **The test for the guidance had the weakness the guidance warns about.** The guidance says to compare with an expected list where one is possible. Its own test searched for file paths by pattern instead. The pattern missed `prompt.md`, which was named without its folder, and the test needed only one path to pass (`code-review.md.review.md` F3).
- **The example understated the case it came from.** The first text said that one source had been left off the list of files. Six of the seven had been (F2). `requirements.md` had already recorded that the list named only one source.

## What would we do differently?

- When a test collects items from a text, compare what it collected with the expected list before checking each item.
- When guidance cites a past case, check the example against that case's records and the script it names, and give full file paths.

## What took longer than expected?

Review took 10m 58s of the 24m 10s total, for one page of guidance, three index lines and one test file. It needed two passes. Part of the time went on repeating the builds, tests and trial merge: the first runs had left no log (F4), and `main` moved during the review (F9).

## Review findings

- **By lens:** adversarial 5 minor; project rules 1 minor; security and compliance none. Five were resolved and one was accepted as a risk (F5). Three other entries only record what was checked. None was rejected.
- **By phase that could have caught it:** requirements 1 (F5), design 3 (F2, F3, F7). F4 and F9 concern the evidence recorded in testing and review, so no earlier phase could have caught them.

There was no critical or major finding. One minor finding repeats an earlier lesson:

**F3, minor: the path test did not check `prompt.md`, and passed with one path left** (`code-review.md.review.md` F3)

- **Could have been caught in:** design, which described the test as checking every path named in the text.
- **What stops it next time:** the test now compares the paths it finds with the expected five. [test: tools/src/__tests__/guidance.test.ts] It protects this file only, and a sixth file added without its folder would still be missed.
- repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 18s |
| Design | 2m 14s |
| Implementation | 1m 48s |
| Testing | 2m 03s |
| Review | 10m 58s |
| Deployment | 5m 49s |
| Total | 24m 10s |

## Cost

From `aidlc cost`: $2.47 at API prices, 3.4M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 513k | $0.46 |
| Design | 390k | $0.41 |
| Implementation | 412k | $0.36 |
| Testing | 455k | $0.15 |
| Review | 1.6M | $1.09 |

## Queued

Nothing. No problem found here needs a roadmap item of its own.

## Observed, not queued

- Nothing shows yet that the guidance gets used. No backlog item names it, and the first removal or rename will be its first real trial.
- `CLAUDE.md` does not list the new guidance (F5). `aidlc update` would add more than that line, so a person should decide when to run it.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`. A person needs to add it, because an unattended retrospective may not edit the index.
- The guidance test checks exact phrases. It shows that the wording is there, not that it is clear.
- The reviewer has not read `961bfb0`, the fix for F9. It changes only this instance's records.
- The description of pull request #11 is only a list of commit titles, as in earlier ones. This change has no steps for users, so nothing was lost.
- The rollback has not been rehearsed.
- `transitions.log` again holds only the last transition.
