# Code complete: suggest mapping pack entries from Sigma rules

`npm run catalog:suggest` reads local Sigma rules and writes suggested links for AWS CloudTrail events to a new file. Each keeps its rule, author and licence and has `reviewed: false`. No lookup uses such a link until a person sets the mark to `true`. `npm test` refuses Sigma content in `catalog/` without a licence, a reason after its review, or its notice.

**One decision is open:** whether to accept the package `yaml` (ADR-0001, `design-questions.md`). The command is built with it, and the pull request waits for the answer.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `catalog/load.ts`, `catalog/types.ts`, `mapping-packs-review.test.ts` and `fixtures/packs/sigma-review.json` (new) | AC-18, AC-19, AC-25, AC-26 |
| T2 | `check-packs.ts`, `mapping-packs.test.ts`, one sentence in `catalog/README.md` | AC-20, AC-22, AC-23 |
| T3 | `catalog/sigma-rule.ts`, `sigma-rule.test.ts` (new) | AC-4, AC-5, AC-8, AC-10 |
| T4 | `catalog/sigma-files.ts`, `sigma-files.test.ts` (new), `package.json`, `package-lock.json` | AC-13, AC-15, AC-27 |
| T5 | `catalog/suggest.ts`, `sigma-suggest.test.ts`, `fixtures/sigma/` (new) | AC-1 to AC-3, AC-6, AC-7, AC-9, AC-11, AC-12, AC-14, AC-16, AC-17 |
| T6 | `catalog/README.md`, `README.md`, `docs/ARCHITECTURE.md` | AC-1, AC-21, AC-22, AC-24 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

On 2026-12-29, on macOS with Node 24.15.0.

- **All tests:** 3,261 passed in 97 files, run as three shards of `npm test` at the same time. They ran after each task.
- **Without a network:** the build and all tests also passed in a sandbox that refuses every connection except to this computer. `curl` and Node were refused there before the run. A first run does not count: its sandbox let connections through.
- **Stored reference results:** `npm run reference:update` changed none, after T1 and at the end.
- **The new package:** `package-lock.json` has only `yaml` 2.9.1 more, and no other version moved. `npm audit` reports nothing.
- **Public rules:** the command read the 58 AWS rules of SigmaHQ at `7e5653f`: 106 suggestions, 13 rules skipped, 4 links already there. Some results were compared with the text of their rules, and they agreed. The rules were only in a temporary folder. None is in the repository.

## Differences from the design

None changes a criterion.

- **Repeated keys are found by our own check.** The design measured at most half a second for a file of 256 KB. A file with 32,000 keys took the parser 12.7 seconds, because it compares each key with all others. `sigma-files.ts` turns that check off and makes its own, and the file then takes less than a second. Of the hostile files of 256 KB that were tried in review, the slowest took less than 2 seconds. It has thousands of anchors and aliases.
- **More limits against hostile rules:** 1,000 words in the conditions of a rule, 1,000 events, 1,000 links, and 1,000 characters for a text such as the author. Review added three: a limit for the work on one rule, because a rule of 21 KB could use all memory, 100 techniques for a rule, and 20 MB for the written file, because three files of 256 KB could stop the command. A rule above any of them is listed as skipped.
- **The parser's option `resolveKnownTags` is off.** With the `failsafe` schema alone, `!!binary` and `!!set` still made objects.
- **A condition that names a missing part** is listed under the skipped rules, with the reason "not a Sigma rule". The design has it as a fault of the file.
- **Messages of the pack check name the path in `catalog/`,** such as `packs/aws-sigma.json`, because the tests already call packs so.
- **An author that is a list of names** is kept as one text, so that no author is lost.
- **An existing test changed:** `unchanged-behaviour.test.ts` holds the list of development packages, and now has `yaml` in it. The design says that existing tests stay as they are. In review, `catalog-lookup.test.ts` and `before-neutral-names.test.ts` were fixed to the AWS pack, because they compare with old answers and would fail for every added pack.

## What to know when reviewing

- **Most suggestions from the public rules look poor,** as the roadmap item expected. Examples are `eks:CreateCluster` for data destruction and `ec2:CreateInstanceExportTask` for data from a local system.
- **`1 of them` leaves out names that start with `_`,** as Sigma does.
- **The pack check knows only the Detection Rule License 1.1.** `catalog/README.md` says that rules under another licence need a change of the check.

## Not checked yet

- **Linux, and Node 22.** "Build and test" on the pull request will show it. One test uses `mkfifo`, which Linux has.
- **The Docker image was not built.** `npm prune --omit=dev` should remove `yaml` from it. The compiled command stays in the image and cannot run there.

## Cross-check

`aidlc cross-check` before the first task: no gaps found between `requirements.md`, `tasks.md` and `design.md`.
