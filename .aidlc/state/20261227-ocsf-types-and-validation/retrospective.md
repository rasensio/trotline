# Retrospective: OCSF event types, schema validation and the AWS mapping

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #9. The repository now has types for eight OCSF 1.10.0 event classes, a validator for tests, and `docs/ocsf-aws-mapping.md`. The running tools did not change. "Build and test" passed on the pull request, its first run on GitHub, and on the merge commit on `main`.

OCSF (Open Cybersecurity Schema Framework) is an open, vendor-neutral format for security events.

## What surprised us?

- **The code held up; the document did not.** All three major findings were in the mapping document (`code-review.md.review.md` F2, F3, F13). It had passed a test of every path, and 15 deliberate breakages of it had all been caught (`code-complete.md`).
- **A valid value can still say something false.** Adding an access key would have been recorded as creating a user (F13). The test proves that a value exists, not that it is right. `code-complete.md` and `test-results.md` both said so and left the meaning to the review.
- **The first fix did not lead to the second problem.** F2 showed that the numbers mean different things in each class. The rule that chose those numbers was still wrong, and only the second pass found it.

## What would we do differently?

- **Check meaning during design.** Compare each chosen value with its official description, class by class. The stored schema leaves the descriptions out, so this needs the original source.
- **List differences from the code, not from the samples.** Go through each fallback value, sort and limit in `local-bundle.ts`. The first list missed four cases (F3) and the second missed two more (F15). The stored results could have shown only one of the six, the hyphen at the end of bucket names.
- **After changing a rule, look for every place that repeats it.** The fix for F14 widened the rule for failed sign-ins, but the differences table still names console sign-ins only (F22).

## What took longer than expected?

Review took 25m 14s, the longest phase and over a third of the total. It needed three passes, because the second found another major problem. It added 27 tests, 22 of which failed before their fix (`test-results.md`).

## Review findings

- **By lens:** security 1 minor; adversarial 3 major and 9 minor; project rules and compliance none. Of these 13, 11 were resolved and 2 accepted as risks (F21, F22). One more was rejected. Eleven other entries only record what was checked.
- **By phase that could have caught it:** design 5 (F2, F3, F13, F15, F21), implementation 5 (F1, F4, F5, F6, F16). F7 was in the test record, and F14 and F22 came from review fixes.

**F2, major: `mutatingOnly` cannot be answered from `activity_id` alone** (`code-review.md.review.md` F2)

- **Could have been caught in:** design, which gave the number without the class.
- **What stops it next time:** a test that the filter's row names the class as well. [test: tools/src/__tests__/ocsf-mapping.test.ts]

**F3, major: the list of differences from today missed four cases** (`code-review.md.review.md` F3)

- **Could have been caught in:** design, by reading the fallback values in the code.
- **What stops it next time:** tests of today's answers for incomplete records, queued below. The present test only checks that the known rows stay in the document. [test: tools/src/__tests__/incomplete-records.test.ts] This file does not exist yet.
- repeats: "Stored results that used every search filter still missed part of one: its queries all matched on the same field, so dropping the other two fields would have gone unnoticed." — from 20261227-aws-reference-results, 2026-12-27

**F13, major: adding a key or a policy was recorded as creating a user or role** (`code-review.md.review.md` F13)

- **Could have been caught in:** design, by reading what Create and Delete mean in each class.
- **What stops it next time:** a test that allows Create and Delete only for the calls that create or delete the user or role. [test: tools/src/__tests__/ocsf-mapping.test.ts] It cannot check that a name belongs to its number; the reviewer did that by hand (F23).

**F15, minor: two more differences were missing** (`code-review.md.review.md` F15)

- **Could have been caught in:** design, by reading the sort and the clean-up of bucket names.
- **What stops it next time:** the same queued tests cover the order of findings. A test already checks the note on bucket names. [test: tools/src/__tests__/incomplete-records.test.ts]
- repeats: the same lesson as F3.

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 4m 48s |
| Design | 13m 28s |
| Implementation | 14m 36s |
| Testing | 3m 25s |
| Review | 25m 14s |
| Deployment | 7m 01s |
| Total | 1h 8m 32s |

## Cost

From `aidlc cost`: $10.18 at API prices, 12.6M tokens, most of them cache reads. There is no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 1.5M | $0.97 |
| Design | 1.8M | $2.14 |
| Implementation | 4.9M | $4.10 |
| Testing | 1.6M | $0.57 |
| Review | 2.9M | $2.40 |

## Queued

- `.aidlc/roadmap/inbox/20261228-incomplete-record-answers.md`: record today's answers for incomplete AWS records, before `20261227-aws-normalizers` changes that code. The normalizers item does not depend on it yet; a person has to add that, or merge the two.

## Observed, not queued

- **Two gaps in the mapping document were accepted, not fixed.** An IAM change or sign-in marked `readOnly: true` gets a wrong activity (F21), and the `errorsOnly` row names console sign-ins only (F22). `20261227-aws-normalizers` should settle both. The queued tests include such records.
- **No real record has been converted.** Whether the mapping holds for every record is still unknown.
- **No person has reviewed the mapping choices.** The autopilot watcher kept the interpretations in `unattended-stops.md`.
- The validator throws on very deep nesting instead of reporting a path. It is used only in tests (`test-results.md`).
- `test-results.md` listed two security checks that no test made. The review added the tests (F7).
- The description of pull request #9 is only a list of commit titles, as in #7 and #8. Nothing was lost, because users have no steps to take.
- The rollback has not been rehearsed.
- `transitions.log` again holds only the last transition.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`. A person needs to add it, because an unattended run may not edit the index.
