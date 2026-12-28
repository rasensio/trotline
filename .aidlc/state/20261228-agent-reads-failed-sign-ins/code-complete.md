# Code complete: tell the agent how to recognise a failed sign-in

The system prompt and the timeline format now give the rule that the tools use: a call failed when it has an `errorCode`, or when it is a sign-in event whose `responseElements` says `Failure`. A missing `errorCode` alone no longer reads as success.

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `workflow/system-prompt.md`, `workflow/schemas/timeline.md` (one list item each); `adapters/claude-code/prompt.md`, rebuilt with `compose-prompt.sh`; 7 new tests in `tools/src/__tests__/guides.test.ts` (9 after the review, F2) | AC-1 to AC-6 |
| T2 | No files; the checks below | AC-7 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

The texts are the ones in `design.md`, word for word.

## What was checked

- **Build and tests:** the build passes, and all 1,027 tests pass on macOS.
- **The new tests can fail:** in a temporary copy, the old text was put back in one file at a time. Both tests for that file failed each time. Both old sentences, and one in other words, are also test cases that the check must report.
- **Unchanged:** compared with `78d3a0f`, where this branch left `main`, the only changed file under `tools/`, `evidence/` and `evaluation/` is `guides.test.ts`.
- **Together with the newest `main`:** local `main` (`f03c682`) has commits that this branch lacks, and they also change `workflow/system-prompt.md` and the generated prompt. A trial merge in a temporary folder had no conflict. With the prompt rebuilt there, the build and all 1,276 tests passed. `main` was not merged into this branch.

## Not checked

- **A real agent run.** The effect on an investigation is not measured, as the roadmap item accepts.
- **Linux and Node 22**, which `package.json` gives as the lowest version.

## For the reviewer

- No existing test was edited. The new group stands between two existing ones.
- The tests compare whole sentences, so anyone who rewords the rule must also change the test (`design.md`, decision 3).
- The knowledge graph already holds the decision, added in the design phase. Nothing new was recorded.

## Cross-check

`aidlc cross-check` found no gaps between `requirements.md`, `design.md` and `tasks.md`.
