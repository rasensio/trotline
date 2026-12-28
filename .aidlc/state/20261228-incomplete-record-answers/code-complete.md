# Code complete: today's answers for incomplete AWS records

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `tools/src/__tests__/fixtures/incomplete-bundle/` (new, five files), `tools/src/__tests__/incomplete-records.test.ts` (new): the note at its top and the tests of the fixture | AC-1, AC-2 |
| T2 | The same test file: CloudTrail events | AC-3 to AC-7, AC-9, AC-13 |
| T3 | The same test file: flow, S3 access and DNS logs, and findings | AC-8 to AC-13 |
| T4 | None. Build, all tests and the comparison with `main` | AC-14 |

The test file has 69 tests. Every answer in the "Today's answers" tables of `design.md` is in it, and each matched the current code without a correction.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`. No separate agent reviewed the tasks.

## What was checked

- **Build and tests:** `npm run build` and `npm test` pass on macOS with Node 24.15.0: 19 test files, 521 tests. They include the comparison with the stored reference results.
- **Only the new files differ (AC-14):** outside `.aidlc/`, `git diff main...HEAD` lists the five fixture files and the test file, and nothing else.

## Not checked yet

- **That the tests can fail.** They describe code that already exists, so they passed on their first run. The testing phase breaks each fallback on purpose, as `design.md` lists.
- **Linux with Node 22.** The tests ran on macOS only.

## For the reviewer

- **Gaps are compared with the first record of each file,** which is a complete one. The failed sign-in is also compared with `complete-failed-change`, because only a failed event has an error code to miss.
- **The domain check lists everything that is written like a domain name.** That includes `report.csv` and the two S3 operation names, so a new name of that form in the fixture fails the test until it is added there.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
