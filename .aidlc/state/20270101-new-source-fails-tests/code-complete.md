# Code complete: let a new source be added without failing tests about older changes

Registering a made-up source now fails nine tests in three files, and each asks for something its author has to update. Before, 27 tests in eight files failed. `docs/adding-a-source.md` lists the three files, and a new test compares that list with the test files that name the list of sources or import its registration.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `evaluation/__tests__/before-bundle-manifest.test.ts`, `evaluation/README.md` | AC-1, AC-7, AC-8 |
| T2 | `guidance-for-sources`, `list-sources`, `hide-answers`, `manifest-loading` and `filter-values` (all `.test.ts` in `tools/src/__tests__/`) | AC-2, AC-4, AC-5, AC-7, AC-9 |
| T3 | `docs/adding-a-source.md`, `docs/ocsf-okta-mapping.md`, `README.md`, the comment in `tools/src/backends/sources.ts` | AC-3, AC-7 |
| T4 | `tools/src/__tests__/new-source.test.ts` | AC-3, AC-4, AC-5, AC-6 |
| T5 | the records below, and a correction to `new-source.test.ts` | AC-2, AC-4, AC-6 to AC-10 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

**`aidlc cross-check`** before the first task: no gaps between `requirements.md`, `tasks.md` and `design.md`.

## Every test with the made-up source (AC-4, AC-5, AC-6)

`examplelog` was registered in copies outside the repository, and all 120 test files were run.

| Copy | Tests that fail | Type check |
|---|---|---|
| Registered only | 9: `reference-results` 7, `bundle-manifest-docs` 1, `scope-docs` 1 | Passes |
| The three steps done too | None | Passes |

The two copies differ only in `README.md`, `docs/bundle-manifest.md` and the two files `list_sources/all.json`.

**This run found a fault in the new test.** In its first version, `new-source.test.ts` failed too when a source was really registered, because its second copy did the steps only for its own made-up source. That broke AC-4. It now does them for every source that lacks them. The numbers above are from after the correction. In the first run, three more files failed because the copies had no `.git` and no `.claude`. With both there, they pass.

## The list and the tests are compared (AC-3)

In copies of the repository, the table in `docs/adding-a-source.md` was made wrong:

| Table | Result of `new-source.test.ts` |
|---|---|
| The row of `scope-docs.test.ts` is missing | 1 test fails |
| A row for `list-sources.test.ts` is added | 1 test fails |

## The changed tests still find their faults (AC-8, AC-9)

Each fault was put into the code in a copy, and the six changed test files were run. Without a fault, all of them pass. The table gives the number of failed tests.

| Fault | before-bundle-manifest | guidance-for-sources | list-sources | hide-answers | manifest-loading |
|---|---|---|---|---|---|
| `list_sources` leaves out `cloudTrail` | 3 | 9 | 17 | 2 | 5 |
| … `findings` | 3 | 7 | 14 | 2 | 6 |
| … `dns` | 3 | 8 | 16 | 2 | 15 |
| … `flowLogs` | 3 | 7 | 14 | 2 | 6 |
| … `s3Access` | 3 | 8 | 15 | 2 | 4 |
| … `accountState` | 3 | 7 | 17 | 2 | 6 |
| … `ocsf` | 0 | 5 | 11 | 2 | 1 |
| … `okta` | 0 | 5 | 11 | 2 | 2 |
| `list_sources` has `dns` twice | 3 | 5 | 8 | 2 | 1 |
| `list_sources` has `okta` twice | 0 | 5 | 9 | 2 | 1 |
| The number of events of each log is one too high | 3 | 0 | 15 | 0 | 4 |
| An absent source is given as `empty` | 0 | 0 | 15 | 0 | 11 |
| An absent `okta` is given as `failed` | 0 | 0 | 8 | 0 | 1 |
| The AWS guidance names `okta` too | 0 | 1 | 0 | 0 | 0 |
| The AWS guidance no longer names `dns` | 3 | 7 | 0 | 0 | 0 |
| A secret in the reason of `cloudTrail` is shown | 0 | 0 | 0 | 1 | 0 |
| A secret in the reason of `ocsf` is shown | 0 | 0 | 0 | 1 | 0 |
| The listed file of `okta` is not loaded | 0 | 0 | 0 | 0 | 1 |
| … of `dns` | 0 | 0 | 0 | 0 | 12 |
| … of `accountState` | 0 | 0 | 0 | 0 | 5 |
| A source that the backend does not provide is asked about | 0 | 0 | 1 | 0 | 0 |
| The text of an error is passed on | 0 | 0 | 0 | 1 | 0 |

- All but the last two were repeated with `examplelog` registered, with the same numbers.
- `filter-values.test.ts` changed only in a type. It fails (1 test) when the caller of an S3 request is lost.
- The design found that no changed file noticed when the AWS guidance named `okta`. `guidance-for-sources.test.ts` now does.

## What did not change (AC-10)

Compared with `9e0a5c2`, where the branch started, `git diff` is empty for `evidence/`, `evaluation/reference-results/`, `evaluation/before-*`, `catalog/`, `workflow/`, `adapters/` and `bin/`. In the code of the server, one line of a comment in `tools/src/backends/sources.ts` was added.

## The documents and comments (AC-7)

The changed documents and comments were read in full. A search for the old wording found it only in the table of what Okta had to change, which stays as a record.

## Running time

| Run | Time | Processor time |
|---|---|---|
| `npm test`, three times | 37, 35 and 35 seconds | 230, 218 and 216 seconds |
| `npm test` after the correction | 81 seconds | 252 seconds |
| `new-source.test.ts` alone | 38 and 42 seconds | 122 seconds (first run) |

All are far below the limit of seven minutes. They are longer than in the design (21 seconds for `npm test` without the new test). The machine was busy with other work at the time, so these times do not show how much of that the new test causes.

## Differences from the design

- **The steps are done for every source that lacks them**, not only for the made-up one. See entry 9 in `unattended-stops.md`.
- **All programs in the new test together may take four minutes.** The design names only the five minutes for the whole setup.

## Changed in review

See `code-review.md` for the findings.

- **Docker image (F2):** the new test stopped the image from building. It now loads `vitest.config.ts` by its path, and `docker-build.test.ts` finds such an import.
- **Copies (F1):** only files that git has, or new ones that it does not ignore. Under `evidence/`, only those that git has.
- **Sources of AWS (F3):** the sources that the bundles hold have a list of their own, so adding a source of AWS does not change the old digest.
- **Chosen test files (F4):** 44 in place of 40.
- **Programs that hang (F5):** all programs share one limit of four minutes, and the output of a stopped one is shown.
- **Less work at a time (F11):** the inner test runs have one worker each and a low priority, because two workers probably made tests of processor time fail. `test-results.md` has the runs.
- **Text (F10, F12, F13):** the document says that new files under `evidence/` have to be added to git, and two knowledge entries allow a longer limit.

## Checks

- **Full suite:** 4,651 tests passed in 120 files, on macOS with Node.js 24, before the review. After it, 4,652 in 121 files.
- **Build and type check:** pass.

## Not checked

- **The runner of GitHub.** Linux with Node.js 22 was run in Docker later, see `test-results.md`. "Build and test" on the pull request will show how long the new test takes on GitHub.

## Noticed and not changed

`evaluation/README.md` says to run `npm run reference:update` only after a change to a tool's behaviour, the evidence, the catalog or the query list. It does not name a new source, for which `docs/adding-a-source.md` asks for that command. No criterion covers this sentence. The review phase corrected it.
