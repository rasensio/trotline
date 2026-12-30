# Code complete: read the guidance on changing a feature at the start of each phase

`.aidlc/guidance/removing-a-feature.md` ("the page") is no longer marked `on_demand` in the guidance index, so the always-read rule tells every phase to read it on entry.

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `.aidlc/guidance/index.yaml`, `tools/src/__tests__/guidance.test.ts`, `.aidlc/knowledge/modules/feature-removal-guidance.yaml` | AC-1 to AC-5 |
| None: added in the design phase | `.aidlc/knowledge/decisions/guidance-read-on-entry.yaml` | None: it records decision 1 of `design.md` |

All three changes are as `design.md` gives them.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the task.

## What was checked

On macOS with Node 24.15.0:

- **Before the index changed,** the changed test failed because of `on_demand: true`, and the other 14 tests of the file passed.
- **Build and tests:** `npm run build` and `npm test` pass: 101 test files, 3,526 tests.
- **The knowledge entries (AC-3):** a search for "on-demand", "on demand" and `on_demand` finds only `guidance-read-on-entry.yaml`, which says that the page has no such field. The entries about the page were read in full, and none of them calls it on-demand.
- **The page (AC-4)** did not change.
- **The index (AC-5):** the diff removes one line and changes nothing else.

**The test was also made to fail afterwards,** one breakage of the index at a time. Each was undone:

| Breakage | Result |
|---|---|
| `on_demand: true` put back on the page | The changed test fails |
| `on_demand: false` on the page | The changed test fails |
| The page listed twice | The changed test fails |
| `mermaid-diagrams.md` without `on_demand` | The changed test fails |

## Not checked yet

Linux with Node 22. The checks on GitHub do this for the pull request.

## For the reviewer

- **An existing test was changed on purpose.** T1 asks for it. Its three old tags went, because the criteria behind them asked for the on-demand entry or kept it.
- **`metadata: {}` in the knowledge entry** was added by `aidlc knowledge update`. Other entries have it too.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks before the task.

## Dead code

None found that was there before.
