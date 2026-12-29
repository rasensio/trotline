# Code complete: compact results that say what they leave out

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `evaluation/before-compact-results/answers.json` (new), `before-compact-results.test.ts` | AC-12, AC-13, AC-18 |
| T2 | `backends/event-values.ts`, `aws-shape.ts`, `tools.ts`, the prompts and the timeline format | AC-4 |
| T3 | `backends/not-shown.ts` (new), `gaps.ts`, `aws-shape.ts`, `types.ts`, `tools.ts`, `demo/tour.mjs`, `not-shown.test.ts` | AC-1 to AC-3, AC-5, AC-17, AC-19 |
| T4 | `tools.ts` | AC-12, AC-13 |
| T5 | `paging.ts` (new), `local-bundle.ts`, `types.ts`, `tools.ts`, `reference-queries.ts`, `paging.test.ts` | AC-6 to AC-10, AC-15, AC-16, AC-19 |
| T6 | `paging.ts`, `tools.ts`, `answer-size.test.ts` | AC-11, AC-15 |
| T7 | `workflow/system-prompt.md`, `adapters/claude-code/prompt-preamble.md`, the generated `prompt.md`, `guides.test.ts` | AC-14 |
| T8 | `docs/ocsf-aws-mapping.md`, `docs/ARCHITECTURE.md`, `README.md`, `adapters/claude-code/README.md`, `evaluation/README.md` | AC-16 |
| T9 | `evaluation/large-bundle.ts`, `large-bundle.test.ts`, `docs/ARCHITECTURE.md` | AC-20 |

Files without a folder are in `tools/src/` or a `__tests__` folder. Nothing under `evidence/` changed, and there is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## What to know when reviewing

- **Stored results were rewritten** with `npm run reference:update`. The proof that no event changed is `before-compact-results.test.ts`: it compares a digest of each event with answers stored before the change, and no command rewrites those.
- **Existing tests changed.** Tests that read `raw` now look up the record. Tests that relied on 100 events without a `limit` expect 40, or give a `limit`.
- **The stored query `action-reject` has `limit` 1000 now.** Its sample has 80 matches. With the new default it was cut, and no longer proved that the filter drops the others.
- **The parameter `cursor` was added to the list in `scope-answers.test.ts`** that guards against text in a log steering the agent. A cursor holds a digest of the evidence, so a log cannot contain a valid one, and it only moves the start of a cut result.
- **The digest in a cursor has no secret key.** A forged cursor could reach only events that the same search returns.

## Differences from the design

- `notShownBy(fields, documentedNames)` makes the function for one source, in place of `notShownOf(record, fields, returned)`. The result is the same.
- In the benchmark, the cut result of `list_findings` that is read to its end has a `limit` below 1000, because the bundle holds only 1,000 findings.
- `docs/ARCHITECTURE.md` said that `list_findings` with `limit` 1000 can exceed 10 MB. That is no longer true: 1,000 findings take about 1 MB. The sentence now names `evidence_aggregate`.

## What was checked

On macOS with Node 24.15.0:

- **Types and tests:** both pass, 2,322 tests in 61 files.
- **Size:** no answer of a search tool is longer than before for the same events, and the longest default answer is under 50,000 characters on both bundles.
- **Demo tour:** a test runs it to its end, and it reports the same facts as before.
- **500,000 events, three runs:** loading took 5.9 to 9.1 seconds, the slowest of 70 searches 0.39 to 1.01 seconds, and the slowest later part 0.13 to 0.64 seconds. Other work was running on the machine.

## Not checked yet

- **A real Claude Code session with the new prompt.** The tests read the wording. They do not show that a model follows a cursor, or looks up an original when it should.
- **The Docker images of the demo.**
- **Linux with Node 22.**

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks, before the first task and after the last.

## Dead code

None found that was there before.
