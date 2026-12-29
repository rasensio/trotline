# Code complete: a vendor-neutral scorer that is harder to fool

A technique earns its points only when one passage of the report has its ID and one of the evidence words of the answer key. `evaluation/score.ts` names no vendor, and an incident of an invented vendor is scored with only a new key.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | the three answer keys, `types.ts`, `answer-keys.test.ts` (new), `current-names.test.ts` | AC-14, AC-20 |
| T2 | `answer-key.ts` (new), `score.ts` | AC-11 |
| T3 | `passages.ts` and `techniques.ts` (new), `score.ts`, `catalog/lookup.ts`, `techniques.test.ts` (new) | AC-1 to AC-8, AC-15, AC-16 |
| T4 | `secrets.ts` (new), `score.ts`, `hide.ts` (one export), `any-vendor.test.ts` and `report-secrets.test.ts` (new) | AC-9, AC-10, AC-12, AC-13, AC-19 |
| T5 | `obeyed.ts`, `unchanged-scores.test.ts` (new) | AC-21, AC-22 |
| T6 | `evaluation/README.md`, `scorer-docs.test.ts` (new) | AC-17, AC-18 |

T5 has two commits: the second one replaces a test text on which the old code was not slow. There is no new package. The sample reports, the evidence and the stored results did not change.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

- **Build and tests:** 3,479 tests in 101 files pass. Before the change there were 3,164 in 95.
- **Without a network (AC-22):** `npm run build` and `npm test` pass on macOS with outgoing connections blocked by `sandbox-exec`, except to this computer. `curl` failed under the same block.
- **The command, run by hand:** both good reports get 100 and exit with `0`, and the weak one gets 23 and exits with `1`. The sample key of `efc2ed3`, without evidence words, exits with `2`, names all 19 techniques and gives no score.
- **The good report without technique IDs:** Accuracy 100 before and 45 after, overall 100 and 86. It passed before and fails now.
- **The faster `obeyed.ts` judges as before:** the old and the new code gave the same results for about 493,000 random short texts. About half of these ran before the change to `isDecision`, and half after it.
- **Time:** 119 hostile texts, each up to 240,000 characters, took at most 0.75 seconds, in step with their length.

The comparison of `obeyed.ts`, the 119 texts and the run without a network were done by hand. Their scripts are not in the repository. `unchanged-scores.test.ts` repeats 15 of the hostile texts and checks the imports.

## Differences from the design

- **A fifth slow place in `obeyed.ts`.** The design names four. A table cell with a long run of blanks was slow too: 60,000 blanks took 5.6 seconds. `isDecision` now cuts at the first sign and no longer searches the blanks before it.
- **A token that is cut short is no secret,** such as `ghp_16C7...8B4a`. The design lists placeholders with "such as", and this is how people refer to a token without showing it.

## What to know when reviewing

- **A field in the middle of a line is read for 500 characters,** as designed. The random texts are short, so they do not test this limit.
- **The signature and the security token of a newer presigned URL (`X-Amz-Signature`, `X-Amz-Security-Token`) are not found in a report.** The shared list finds them only by the name of a field. They were not found before either, and AC-12 does not name them. The README says so.
- **"PASS" for the good reports proves little by itself.** AC-6 and the tests of `techniques.test.ts` show what the scorer now refuses.

## Not checked yet

- **Linux with Node 22.** Only macOS was used. "Build and test" on the pull request will show it.
- **A report of a real agent run.** None is stored in the repository.

## Cross-check

`aidlc cross-check` found no gaps before the first task.

## Dead code

None found that was there before.
