# Retrospective: find failed sign-ins with the errors-only filter

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #17. `errorsOnly` in `evidence_search` and `evidence_aggregate` now finds every failed CloudTrail event. In `demo-incident` that is 21 events instead of 5. One stored reference result changed, as expected. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **The agent's instructions contradict the corrected tool.** They read failure from `errorCode`, which the 16 added sign-ins do not have (`unattended-stops.md` entry 2; `code-review.md.review.md` F3). Requirements found this, but the roadmap item did not cover those files.
- **"Every event returned before is still returned" was not fully true.** The added sign-ins count towards `limit`, so a long answer can lose events it held before (`code-review.md.review.md` F2). Neither sample is large enough to show it.
- **The item named one test that stated the old answer, and there were two** (`requirements.md`, "What happens today"). Requirements found the second.

## What would we do differently?

- When a filter gets more matches, check what happens at the limit while writing the criteria. Here the criterion was narrowed during review.
- When a decision says "to switch, add a roadmap item", make sure that someone is asked to add it. Entry 2 said so, and nothing tracked it until this retrospective.
- When a criterion is narrowed, record it in the same step. The first fix for F2 did not, which led to F10.

## What took longer than expected?

- **Review:** 10m 43s, nearly half of the total, for a change of one condition. It took two passes and changed no tool code, only docs, records and the name and comment of one test.
- Nothing else stands out. Each other phase took under four minutes.

## Review findings

- **By lens:** adversarial 5 minor (4 resolved, 1 accepted); security, project rules and compliance none. The other 7 entries only record what was checked. None was rejected.
- **By phase that could have caught it:** requirements 2 (F2, F3), design 1 (F5), implementation 2 (F4, F10).

There was no critical or major finding. One minor finding repeats an earlier lesson:

**F3, minor: the agent's instructions tell it to record these failures as successes** (`code-review.md.review.md` F3)

- **Could have been caught in:** requirements, which did catch it and left it out of scope.
- **What stops it next time:** a test that fails when the instructions name `errorCode` as the only sign of a failed call. It does not exist yet; the queued item builds it. [test: tools/src/__tests__/guides.test.ts]
- repeats: "After a feature was removed, a test that searched the guides for known wording passed while the agent's prompt still told people to use the feature in other words." — from 20261227-remove-live-aws, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 40s |
| Design | 2m 35s |
| Implementation | 3m 21s |
| Testing | 2m 07s |
| Review | 10m 43s |
| Deployment | 3m 16s |
| Total | 23m 42s |

## Cost

From `aidlc cost`: $3.51 at API prices, 4.8M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 575k | $0.64 |
| Design | 817k | $0.79 |
| Implementation | 1.3M | $0.91 |
| Testing | 941k | $0.32 |
| Review | 1.2M | $0.85 |

## Queued

- `.aidlc/roadmap/inbox/20261228-agent-reads-failed-sign-ins.md`: correct the agent's instructions, and add the test. No open item covers this.

## Observed, not queued

- `evidence_search` does not say when `limit` cut its answer. `20261227-compact-results` (Stage 2) owns that, in its AC-3. No test covers the effect of the added sign-ins on the limit.
- No agent run was done after the change, so its effect on an investigation is not known.
- Sign-in results that are recorded in fields other than `responseElements` are not read (`requirements.md`, "Out of scope").
- The test for the 16 sign-ins calls the backend and not the tools, although `test-results.md` and `deployment-record.md` say "both tools" (F9, noted and not raised).
- `verify.command` and `verify.baseline` are not configured, so there is no test receipt, and the run against the old code was done by hand.
- The rollback has not been rehearsed.
- The description of pull request #17 is only a list of commit titles, as in #13 to #16.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
