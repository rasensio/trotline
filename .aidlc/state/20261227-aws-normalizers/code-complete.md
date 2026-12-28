# Code complete: AWS evidence goes through OCSF events

The five AWS sources are now converted to OCSF events. The tools filter, group and order on those events, and still answer in the AWS shape. Every stored reference answer is unchanged. Some records with broken values get another answer; `docs/ocsf-aws-mapping.md`, "Answers that did change", lists them.

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 to T5 | `tools/src/aws/` (new): `cloudtrail.ts`, `guardduty.ts`, `dns.ts`, `flow-logs.ts`, `s3-access.ts`, with `fields.ts` and `iam-calls.ts`; one test file each | AC-1, AC-3 to AC-6 |
| T6 | `aws-normalizers.test.ts` (new) | AC-1, AC-2, AC-5 |
| T7 to T9 | `tools/src/backends/` (new): `aws-records.ts`, `event-values.ts`, `aws-shape.ts`; changed: `local-bundle.ts`, `tools.ts`, `types.ts`, `time-window.ts`; `aws-answers.test.ts` (new) | AC-7 to AC-9, AC-11, AC-12, AC-14 |
| T10 | `docs/ocsf-aws-mapping.md`, `README.md` (one line), `ocsf-mapping.test.ts` | AC-3, AC-6, AC-9, AC-16 |
| T11 | `docs/ARCHITECTURE.md`, `ocsf-isolation.test.ts` | AC-15, AC-17 |
| T12 | An unused parameter removed from `s3-access.ts`; the checks below | AC-10 to AC-13 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## What was checked

- **macOS, Node 24:** build and all 959 tests pass. There were 716 before this work.
- **Linux, Node 22.24.0, clean container from the committed code:** build passes, 958 tests pass and 1 is skipped. That test, in `start-server.test.ts`, runs on macOS only and is older than this branch.
- **Scorer (AC-13):** the good sample passes and the weak sample fails.
- **Unchanged (AC-10 to AC-12, AC-15):** `evidence/`, `evaluation/`, `incomplete-records.test.ts`, the package files, `normalizer.ts`, `tools/src/ocsf/` and `third_party/` are the same as where this branch left `main`.
- **Real server:** started over stdio with `evidence/demo-incident`, it answered one `evidence_search` call correctly.
- **Old build against new build:** 96,954 queries on records with one unusual value each. 571 inputs gave another answer. The comparison script is not in the repository.
- **OCSF numbers and names:** compared with the OCSF source at the pinned commit.

## Not checked yet

- **Whether the new tests can fail.** The design leaves the deliberate breakages to the testing phase.
- **All of the 571 differences.** Those with a list or an object as the value were filtered out and not read one by one. Those with a number, `true` or `false` in CloudTrail were read only in part. All that were read fit a row of "Answers that did change".
- **Together with the newest `main`.** `origin/main` has one commit that this branch lacks, a retrospective (6ba8557). Local `main` was not updated, because the main checkout has an uncommitted change that is not from this work.

## For the reviewer: existing tests that were edited

| File | Edit |
|---|---|
| `local-bundle.test.ts`, `log-sources.test.ts` | `listFindings` now returns `{ total, findings }` |
| `ocsf-mapping.test.ts` | The same in its stand-in backend; one section heading; new tests for AC-16 |
| `ocsf-isolation.test.ts` | The check for `third_party` now ignores block comments, because `ocsf/types.ts` names that folder in its header. This makes an existing check less strict. New tests for AC-15 and AC-17 |
| `time-window.test.ts` | One test added |

Choices made without a person are entries 10 to 12 in `unattended-stops.md`. Entry 10 departs from a detail of the design.

## Cross-check

`aidlc cross-check` found no gaps between `requirements.md`, `design.md` and `tasks.md`.
