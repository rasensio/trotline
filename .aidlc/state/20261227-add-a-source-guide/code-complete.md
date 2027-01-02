# Code complete: a guide for adding a source

`docs/adding-a-source.md` takes a person who did not build the project from a log of their product to a source that the tools can search. An example source, AcmeDocs, was built with it. Tests follow the guide in a temporary copy, so a wrong line in it makes them fail.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `docs/adding-a-source.md`, `tools/src/__tests__/source-guide.ts`, `adding-a-source-guide.test.ts` | AC-1, AC-2, AC-4, AC-5, AC-6 |
| T2 | fixes in the guide, `product-description.md`, `trial-record.md` | AC-4, AC-9 |
| T3 | `tools/src/__tests__/fixtures/acme-docs/`, `adding-a-source-example.test.ts`, `registered-example.ts`, `tsconfig.json`, `vitest.config.ts`, `time-limits.ts` | AC-5, AC-8, AC-10, AC-11, AC-13 |
| T4 | links in `CONTRIBUTING.md`, `README.md`, `catalog/README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-okta-mapping.md` and a comment in `tools/src/backends/sources.ts` | AC-7 |
| T5 | this record, one more row under "If something fails" in the guide, and the steps of entry 5 in `unattended-stops.md` | AC-3, AC-12, AC-13, AC-14 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks. The agents of T2 only tried the guide.

**`aidlc cross-check`** before the first task: no gaps between `requirements.md`, `tasks.md` and `design.md`.

**Merged first:** `main` at `710c12d`, see entry 9 in `unattended-stops.md`. `main` has one newer commit, `dad9d9b`. It changes only files in `.aidlc/`, so it was not merged.

## The commands of the guide in a fresh clone (AC-3)

For `test-results.md`. Run on 2027-01-01 on macOS with Node.js 24. The branch is not on GitHub yet, so it was cloned from this computer. `git ls-remote` with the address in the guide works. A script wrote the files and lines of the guide, with the placeholders replaced by the names of the guide's example, `exampleWiki`.

| Step | Command | Result |
|---|---|---|
| Before you start | `npm install`, `npm run build`, `npm test` in an unchanged clone | Exit 0. 124 files, 4,869 tests passed |
| 2 | `node -e …`, which checks each line | Line 6 is `NOT VALID`, as intended, and the others are `valid` |
| 3 | `npm run build` | Exit 0 |
| 5 | `npm run build`, `SEC_BUNDLE=… npm start` | Exit 0, and the server prints `ready` |
| 6 | `npm run build`, `npm run catalog:list` alone, with `--event` and with `--id` | Exit 0. `--event session.start` names T1078.004 |
| 8 | `npm test -- tools/src/__tests__/example-wiki.test.ts` | 7 tests passed |
| 9 | `npm run reference:update` | Exit 0. Only the two files `list_sources/all.json` differ, by 4 lines each |
| 9 | `npm run build`, `npm test` | Exit 0. 125 files, 4,879 tests passed |

- **The first run failed,** because the script had left the placeholder `mySource` in place. `npm test` then ended with 5 failed tests in 2 files, such as `Duplicate identifier 'MY_SOURCE'`: the tests add the source of the guide to a copy under that name. The guide says to replace every placeholder. It now also explains this message.
- **Step 9 was done only as far as tests ask for it.** The script did not make the edits in documents that no test checks, or write the document of step 7.

## The list of shared tests (AC-4)

With AcmeDocs registered in a copy and step 9 left out, exactly the three files in the guide fail (9 tests), and 121 files pass.

## The four techniques that the guide says not to link

Each was linked in a copy. T1098.001 and T1496.A007 each change two stored answers. T1078 and T1136.003 change none of those, but each fails one test in `before-bundle-manifest.test.ts`. The more general T1136 fails no test under `evaluation/`.

## Planted faults

Each fault was put into the guide or the example, and the new tests were run. Without a fault, all 31 pass.

| Fault | Failed tests |
|---|---|
| Wrong line for `types.ts` | 2 |
| Wrong line for `sources.ts` | 2 |
| Error in a code skeleton | 1 |
| Wrong line for `packs.ts` | 1 |
| A path that does not exist | 3, and 2 skipped |
| A reason in the example quotes the record | 1 |
| The example returns an invalid event | 1 |
| The example uses the network | 2 |
| The `Normalizer` interface changes | 1 |
| A record of the example changes | 1. A first version of this fault was not noticed, and was replaced |

## What did not change (AC-13, AC-14)

Compared with `origin/main`, outside the tests, `git diff` is empty for `evaluation/`, `evidence/`, `workflow/`, `adapters/`, `bin/`, `third_party/`, `demo/`, `package.json`, `package-lock.json` and `Dockerfile`. In `tools/src/` only a comment in `backends/sources.ts` differs, and in `catalog/` only `README.md`. `tsconfig.json` and `vitest.config.ts` leave out the folder of the example.

**Without a network:** `npm run build` and `npm test` ran in a sandbox of macOS that refuses every connection except to this computer. Both pass: 124 files, 4,869 tests, 50 seconds.

## The trial by a person (AC-12)

Entry 5 in `unattended-stops.md` was compared with the finished guide. Three things were corrected: the person leaves out `git clone` and `cd`, because they have the project already, gives the product its own name, and goes on without the approval of a maintainer in step 9. Nobody has done this trial yet.

## Differences from the design

Entries 9 to 12 in `unattended-stops.md`: the merge of `main`, the shorter list of shared files, what the copies for the trial held, and the guide's own test, which runs too.

## Not checked

- **Linux, and Node.js 22.** The guide names both. Only macOS with Node.js 24 was tried.
- **The last two fixes of the trial,** one sentence each, and the new row under "If something fails" were not tried by another agent.

## Changed in review

`main` at `de3dad6` was merged after testing, see entries 15 and 16 in `unattended-stops.md`. The guide then got a fifth line to add, for `SERVICES` in `catalog/load.ts`, and a fifth document in step 9, `workflow/README.md`. One test of the Okta pack was corrected.

The review then changed more, and `code-review.md` lists each finding. In the guide: the three words Agent, Tool and Analyst, the activities, the rule for `readOnly`, the check of step 4, the link texts, and the lookup test of step 8. In the tests: a file of the guide cannot be outside the project, a stopped program reports its output, and another source in the copy has events of the same name.
