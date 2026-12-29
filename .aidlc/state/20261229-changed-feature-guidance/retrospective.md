# Retrospective: extend the removal guidance to features that change

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #26. `.aidlc/guidance/removing-a-feature.md` now also applies when a feature is replaced or changes what it covers. "Build and test" passed on the pull request, after the branch was updated with `main`, and on the merge commit.

## What surprised us?

- **One new test checked less than its criterion.** AC-4 is about step 2 of the page, but the test accepted the sentence anywhere on it (`code-review.md.review.md` F2). The ten deliberate breakages in `code-complete.md` removed or changed text, or made the page longer. None moved text, so none showed this.

## What would we do differently?

- When a criterion names a place in a document, check that place only, and try moving the text as one of the breakages.

## What took longer than expected?

- **Review:** 10m 22s of the 29m 49s total, for one page and one test file. It took two passes. Between them the test was fixed, and the builds, tests and trial merge were run again (`test-results.md`, "Repeated in review").
- **Deployment:** 11m 18s. The check on the updated branch passed at 10:28 and the merge came at 10:34. The files read here do not say why.

## Review findings

- **By lens:** adversarial 1 minor; security, project rules and compliance none. It is resolved. The other five entries only record what was checked. None was rejected.
- **By phase that could have caught it:** design 1 (F2).

There was no critical or major finding. The minor one repeats an earlier lesson:

**F2, minor: the check for AC-4 did not look at step 2** (`code-review.md.review.md` F2)

- **Could have been caught in:** design, whose test table asked only that the page contain the sentence.
- **What stops it next time:** the test now reads step 2 only. It protects this page, not other documents. [test: tools/src/__tests__/guidance.test.ts]
- repeats: "A test that the manual lists a new tool looked only for the tool's name. The manual already had the name, as a planned tool marked "Not available", so the test passed without the change." — from 20261227-list-sources, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 33s |
| Design | 2m 35s |
| Implementation | 2m 19s |
| Testing | 1m 42s |
| Review | 10m 22s |
| Deployment | 11m 18s |
| Total | 29m 49s |

## Cost

From `aidlc cost`: $2.31 at API prices, 3.4M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 481k | $0.38 |
| Design | 617k | $0.53 |
| Implementation | 466k | $0.36 |
| Testing | 263k | $0.16 |
| Review | 1.6M | $0.89 |

## Queued

Nothing.

## Observed, not queued

- **The next change to the workflow started without the new text.** `20261227-neutral-workflow` had finished its design when this was written. Its branch still has the old page, and its records do not mention the page. Its review is the first chance to use the new text, once the branch is updated with `main`.
- **Nothing shows yet that the wider page prevents outdated text.** The roadmap item accepted this risk. The first item whose requirements are written after this merge will be a fairer trial.
- **The page is nearly full:** 49 of 50 lines and 403 of 450 words. Another case would need shorter text or a higher limit.
- **The tests compare exact phrases.** They show that the wording is there, not that readers follow it.
- `CLAUDE.md` still does not list this page, although it lists the on-demand page `mermaid-diagrams` (F4).
- The knowledge entry for the page is still named "Feature-removal guidance", which is narrower than the page now (F6).
- The autopilot watcher, not a person, kept two interpretations: entries 2 and 8 in `unattended-stops.md`.
- The description of pull request #26 is a list of commit titles. This change has no steps for users, so nothing was lost.
- The rollback has not been rehearsed.
- `lessons.md` is over 20 KB, the size at which consolidation is offered. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
