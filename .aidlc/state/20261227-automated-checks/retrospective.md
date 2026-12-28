# Retrospective: run build and tests on every pull request

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #2. The check passed there and on the merge commit on `main`.

## What surprised us?

The test that guards the workflow needed three repairs, although 19 deliberate breakages had each failed it during implementation (`code-complete.md`). Each repair followed an edit that weakened the check while every guard test still passed:

1. A `shell:` setting that skips the tests, found in testing (`test-results.md`, "Change made in this phase").
2. Other code checked out, or an unpinned action written on one line, found in the first review pass (`code-review.md.review.md` F2).
3. Settings placed after an unindented comment, found in the second review pass (F7).

The breakages tried first were the ones the test had been written to catch, so they could not show what it missed. The workflow itself never needed a change after it was written.

## What would we do differently?

- Compare the whole job with the expected text from the start, and let only named values vary. The design listed settings to look for instead (`design.md`, component 2), which left every unlisted setting unchecked.
- Name the target repository in every `gh` command when the steps are first written (F3).

## What took longer than expected?

Review took 8m 24s, 37% of the time from start to finish and the largest share of the cost. It made three passes: F2 and F3 were fixed after the first, F7 after the second.

The proof that a failing test turns the check red (AC-9) could not be produced by the unattended run, because it needs a push. Claude did it at Rodrigo's request during the deployment phase (`unattended-stops.md`, entry 3).

## Review findings

- **By lens:** adversarial 3 minor, all resolved. Security, project rules and compliance: none. F4 is a note, not a defect. None rejected.
- **By phase that could have caught it:** requirements 1, design 1, implementation 1.

No finding was critical or major, and there were no earlier lessons to repeat, so no finding needs an entry of its own.

## Time per phase

From the phase files. `transitions.log` cannot be used for this: it holds only the last transition, out of deployment. The record does not show why the earlier ones are missing.

| Phase | Time |
|---|---|
| Requirements | 1m 45s |
| Design | 2m 51s |
| Implementation | 2m 24s |
| Testing | 2m 24s |
| Review | 8m 24s |
| Deployment | 4m 43s |
| Total | 22m 31s |

## Cost

From `aidlc cost`: $2.32 at API prices, 3.5M tokens, most of them cache reads. Deployment has no cost data, so the total leaves it out.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 197k | $0.23 |
| Design | 612k | $0.51 |
| Implementation | 504k | $0.41 |
| Testing | 695k | $0.25 |
| Review | 1.5M | $0.91 |

## Queued

- `.aidlc/roadmap/inbox/20261227-dependency-advisories.md`: update the two packages that `npm audit` reports.

## Observed, not queued

- `.aidlc/guidance/index.yaml` has no entry for `lessons.md`, which this retrospective created. An unattended run may not edit the index, so a person needs to add the entry.
- `test-results.md` and `code-review.md` still say AC-9 is not verified. The later result is only in `unattended-stops.md`, entry 3.
- A failed check does not stop a merge, because branch protection is off. That setting is the owner's choice and was out of scope.
- The check covers Node 22 only, while the demo image uses Node 24.
- Nothing reports when the pinned actions or the pinned Ubuntu version get old. The design accepted this.
