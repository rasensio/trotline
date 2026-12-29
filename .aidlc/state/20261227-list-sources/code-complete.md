# Code complete: list the available evidence and its gaps

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `backends/aws-records.ts`, `missing-fields.test.ts` (new) | AC-6 |
| T2 | `types.ts`, `backends/local-bundle.ts`, `backends/load-errors.ts` (new), `describe-source.test.ts` (new) | AC-4, AC-5, AC-9 to AC-12 |
| T3 | `backends/local-bundle.ts`, `describe-snapshot.test.ts` (new) | AC-7, AC-9 to AC-11 |
| T4 | `list-sources.ts` (new), `tools.ts`, `list-sources.test.ts` (new), prompts, documents, two stored results | AC-1 to AC-3, AC-8, AC-13 to AC-16, AC-20, AC-21 |
| T5 | `answer-size.test.ts`, `hide-answers.test.ts` | AC-11, AC-17, AC-18 |
| T6 | `evaluation/large-bundle.ts`, `docs/ARCHITECTURE.md` | AC-19, AC-22 |

Source files are under `tools/src/`, and tests under `tools/src/__tests__/`, unless a path says otherwise.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## What to know when reviewing

- **A failed file is failed only in `list_sources`.** For a link to nothing, the other tools still answer as if there were no records (AC-21).
- **A single value under an unknown key of the snapshot is not a record.** `{"version": 3}` alone is empty. A list or an object under such a key is counted in `unknownKind`, as the design says.
- **The test that calls every tool without a connection** got its entry in T4, not in T5, because it fails as soon as a tool has none.
- **Existing tests changed** where they count or name all tools. `evidence-loading.test.ts` expects the new list `missingFields` for a file without records.
- **The commit of T4 also holds review marks** in `unattended-stops.md`. The autopilot watcher wrote them while the task was in progress. Reverting T4 would remove them.
- **The commit of T1 was made after a full test run with one failure.** Its name was not kept. The same code passed all 2,238 tests in the next run. See "What was checked".

## Differences from the design

None that changes what is built.

## What was checked

On macOS with Node 24.15.0:

- **Type check and tests:** both pass after T6, 2,344 tests in 62 files. Before the change there were 2,216 in 58.
- **Tests that ran out of time:** in two later runs, existing tests reached their limit of 5 seconds while other work was using the processor: three in one run, one in the other. They passed when run again. The one that failed twice, about `classes` in `reference-results.test.ts`, was timed five times on the code from before the change and five times on this one, in turns: 0.7 to 4.8 seconds before, 0.6 to 4.7 after. So this change is not the cause, but the test can fail on a busy machine. The failure at T1 was probably the same, which is not proven.
- **The nine other tools:** their names, descriptions and filters, as a client gets them, are equal to those of `8daab12`. No stored result of them changed.
- **500,000 events:** `list_sources` answers in 0.02 to 0.12 seconds. Two of three runs of `npm run benchmark` met every target, with 6.2 and 7.4 seconds for loading. The other one missed the target for searches, with 5.7 seconds, while other work was using the processor. `docs/ARCHITECTURE.md` has all three.
- **Evidence and packages:** no file under `evidence/`, and neither `package.json` nor `package-lock.json`, differs from `8daab12`.

## Not checked yet

- **A real Claude Code session.** No test shows how a model reads the list.
- **Linux with Node 22.**

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks before the first task.

## For the deployment phase

`.aidlc/specs/agent-instructions.md` and `.aidlc/specs/reference-results.md` still say nine tools. The spec delta does not cover them. Rodrigo decided to correct them after the merge, in `20261229-spec-text-for-list-sources` (entry 17 in `unattended-stops.md`).
