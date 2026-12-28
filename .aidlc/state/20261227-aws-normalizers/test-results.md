# Test results: AWS evidence on OCSF

All tests pass, and no fault in the code was found. Testing found two gaps in the tests, now closed, and three statements in the mapping document that were not exact, now corrected.

## Results

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24 | 962 passed (959 before this phase) |
| Build and tests, Linux, Node 22.24.0, clean container from commit `fbf8331` | 961 passed, 1 skipped. The skipped test in `start-server.test.ts` runs on macOS only and is older than this branch |
| `npm audit` | 0 vulnerabilities; no package was added |
| Scorer (AC-13) | `sample-incident-good.md` passes (100), `sample-incident-weak.md` fails (23) |
| `evidence/`, `evaluation/`, `incomplete-records.test.ts`, package files, `normalizer.ts`, `tools/src/ocsf/`, `third_party/` | unchanged since the branch left `main` |

## Tests added

In `tools/src/__tests__/aws-answers.test.ts`:

- The account that recorded an event is named before the account of the caller (AC-8, AC-14).
- An error code of `0` or `false` is found by `errorsOnly` (AC-9).
- A finding with an empty or unreadable lower-case value uses the usual name (AC-9).

## Can the tests fail?

The code was broken on purpose 81 times, one change at a time, in a temporary copy: conversion rules, every filter, all five grouping modes, each sort order, the limits, the way back to the AWS shape and the loader.

- 77 breakages made a test of behaviour fail.
- **Two real gaps.** No test noticed when the account of the caller replaced the recording account, or when empty text counted as a value. The first one had only failed the build check, because the breakage did not compile; written so that it compiles, all tests passed. Both now fail a test.
- **Two changes that alter nothing.** Reading inherited property names (every name read is fixed, and none is inherited), and `status_id !== 1` for `=== 2` in S3 records (the normalizer writes only 1 or 2).

## Old build against new build

Implementation had left part of its comparison unread, so it was repeated. Records from `demo-incident` got one unusual value in one field each (6,960 cases, 135,010 queries), and the answers of the build from `main` and of this build were compared. Differences in 55 fields were grouped by field and part of the answer, and one example of each group was read. All fit a row of "Answers that did change" after these corrections:

- A lower-case name in a finding with a list, an object or a non-numeric `severity` also gives way to the usual name.
- `errorsOnly` now finds an error code of `0` or `false`, and a `resourceType` filter no longer fails on a number.
- A CloudTrail time that is not text did not always make the old search fail.

This covers one unusual value at a time, not combinations. The script is not in the repository.

## Security

Log content is the only untrusted input, and no sign-in, path or command handling was added. The tests cover broken and non-object lines, records that are not objects, field names such as `constructor`, and errors and reasons that must not quote the record. Very large files were not measured; the size target belongs to a later item.

## Coverage

Each criterion has tests in the `aws-*` files, `ocsf-mapping.test.ts`, `ocsf-isolation.test.ts`, `incomplete-records.test.ts` or `evaluation/__tests__/`. These are also covered by a check that no test file states:

```ac-coverage
AC-10: git diff against the merge base shows no change under evidence/; reference-results.test.ts loads both bundles
AC-11: reference-results.test.ts compares every reference query with the stored answer; evaluation/ is unchanged
AC-12: incomplete-records.test.ts passes and is unchanged
AC-13: scorer run on both samples, see Results
AC-14: aws-answers.test.ts holds every field of each answer; reference answers are unchanged
```

No system diagram was changed: this instance drew none. There is no check that only a person can do.

## Not checked

- Together with the newest `origin/main`. It has two commits this branch lacks, both only under `.aidlc/`. The main checkout was not updated, because it has uncommitted changes.
