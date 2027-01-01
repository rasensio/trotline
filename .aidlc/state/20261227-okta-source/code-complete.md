# Code complete: Okta System Log as a source

The server loads exports of the Okta System Log that a manifest names, returns them from the same tools as AWS logs, and links 21 of the 44 converted event types to ATT&CK techniques.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `tools/src/okta/event-types.ts`, `tools/src/okta/system-log.ts`, 39 more records in `fixtures/okta-system-log/events.jsonl` | AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-19 |
| T2 | `tools/src/backends/okta-shape.ts`, the registration in `types.ts` and `sources.ts`, the shared tests and documents that had to change | AC-7, AC-8, AC-17, AC-18, AC-20 |
| T3 | `tools/src/__tests__/okta-source.test.ts` | AC-7, AC-8, AC-9, AC-10, AC-11 |
| T4 | `docs/ocsf-okta-mapping.md`, `okta-mapping.test.ts` | AC-15, AC-16, AC-17 |
| T5 | `catalog/packs/okta.json`, `catalog/packs.ts`, `okta-pack.test.ts` | AC-12, AC-13, AC-14, AC-20 |
| T6 | `docs/ARCHITECTURE.md`, `README.md` | AC-16, AC-17 |
| T7 | the record below | AC-17, AC-18, AC-20, AC-21, AC-22 |

The trial converter in `tools/src/__tests__/okta/` was removed, as the design says: the real one takes its place.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## The changed shared tests still find their faults (AC-21)

Each fault was put into its own copy outside the repository. Without a fault, all 401 tests of these files passed.

| Fault in the copy | Test file that failed | Tests that failed |
|---|---|---|
| The first time in `list_sources` is the last one | `before-bundle-manifest.test.ts` | 3 |
| The same | `reference-results.test.ts`, which reads the stored answers | 7 |
| An absent source is called empty | `list-sources.test.ts` | 15 |
| A backend is asked about a source that it does not have | `list-sources.test.ts` | 1 |
| One source that failed makes the others fail | `list-sources.test.ts` | 6 |
| The AWS advice does not name `s3Access` | `guidance-for-sources.test.ts` | 3 |
| A stored answer calls a source empty | `guidance-for-sources.test.ts` | 1 |
| Secrets are not hidden | `hide-answers.test.ts` | 17 |
| The text of an error is passed on | `hide-answers.test.ts` | 1 |
| The caller of an S3 request is lost | `filter-values.test.ts` | 1 |
| The manifest's `s3Access` files are not loaded | `manifest-loading.test.ts` | 2 |
| The manifest's `okta` files are not loaded | `manifest-loading.test.ts` | 1 |
| An unknown source is accepted | `bundle-manifest.test.ts` | 3 |
| The same | `bundle-manifest-docs.test.ts` | 1 |
| The same | `start-server.test.ts` | 1 |

**A ninth source** was also added in a copy. 25 tests failed, in `before-bundle-manifest`, `reference-results`, `list-sources`, `guidance-for-sources`, `hide-answers` and `manifest-loading`. The type check failed for `list-sources` and `filter-values`. So the next source is looked at too.

**AWS advice for an Okta file** is not found by `guidance-for-sources.test.ts`, because that file leaves `okta` out. `okta-source.test.ts` finds it. The same was already true of `ocsf`, which `ocsf-source.test.ts` covers.

## What did not change (AC-18, AC-20)

Compared with `0d43caa`, where the work started, `git diff` is empty for:

- `evidence/`, `package.json` and `package-lock.json`
- `tools/src/tools.ts` and `tools/src/list-sources.ts` (tools, arguments, descriptions and answer fields)
- `tools/src/normalizer.ts`, `tools/src/ocsf/`, `tools/src/aws/` and `tools/src/guidance.ts`
- `workflow/` and `adapters/` (the prompts), `catalog/attack.json` and `catalog/packs/aws.json`
- the frozen answers in `evaluation/before-*`

Two stored answers changed, both of `list_sources`: each has one more entry, `okta` with the state `absent`. A person had to approve them before the merge, and Rodrigo Asensio did on 2027-01-01 (`unattended-stops.md`, entry 6).

## Design faults (AC-17)

The 16 files in the list of `docs/ocsf-okta-mapping.md` are exactly the files that the branch changed outside `.aidlc/`, the files of Okta and the three registrations. The review added `catalog/README.md` and `evaluation/README.md` (code-review F5, F14).

## Differences from the design

- **The table of event types** has the class and activity numbers in each row, not the form in the design. See entry 9 in `unattended-stops.md`.
- **`is_mfa` is not listed as missing.** The trial converter did that. The list of expected fields in the design does not have it. See entry 10.

## Checks

- **Full suite:** 4,206 tests passed in 117 files, on macOS. Before this phase there were 4,027.
- **Build:** passes.
- **`aidlc cross-check`** before the first task: no gaps between `requirements.md`, `tasks.md` and `design.md`.

## Not checked

- **A real export.** All records are made up, from Okta's published description. No Okta organization was used.
- **Linux.** Only macOS was used. "Build and test" on the pull request will show it.

## Dead code

None found that was there before.
