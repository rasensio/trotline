# Code complete: use the current ATT&CK tactics everywhere

The prompt, the report formats, the AWS entries of the catalog, the answer keys and the good sample reports use the 15 current tactics. A new test fails when one of them names another tactic.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `catalog/ttc.json`, `catalog/README.md`, `docs/ARCHITECTURE.md`, `current-tactics.test.ts` (new), `mapping-packs.test.ts` | AC-4, AC-5, AC-6, AC-13 |
| T2 | `workflow/system-prompt.md`, `technique-coverage.md`, `timeline.md`, the generated `prompt.md`, `docs/workflow-safeguards.md` | AC-3, AC-16 |
| T3 | the three answer keys, the two good reports, `evidence/sample-incident/README.md`, `evaluation/__tests__/current-names.test.ts` (new) | AC-1, AC-2, AC-7 to AC-12 |
| T4 | the record below | AC-14, AC-15, AC-17 |

No code of the server, the scorer or the catalog changed, and there is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

- **Build and tests:** 3,163 tests in 95 files pass. Before the change there were 3,110 in 93.
- **Without a network (AC-17):** `npm run build` and `npm test` pass on macOS with outgoing connections blocked by `sandbox-exec`, except to this computer. `curl` failed under the same block. A first try used a block that let `curl` through, so its result does not count.
- **Nothing else changed (AC-14, AC-15):** compared with `6d6ac18`, there is no difference in `attack.json`, the packs, the code outside tests, the stored results, the evidence data and the weak report.
- **Stored results (AC-15):** `npm run reference:update` wrote all 257 again, and none differs.
- **Only tactic names changed in `workflow/` (AC-16):** read in the word-by-word diff. "etc." went away in the coverage format, as designed.
- **Scores (AC-9, AC-10):** both good reports have 100 in every dimension, and the weak one fails.

## Differences from the design

- **`catalog/README.md` also says that all other tactics are those of the snapshot.** Without this, the sentence would claim that every tactic in `ttc.json` is current, and T1578 still has Impact there. The requirements leave that out of scope.
- **The search for the old name covers one more place:** the README of the sample incident.

## What to know when reviewing

- **`current-names.test.ts` proves this one change.** A later change of a key, for example in Stage 4, makes its checksum fail. The comment in the file says that the checksum can be removed then.
- **The expected checksum in `mapping-packs.test.ts` is the old one.** The test puts the old tactics back before it compares.

## Not checked yet

- **Linux with Node 22.** Only macOS was used. "Build and test" on the pull request will show it.
- **A run with a model.** No test shows how an agent uses the longer list of tactics.

## Cross-check

`aidlc cross-check` found no gaps before the first task.

## Dead code

None found that was there before.
