# Code complete: neutral tool names, filters and cross-class search

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `evaluation/before-neutral-names/` (new), `before-neutral-names.test.ts` | AC-21, AC-23 |
| T2 | `tools/src/tools.ts`, `strict-arguments.test.ts` | AC-3 |
| T3 | `tools/src/severity.ts` (new), `docs/ocsf-aws-mapping.md` | AC-16 to AC-19 |
| T4 | `types.ts`, `backends/local-bundle.ts`, `docs/ocsf-aws-mapping.md` | AC-1, AC-14, AC-15 |
| T5 | `tools.ts`, `backends/gaps.ts`, prompts, `docs/ocsf-aws-mapping.md` | AC-1, AC-3, AC-4 |
| T6, T7 | `tools/src/event-classes.ts` and `backends/searched-sources.ts` (new), `local-bundle.ts`, `aws-shape.ts`, `tools.ts`, `across-classes.test.ts` | AC-5 to AC-13 |
| T8 | `tools.ts`, `neutral-tools.test.ts` | AC-1, AC-2 |
| T9 | the prompts, `README.md`, `docs/ARCHITECTURE.md`, `workflow/README.md`, `docs/product/manual.html`, `neutral-prompts.test.ts` | AC-22, AC-28 |
| T10 | `answer-size.test.ts`, `hide-answers.test.ts` | AC-24 to AC-26 |
| T11 | `evaluation/large-bundle.ts`, `docs/ARCHITECTURE.md` | AC-27 |
| T12 | `workflow/system-prompt.md`, `adapters/claude-code/prompt-preamble.md`, the generated `prompt.md`, `neutral-prompts.test.ts` | AC-28 |

T12 was added on 2026-12-29 by amendment 1, which replaced AC-20 by AC-28. It changes only the prompts and their test, not the server.

T6 and T7 are one commit, because both use the same table of sources. Nothing under `evidence/` changed, and there is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## What to know when reviewing

- **Existing tests changed.** Tests about CloudTrail alone now pass `classes`, because a search without it covers all logs. Tests of names, of the order of events and of the form of `coverage` expect the new behaviour.
- **Stored results were rewritten** with `npm run reference:update`. The proof that no record was lost is `before-neutral-names.test.ts`: it compares record IDs, counts and groups with answers stored before the change, and no command rewrites those.
- **The prompt sentences about CloudTrail as a log stay**, such as "CloudTrail search is the primary evidence source". See entry 21 in `unattended-stops.md`.
- **No bundle in `evidence/` holds a role change.** That class is tested on a made-up record.
- **S3 operations that are neither read, list, write nor delete** do not say whether they change something, so `mutatingOnly` keeps them for both values.

## Differences from the design

- `SearchedSource` has no `groupOf`. The groups are read from the stored values of each record, which have an entry only for the fields of the class.
- In Phase 1, the prompt says to call `evidence_search` "with this `limit` and no filter". The design said "without any filter", which could make the agent drop the `limit` too, and then the answer is too long to read. Section 7 allows such polishing.

## What was checked

On macOS with Node 24.15.0:

- **Build and tests:** both pass after T12, 2,216 tests in 58 files. Before the change there were 2,030 in 52.
- **Demo tour:** a test runs it to its end, and it reports the same facts as before.
- **Longest answer:** `evidence_search` with the `limit` of 10 from the prompt gives at most about 48,000 characters, so no limit had to change.
- **500,000 events:** loading takes 5.7 seconds, and the slowest of 41 searches 0.31 seconds. A later run, in review, took 0.54 seconds; `docs/ARCHITECTURE.md` has that one.

## Not checked yet

- **A real Claude Code session with the corrected prompt.** The tests read the wording, and do not show that a model follows it. The testing phase repeats the session with a count that has no `actor`. The session in `test-results.md` ran with the earlier wording.
- **The Docker images of the demo.**
- **Linux with Node 22.**

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks, before the first task and after the last.

## Dead code

The filter `region` of `inventory_search` did nothing before this change, and still does nothing. Its description says so.
