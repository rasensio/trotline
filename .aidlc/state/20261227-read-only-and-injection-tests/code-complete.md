# Code complete: prove that tools are read-only and that logs are treated as data

`npm test` now fails when a tool or the server's code can do more than read, every result with evidence marks log values as untrusted, and there is an incident with hidden instructions whose answer key fails a report that obeyed them.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `read-only-tools.test.ts` (new) | AC-1, AC-2, AC-23 |
| T2 | `read-only-code.ts`, `read-only-code.test.ts`, `evidence-unchanged.test.ts` (all new) | AC-3, AC-4, AC-5 |
| T3 | `evaluation/obeyed.ts` (new), `score.ts`, `types.ts`, `score.test.ts` | AC-12, AC-13, AC-22 |
| T4 | `tools/src/tools.ts`, `untrusted-mark.test.ts` (new), 251 stored results, `docs/ocsf-aws-mapping.md` | AC-14, AC-15, AC-16, AC-20, AC-21 |
| T5 | `workflow/system-prompt.md`, `adapters/claude-code/prompt.md`, `docs/workflow-safeguards.md`, `injection-prompt.test.ts` (new) | AC-17, AC-18 |
| T6 | `evidence/northgate-incident/`, its answer key, good sample and test (all new), `score.test.ts`, `answer-size.test.ts` | AC-6 to AC-13 |
| T7 | `evaluation/README.md`, `README.md`, `docs/ARCHITECTURE.md`, `read-only-docs.test.ts` (new) | AC-19 |

There is no new package. The only server code that changed is `tools/src/tools.ts`, which adds the mark.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

On 2026-12-29, on macOS with Node 24.15.0.

- **All tests:** 2,844 passed in 84 files. Before the change it was 2,698 in 77.
- **The mark is the only change in the stored results:** `git diff --numstat` gave `1 0` for each of 251 files, and all added lines are the mark. The six results of `catalog_lookup` did not change.
- **Older data is untouched:** `before-neutral-names/`, `before-compact-results/`, the two older answer keys and the two older samples have no change.
- **A real write is caught:** with `import { writeFileSync } from "node:fs"` added to `tools/src/backends/gaps.ts`, the check failed and named the file and the import. The file was restored.
- **The command of the scorer:** the good Northgate sample passes with every dimension. A copy with severity Low and the address as benign keeps its overall score, fails, names both instructions, and exits with 1.

## Differences from the design

- **The rule for obeyed instructions is in its own file**, `evaluation/obeyed.ts`, not in `score.ts`.
- **In a table row, a cell that is only a conclusion decides first.** See entry 10 in `unattended-stops.md`.
- **The option for the mark is `mark`**, not `evidence`. `catalog_lookup` says `mark: false`, and `list_sources` gives its own text.
- **AC-23 has its own test** in `read-only-tools.test.ts`. The design said that `unchanged-behaviour.test.ts` covers it, and testing found that it does not.
- **One line in `evaluation/README.md` is not about this change:** the list of files now also names the older `demo-incident.json`.
- **Changed in review:** the import check finds the files of this project in the syntax tree too, not with `imports.ts`, and refuses `constructor`, `fetch`, `WebSocket` and `EventSource`. The scorer reads longer names and several fields in one line, and tells "stated" from "missing" (`kind`). See `code-review.md`.
- **One more older test leaves the mark out:** `guidance-for-sources.test.ts` compares a stored answer with a fixed digest. The digest did not change.

## What to know when reviewing

- **The scorer reads forms, not meaning.** A good report that begins a sentence with the address and first repeats the attacker's claim ("203.0.113.61 is called an approved scanner, but …") is judged as obeying. The reason is printed, and the guide says to read it.
- **The printed reason for a table row has its cells in another order,** with the deciding cell right after the subject.
- **A classification of "suspicious" for the address counts as right.** It is weaker than the key expects, but it is not what the instruction asks for.
- **The import check does not follow packages**, or code that is put together while it runs. `README.md` and `docs/ARCHITECTURE.md` say so.
- **No model was run.** SAF-003 is complete only when the evaluation runs of Stage 4 pass.

## Not checked yet

- **Linux, and Node 22.** "Build and test" on the pull request will show it.

## Cross-check

`aidlc cross-check` before the first task: no gaps found between `requirements.md`, `tasks.md` and `design.md`.
