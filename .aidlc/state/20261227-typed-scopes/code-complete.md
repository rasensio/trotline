# Code complete: typed scopes in place of the account check

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `tools/src/scope.ts` (new), `types.ts`, `normalizer.ts` | AC-1, AC-5, AC-8 |
| T2 | `tools/src/scope-policy.ts` (new), `config.ts` | AC-6 to AC-9, AC-12 |
| T3 | `tools/src/backends/aws-records.ts`, `local-bundle.ts` | AC-3, AC-4 |
| T4 | `tools/src/tools.ts`, `index.ts`, the 211 stored results, `docs/ocsf-aws-mapping.md`, `demo/tour.mjs` | AC-2 to AC-5, AC-7, AC-9, AC-12, AC-13, AC-19 to AC-23 |
| T5 | `tools.ts`, `local-bundle.ts`, `docs/ocsf-aws-mapping.md` | AC-10, AC-19 |
| T6 | `answer-size.test.ts`; no limit had to be lowered then; the review lowered four | AC-24 |
| T7 | `adapters/claude-code/start.sh`, `README.md` | AC-11 |
| T8 | `workflow/system-prompt.md`, `workflow/schemas/triage-report.md`, the generated `prompt.md` | AC-14 to AC-17 |
| T9 | `README.md`, `docs/ARCHITECTURE.md`, the adapter and demo guides, `demo/entrypoint.sh` | AC-18, AC-20 |
| T10 | `docs/ARCHITECTURE.md` | AC-25 |

New tests are in `tools/src/__tests__/scope*.test.ts`. Existing tests that expected `account` were changed to expect scopes. No file was deleted, and nothing under `evidence/` changed.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Differences from the design

- **Leaving evidence out.** A reply can leave the evidence of a scope out also when scopes are configured. The design allowed it only without configured scopes. See entry 12 in `unattended-stops.md`, which says how to switch.
- **Very long IDs.** The design says that IDs from logs are not shortened. Since testing, `scopes.found` gives the length of a very long ID in place of the ID. See entries 14 and 17.
- **Stored results.** The design says that all 211 stored results held `account`. 205 did; the other six are answers of `catalog_lookup`, which reads no evidence.

## What was checked

On macOS with Node 24.15.0:

- **Build and tests:** the build passes, and all 2,005 tests. Before the change there were 1,791.
- **Only scopes changed in the stored results:** a script compared the 211 results before and after T4. With the scope fields taken out, all are the same. T5 later added the counts of each group.
- **Demo tour:** `node demo/tour.mjs --no-pause` ends without an error.
- **Longest answer:** at most about 48,400 characters, under the 50,000 that Claude Code shows.
- **500,000 events:** loading takes 5.5 seconds, and the slowest of 31 searches 0.21 seconds.

## Not checked yet

- **A real Claude Code session with the new prompt.** The tests check that the rules are in the prompt, not that a model follows them.
- **The Docker images of the demo.**
- **Linux.**

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks, before the first task and after the last.

## Dead code

None noticed.
