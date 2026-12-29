# Code complete: build the technique catalog from official ATT&CK data

`npm run catalog:update` builds `catalog/attack.json` from ATT&CK Enterprise 20.2, and `catalog_lookup` answers from it: `T1562.008` now gives `T1685.002` and says that the ID changed. The AWS event links and guidance are kept.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `catalog/attack-source.ts`, `reduce.ts`, `update.ts`, `catalog-update.test.ts` (all new), `.gitignore`, `package.json` | AC-1 to AC-4, AC-7, AC-22 |
| T2 | `catalog/attack.json`, `ATTACK-LICENSE.txt`, `catalog-data.test.ts` (all new), `NOTICE` | AC-5 to AC-7, AC-19, AC-20, AC-24 |
| T3 | `catalog/load.ts`, `lookup.ts` (new), `types.ts`, `tools/src/tools.ts`, `catalog-lookup.test.ts` (new), four stored results | AC-8 to AC-17, AC-23 to AC-26 |
| T4 | `catalog/list.ts`, `catalog-list.test.ts` (new) | AC-18 |
| T5 | `catalog/README.md`, `README.md`, `docs/ARCHITECTURE.md`, `workflow/README.md` | AC-1, AC-20, AC-21 |

There is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

On 2026-12-29, on macOS with Node 24.15.0.

- **All tests:** 3,050 passed in 90 files, run as two shards of `npm test`.
- **Without a network:** the build and all tests also passed in a sandbox that refuses every connection except to this computer. There, `catalog:update` said "The download failed" and left the catalog as it was.
- **The real download:** the checksums of the data and of `LICENSE.txt` are those in `design.md`. Two runs of the command wrote identical files. `attack.json` has 469,473 bytes.
- **Stored results:** only `event.json` and `tactic-id.json` of `catalog_lookup` changed, in both bundles.
- **Not changed:** `ttc.json`, the answer keys, the samples, `workflow/guidance/aws.md`, the prompt, and the data of the two older comparisons.

## Differences from the design

None changes a criterion.

- **A suggestion for a deprecated technique that was itself revoked** would lead to its replacement. The data of 20.2 has none.
- **`catalog:list` without an argument** lists a technique under each of its tactics, as a lookup by tactic does. Before, it was only under the first.
- **`catalog:list -- --id` or `--event` without a value** says so. Before, `--event` failed with an internal error.

## What to know when reviewing

- **Two older comparisons leave out catalog answers, by name:** `event` and `tactic-id` in `before-compact-results.test.ts`, and `tactic-id` in `before-neutral-names.test.ts`. The design planned this. `catalog-lookup.test.ts` compares every event and every AWS entry with `ttc.json` instead.
- **Descriptions of techniques with an AWS entry are now the official ones.** The longer AWS descriptions stay in `ttc.json` but are not returned, as decided in the design.
- **The answer keys still expect `T1562.008`** until `20261227-current-tactics`.
- **`docs/product/architecture.html` said "85 techniques"** in its picture of today. AC-21 does not name that page, so implementation left it. The review phase corrected it.

## Not checked yet

- **Linux, and Node 22.** "Build and test" on the pull request will show it.

## Cross-check

`aidlc cross-check` before the first task: no gaps found between `requirements.md`, `tasks.md` and `design.md`.
