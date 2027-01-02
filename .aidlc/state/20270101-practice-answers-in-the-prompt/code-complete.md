# Code complete: no answers of a practice incident in the agent's prompt

The examples in the three report formats tell a made-up story, and the prompt asks for names as the source writes them and for the resources that each log does not cover. A new test compares the prompt with the answer keys, the evidence and the mapping packs. The pages about the runs say which prompt the runs had, and that prompt is stored.

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `evaluation/runs/prompt-f6a7ce7.md`, `evaluation/__tests__/published-runs-docs.test.ts` | AC-3 |
| T2 | `workflow/schemas/indicator-matrix.md`, `technique-coverage.md`, `timeline.md`, the generated prompt, `tools/src/__tests__/prompt-examples.test.ts`, `neutral-workflow.test.ts`, `current-tactics.test.ts` | AC-1, AC-2, AC-4, AC-5, AC-8, AC-11, AC-12 |
| T3 | `workflow/system-prompt.md`, the generated prompt, `docs/workflow-safeguards.md` (SG-196), `workflow-safeguards.test.ts`, `prompt-examples.test.ts` | AC-6, AC-11 |
| T4 | `evaluation/runs/README.md`, `evaluation/README.md`, `published-runs-docs.test.ts` | AC-3, AC-7, AC-9 |
| T5 | `evaluation/README.md` (list of files) | AC-9, AC-10, AC-11 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

- **Build and all tests** passed before every commit. They ran as two halves at the same time (`--shard=1/2` and `2/2`), which together hold all 135 test files. The last run passed with 5,636 tests.
- **The new test fails when it should.** With the prompt of the published runs, the check of indicators gives exactly `ci-deploy-svc`, `backup-monitor-svc`, `198.51.100.42` and `198.51.100.44`. The checks of names, operations and earned techniques fail for it too. The check of gap words is shown to fail with a changed row.
- **The stored prompt is the right file.** Its Git ID is the one of the file in commit `f6a7ce7`, and a test checks it.
- **Nothing else changed (AC-10).** Compared with `896b7cd7`, where this branch began: no difference in the evidence, the answer keys, the folders of the runs, `setup.json`, the samples, the stored answers, the scorer, the catalog, `workflow/guidance/` and the code of the tools.
- **`main` moved during this phase**, with `20270102-more-ways-to-state-a-link`. A trial merge had no conflict. The tests were not run on the merged result.

## Files read in full (AC-9)

Nothing was untrue in `workflow/schemas/triage-report.md`, `workflow/communication-guidelines.md`, `adapters/claude-code/prompt-preamble.md`, `docs/product/prd.md`, `docs/product/manual.html` and the three knowledge entries. `evaluation/README.md` needed one more line: its list of files now names the stored prompt. The review found more: `workflow/README.md`, `docs/ARCHITECTURE.md` and `README.md` said that the workflow names no vendor, without the approved examples (code-review F8), and `evaluation/README.md` needed two corrections (F6, F9).

## Differences from the design

None that changes what was agreed. Two tests were added beside it: one counts the buckets with object events in the evidence, and one checks that the hint in the advice for AWS is still there, because the page says so.

## Cross-check

`aidlc cross-check` found no gaps before the first task.

## Still open

Question 1 in `requirements-questions.md`, on the example in the advice for AWS, waits for a person.

## Dead code

None found that was there before.

## Noticed and not changed

`.aidlc/knowledge/modules/source-guide.yaml` cannot be read: `aidlc knowledge` skips it with "Nested mappings are not allowed", because its description holds a colon without quotes. It was so before this item.
