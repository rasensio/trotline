# Code complete: official names for OCSF numbers

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `tools/src/__tests__/ocsf/build-schema.ts`, `ocsf-schema.test.ts` | AC-1, AC-2, AC-4 |
| T2 | `third_party/ocsf/schema.json` (written by the update command), `third_party/ocsf/README.md`, `NOTICE`, `ocsf-schema.test.ts`, `ocsf-isolation.test.ts` | AC-1, AC-2, AC-3, AC-5, AC-10 |
| T3 | `tools/src/__tests__/ocsf/names.ts` (new), `ocsf-names.test.ts` (new) | AC-7, AC-8 |
| T4 | `okta-normalizer.test.ts` | AC-6, AC-7, AC-8 |
| T5 | no file; the checks below | AC-3, AC-9, AC-10, AC-11 |

The test files are in `tools/src/__tests__/`. The change follows `design.md`; nothing was left out or added.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## What was checked

On macOS with Node 24.15.0:

- **Build and tests:** `npm run clean`, a build and `npm test` pass: 24 test files, 747 tests. Before the change there were 23 files and 716 tests.
- **Rebuild:** after `npm run clean`, `npm run ocsf:update` on a fresh clone at the pinned commit leaves no difference in `git status` (AC-3).
- **Only names were added:** the new `schema.json` with `names` taken out equals the old one, including the order. 1,869 of 1,915 allowed values have a name. The other 46 are all in `observable.type_id`. The file is 401 KB; it was 336 KB.
- **No difference from `main`:** `types.ts`, the validator, the type generator, and the code of the server, the catalog and the evaluation (AC-9, AC-10, AC-11).

**Numbers changed on purpose,** in a temporary copy, in the converter and in the expected events together. The unchanged copy passes all 67 tests of the Okta file.

| Change | Tests that fail |
|---|---|
| Lock: activity 6 to 7, and its type number | 3, showing `Lock` expected and `Unlock` received |
| Lock: activity 6 to 7, type number forgotten | 4; the three conversion tests still show both names |
| Lock: class 3007 to 3008, and its type number | 4; the conversion tests show `User Management` and `Role Management` |
| Severity of `INFO` and `DEBUG`: 1 to 2 | 16 |
| Status of `SUCCESS`: 1 to 2 | 17 |
| Factor `OTP`: 7 to 8 | 1 |

The messages were read for the three lock changes only. For the others, only the number of failed tests was read.

## Not checked yet

- **Linux with Node 22.** The tests ran on macOS only.
- **The messages for a changed severity, status and factor type,** and a changed activity of a sign-in, sign-out or factor check.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
