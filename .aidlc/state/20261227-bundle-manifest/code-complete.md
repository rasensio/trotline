# Code complete: a manifest for bundles, and OCSF files

A bundle can now have a `bundle-manifest.json` that lists its files, and files with OCSF 1.10.0 events load without code for the product that wrote them. All 3,476 tests pass. The three bundles under `evidence/` are unchanged and give the same answers, except for the new entry `ocsf` in `list_sources`.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `evaluation/before-bundle-manifest/`, `before-bundle-manifest.test.ts`: the answers from before | AC-23 |
| T2 | `backends/records.ts`, `backends/sources.ts`, taken out of the AWS code | AC-23, AC-24 |
| T3 | `bundle-manifest.ts` | AC-1, AC-4, AC-5 |
| T4 | `backends/local-bundle.ts`: several files for each source | AC-2, AC-6, AC-7, AC-18 |
| T5 | Scope from the manifest | AC-8 to AC-11 |
| T6 | `ocsf/events.ts` | AC-12, AC-14 to AC-17 |
| T7 | `backends/ocsf-shape.ts`, the source `ocsf`, `notLoaded` | AC-3, AC-12 to AC-14, AC-17, AC-19, AC-23 |
| T8 | Several sources in the four tools for one kind of record | AC-13, AC-24 |
| T9 | Tests of safety and isolation | AC-18, AC-24 to AC-26 |
| T10 | `adapters/claude-code/start.sh` | AC-20, AC-21 |
| T11 | `docs/bundle-manifest.md`, the prompt, README and other documents | AC-22 |
| T12 | `npm run benchmark -- --ocsf`, results in `docs/ARCHITECTURE.md` | AC-23, AC-26 |

Paths without a folder are under `tools/src/`.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

- **Without a network (AC-26):** `npm run build` and `npm test` pass on macOS with outgoing connections blocked. No test names this criterion.
- **Nothing else changed (AC-23):** no file under `evidence/`, and neither `package.json` nor `package-lock.json`.
- **500,000 events, one run each, with other work on the machine:**

| Bundle | Loading (target: under 60 s) | Slowest search (target: under 2 s) |
|---|---|---|
| Fixed files | 8.9 s | 0.50 s |
| One OCSF file, 773 MB | 11.4 s | 0.29 s |

## Differences from the design

Entries 11 to 14 in `unattended-stops.md` give the reasons:

- `errorCode` is a gap, and not null, when an OCSF event does not say whether it failed.
- `SourceFormat` has one table by kind of event, and `check` returns the reason for a refusal.
- Links are followed one by one, so that a link out of the bundle to nothing is refused too.
- `get_original` names files that could not be loaded when it does not find an ID.

## What to know when reviewing

- **The agent's instructions changed.** The system prompt has five new rules and the timeline format has one. They are SG-190 to SG-195 in `docs/workflow-safeguards.md`. No test shows that a model follows them.
- **Existing tests were changed.** Most changes add the source `ocsf` or a method that stand-in backends now need. These are more than that:
  - `list-sources-docs.test.ts`: the sentence about four tools, see entry 14.
  - `guides.test.ts` and `workflow-safeguards.test.ts`: they allow the new rules.
  - `describe-source.test.ts`: the backend is made before the folder is locked, because a folder that cannot be searched now stops the start.
- **Two stored results changed:** the `list_sources` answers of the sample and the demo got the entry `ocsf`, state `absent`.
- **The first place that is there counts,** also when its value cannot be read. The field is then `not readable`, although a later place could have a value.

## Known limits

- A manifest can list 500 files. If many are missing or have a stated scope, `list_sources` names each one, and its answer can become too long for Claude Code. This was not measured.
- OCSF events are not checked against the full schema, as agreed. `docs/bundle-manifest.md` says so.
- The OCSF files in the tests are invented. No export of a real product was tried.

## Not checked yet

- **Linux with Node 22.** Only macOS with Node 24.15.0 was used.
- **Together with `main`.** `main` has moved on since this branch began. Git finds no conflict between the two, but they were not tested together.

## Cross-check

`aidlc cross-check` found no gaps, before the first task and after the last one.

## Dead code

None found that was there before.
