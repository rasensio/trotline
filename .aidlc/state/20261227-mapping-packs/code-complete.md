# Code complete: move event-to-technique links into mapping packs

The 138 AWS links are in `catalog/packs/aws.json`, each with a reason and a reference, and `catalog_lookup` answers from it. An event that no pack links gets `noMapping`, which says that this does not mean harmless. The 32 techniques that are not in ATT&CK have the label `extension`. A new source needs its pack and one line in `catalog/packs.ts`.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `catalog/packs/aws.json`, `check-packs.ts`, `mapping-packs.test.ts`, `fixtures/ttc-events.json` (all new), `catalog/types.ts`, `NOTICE` | AC-4, AC-6, AC-12 to AC-14 |
| T2 | `catalog/packs.ts`, `mapping-packs-source.test.ts`, `fixtures/packs/example.json` (all new), `catalog/load.ts`, `lookup.ts`, `list.ts`, `ttc.json` | AC-2, AC-3, AC-5, AC-11, AC-17, AC-18, AC-21 |
| T3 | `catalog/lookup.ts`, `list.ts`, `tools/src/tools.ts`, `docs/ocsf-aws-mapping.md`, four stored results | AC-7 to AC-10, AC-15, AC-19, AC-20 |
| T4 | `catalog/README.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `workflow/README.md` | AC-1, AC-16 |

There is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

On 2026-12-29, on macOS with Node 24.15.0.

- **All tests:** 3,104 passed in 92 files, run as three shards of `npm test`.
- **Without a network:** the build and all tests also passed in a sandbox that refuses every connection except to this computer. `curl` and Node were refused there before the run. A first run does not count: its sandbox let connections through.
- **After T2, with the links moved:** `npm run reference:update` changed no stored result.
- **After T3:** only `technique-id.json` and `tactic-id.json` of `catalog_lookup` changed, in both bundles. All 22 changed lines are added `extension` lines.
- **Not changed:** the answer keys, the samples, the prompt, `workflow/guidance/`, `attack.json`, `score.test.ts`, `neutral-tools.test.ts` and `unchanged-behaviour.test.ts`. The testing phase later added criteria to the names of tests in `score.test.ts` and `unchanged-behaviour.test.ts`, and changed no check in them.

## Differences from the design

None changes a criterion.

- **`LoadedCatalog` also has `packs`,** by file name. The summary of `catalog:list` counts from it.
- **`cloudtrailEvents` also appears for a technique without an AWS entry when a pack links a CloudTrail event to it.** The design names only techniques with an AWS entry. Without this, such a link would work by event but be missing by ID. No link of today is affected.

## What to know when reviewing

- **The reasons need a person's or reviewer's eye.** The tests see only that each is there and is not repeated. AC-6 limits what they may claim: compare them with `description` and `detection` in `ttc.json`. Some rest on what the call is documented to do and not on the TTC's text, such as `s3:PutBucketVersioning`, `ec2:ModifyInstanceAttribute` and `ec2:StopInstances`.
- **Where a link fits only indirectly, the reason says so,** as for `rds:DeleteDBParameterGroup`, `ec2:DeleteSubnet` and `account:GetRegionOptStatus`. Correcting links is out of scope.
- **`before-compact-results.test.ts` takes the `extension` line out** before it compares the answer for `T1496.A007`, as designed. The rest of that answer is still compared with the old digest.
- **`metadata.counts.withCloudtrailEvents` stays in `ttc.json`,** although no code reads it. `catalog/README.md` explains it.

## Not checked yet

- **Linux, and Node 22.** "Build and test" on the pull request will show it.
- **The Docker image was not built.** Its `COPY catalog` lines include `catalog/packs/`.

## Cross-check

`aidlc cross-check` before the first task: no gaps found between `requirements.md`, `tasks.md` and `design.md`.
