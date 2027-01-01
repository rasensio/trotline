# Retrospective: keep three tests from failing on a stray .DS_Store

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #45 on 2027-01-01. Three tests that list a folder now skip a file named exactly `.DS_Store`, and still fail for any other unexpected file. Only test code changed.
- **Checked after the merge:** "Build and test" passed on the pull request, and the CI run on the merge commit passed.

## What surprised us?

- **One of the three tests could check its own filter after all.** The design said that an automatic check would have to copy the project and start the tests again, so all three rested on a manual trial. The test of the reference results already worked in a temporary folder, and two empty files there were enough (`code-review.md.review.md` F2).
- **Two tests need a git repository around them.** In review, a first Linux run failed in `catalog-data.test.ts` and `catalog-update.test.ts`, because the copy had none. With one, all tests passed (`code-review.md`, "Checks on the final code").
- **The pull request waited two hours for a person, although no question was open.** Autopilot had queued it for merge and brought it up to date with `main`. Files from other items then counted as changes after the review record, so it asked for a merge by hand (autopilot's run log, 19:50 to 21:49 UTC).

## What would we do differently?

- Give a reason for a missing automatic check for each test, not one reason for all three (F2).
- After a fix in review, run the suite on Linux again before the next review pass, so that the pass does not have to ask for it (F8).

## What took longer than expected?

- **Review was the longest working phase,** with 10m 20s of the 24m 45s before the pull request, and $3.78 of $5.14. It had two passes and found two minor points, on a change of one short function and three uses.
- **Deployment lasted 2h 4m 36s,** nearly all of it the wait for the merge.
- The record gives no expected times to compare with. The roadmap item said "under an hour", which the work kept to.

## Review findings

- **By lens:** security none; adversarial 2 minor, both resolved; project rules none; compliance none, because no pack is installed. None was rejected. The other 8 entries only record what was checked.
- **By phase that could have caught it:** design 1 (F2). The other, F8, came from the review's own fix. This is the judgement of this retrospective.

There are no critical or major findings, and the search of `lessons.md` found no earlier lesson with the same mechanism as F2 or F8.

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 11s |
| Design | 3m 36s |
| Implementation | 2m 38s |
| Testing | 6m 0s |
| Review | 10m 20s |
| Deployment | 2h 4m 36s |
| Total | 2h 29m 21s |

## Cost

From `aidlc cost`: $5.14 at API prices, 3.7M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 318k | $0.26 |
| Design | 460k | $0.48 |
| Implementation | 305k | $0.36 |
| Testing | 447k | $0.20 |
| Review | 2.1M | $3.78 |
| Deployment | 123k | $0.05 |

**Autopilot's log gives more:** $7.24 for the five sessions, of which $4.24 is the review. The record does not explain the difference.

## Queued

Nothing.

## Observed, not queued

- **Two tests still have no automatic check that they use the filter** (F2, accepted): `workflow-safeguards.test.ts` and `generated-prompts.test.ts`. A lost filter makes them fail again on a Mac and hides nothing.
- **No guide was found to say that the tests need a git repository.** `AGENTS.md` and `CONTRIBUTING.md` were searched for the words "clone" and "copy" only.
- **A merge of `main` into a reviewed branch makes autopilot wait for a person,** also when the new files come only from items that were already merged. This may be intended.
- `Thumbs.db` still makes these tests fail. The item left it out.
- The trials with other unexpected files were not repeated after the review's change to one test.
- The autopilot watcher, not a person, kept the one interpretation, entry 2 in `unattended-stops.md`, which added the folders inside the reference results.
- Four of the 12 entries in `unattended-stops.md` say only that the primary checkout was not updated, because it had uncommitted changes.
- The description of pull request #45 is a list of commit titles.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- Seven lines in `lessons.md` name `.aidlc/guidance/removing-a-feature.md`, which is now `changing-or-removing-a-feature.md`.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
