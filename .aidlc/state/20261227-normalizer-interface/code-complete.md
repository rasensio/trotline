# Code complete: normalizer interface, tried on Okta events

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `tools/src/normalizer.ts`, `tools/src/__tests__/normalizer.test.ts` (new) | AC-1 to AC-3, AC-5 to AC-8 |
| T2 | `tools/src/__tests__/imports.ts`, `normalizer-neutral.test.ts` (new); `ocsf-isolation.test.ts` (its helper moved out; the testing phase then added the Okta fixture folder to one pattern and a criterion to its title) | AC-4, AC-16 |
| T3 | `tools/src/__tests__/fixtures/okta-system-log/`, `okta-fixtures.test.ts` (new) | AC-9, AC-10 |
| T4 | `tools/src/__tests__/okta/normalizer.ts`, `okta-normalizer.test.ts` (new) | AC-11 to AC-14 |
| T5 | No files; the checks below | AC-15, AC-16 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `.aidlc/config.yaml` does not set `task_agents`. No separate agent reviewed the tasks.

**The interface did not change after the Okta converter was started.** Its types are the ones in `design.md`.

## What was checked

- **macOS, Node 24:** build and all 566 tests pass.
- **Linux, Node 22.24.0, clean container from the committed code:** `npm ci`, build and all 566 tests pass.
- **Unchanged (AC-15, AC-16):** `evaluation/reference-results/`, `evidence/`, `package.json`, `package-lock.json`, the backend, the tools and the server entry are the same as on `main`. Under `evaluation/`, only a test title changed, in the testing phase.
- **The checks can fail:** 32 deliberate breakages, one at a time in a copy outside the repository. All 32 are caught.

| Broken on purpose | Count |
|---|---|
| The interface and `normalizeRecord` | 6 |
| Vendor names added | 3 |
| Fixtures: real addresses or domain, a secret's field name, missing records | 6 |
| The Okta converter: meaning, missing fields, time, reasons, a cast | 15 |
| The server loads the trial; a new dependency | 2 |

The first round missed one: the test that the converter reads own fields only passed without that check. The test was rewritten and now fails as it should.

## Details the design left open

- A normalizer that returns the scope `"unknown"` does not hide the scope from the context. See entry 9 in `unattended-stops.md`.
- An IPv6 address with a zone, such as `fe80::1%eth0`, is listed as missing. The zone is free text, and OCSF would accept any text there.
- A date that does not exist, such as 30 February, is no usable time. `Date.parse` alone turns it into 2 March.
- `vpc` is not on the list of vendor names, because OCSF has its own field `vpc_uid`.

## Cross-check

`aidlc cross-check` found no gaps between `requirements.md`, `design.md` and `tasks.md`.

## Notes for testing and review

- AC-8 has no test. It is checked by reading `tools/src/normalizer.ts` against "Rules the file states" in `design.md`.
- The Linux check needs an image with `git`. In `node:22-bookworm-slim`, four existing tests of the OCSF update command fail because `git` is not there.
- `main` has moved on since this branch started, with changes to `guides.test.ts` and a new `guidance.test.ts`. This branch was not tested together with them.
