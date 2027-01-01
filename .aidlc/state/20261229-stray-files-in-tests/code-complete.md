# Code complete: keep three tests from failing on a stray .DS_Store

The three tests now skip a file named exactly `.DS_Store`, and still fail for any other unexpected file. The build and all 4029 tests pass. Only test files changed.

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `tools/src/__tests__/stray-files.ts` and its test (new); `workflow-safeguards.test.ts`, `generated-prompts.test.ts`, `evaluation/__tests__/reference-results.test.ts` | AC-1 to AC-4 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the task.

## The trial with real files

Run on 2027-01-01 in a copy of this branch outside the repository, with the finished code. Only the three changed test files were run.

| Files added | Result |
|---|---|
| none | all 133 tests pass |
| `.DS_Store` in `workflow/schemas/`, `adapters/`, `adapters/claude-code/`, `evaluation/reference-results/` and its `demo-incident/` | all 133 tests pass |
| also `a.DS_Store` in `workflow/schemas/`, `adapters/` and `evaluation/reference-results/` | the three tests named in the requirements fail, 130 pass |
| also `.hidden` there instead | the same three fail |
| also `other.md` there instead | the same three fail |
| only the `.DS_Store` files again | all 133 tests pass |

## What to know when reviewing

- **Three existing tests were changed.** Each only filters the list it makes. What they expect is the same.
- **Two of the three tests have no automatic check that they use the filter.** They list fixed folders of the repository, and no test may put a file there; the trial above shows it. The test of the reference results checks it itself since the review (`code-review.md.review.md`, F2).

## Differences from the design

None.

## Not checked yet

- **Linux.** Only macOS with Node 24.15.0 was used.

## Cross-check

`aidlc cross-check` found no gaps before the task.

## Dead code

None found.
