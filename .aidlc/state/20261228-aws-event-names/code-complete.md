# Code complete: check AWS events against the official OCSF names

## What was built

All files are in `tools/src/__tests__/`.

| Task | Files | Criteria |
|---|---|---|
| T1 | `aws-convert.ts` (returns `names`, soft schema check), and the eight complete records in the five `aws-*.test.ts` files of the sources | AC-1, AC-3, AC-4 |
| T2 | `aws-cloudtrail.test.ts`: activities, statuses, a new table of 16 IAM calls, the comment at the top | AC-2, AC-3 |
| T3 | `aws-guardduty.test.ts`, `aws-dns.test.ts`, `aws-flow-logs.test.ts`, `aws-s3-access.test.ts`: the other numbers | AC-2, AC-3 |
| T4 | No file: the checks below | AC-5, AC-6 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`. No separate agent reviewed the tasks.

## What was checked

- **Build and tests:** `npm run build` and `npm test` pass on macOS with Node 24.15.0: 31 test files, 1,020 tests. Before the change there were 1,004. The 16 new ones are the table of IAM calls.
- **No wrong number turned up.** Every name written in the tests matches the schema copy, with the normalizers unchanged.
- **Nothing else changed.** `git diff main` shows no difference in `tools/src/aws/`, `docs/`, `evaluation/`, `third_party/` or the package files.

## Not checked yet

- **That a wrong number fails (AC-4), and that every number in the table is compared (AC-2).** The design phase tried both in a temporary copy. They were not repeated on this code; the testing phase does that.
- **Linux with Node 22.** The tests ran on macOS only.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
