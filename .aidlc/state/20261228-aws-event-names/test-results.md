# Test results: check AWS events against the official OCSF names

Tested on 2026-12-28, on the code of `f0b85e2`. This phase then added only comments with criterion IDs to the five `aws-*.test.ts` files.

## Summary

All criteria are met for the numbers that the tests state. One limit, accepted in the design, applies to IAM calls (see "Limit").

| Check | Result |
|---|---|
| `npm run build` and `npm test`, macOS, Node 24.15.0 | 31 files, 1,020 tests passed |
| The same on Linux, Node 22 (`node:22` container, fresh `npm ci`) | 31 files, 1,019 tests passed, 1 skipped (in `start-server.test.ts`, which this change does not touch) |
| `npm audit` | 0 vulnerabilities; no dependency changed |

## Test plan

The change is itself test code, so this phase checks that the new comparisons can fail. Both trials ran in temporary copies; no file of this branch was changed by them.

### Every number is compared (AC-2)

Each official name was replaced in the copy of the schema, one at a time, and the test file of that source was run. The cases were the values in the table of `requirements.md`, the four constant numbers and the eight class names: 89 cases. All 89 failed a test that showed the replaced name.

### A wrong but valid number fails (AC-4)

For each source one number was changed in the normalizer and in the expected numbers of its test, with the expected names left as they were. The changed code compiled each time.

| Source | Change | Failed tests | Shown: expected, actual |
|---|---|---|---|
| CloudTrail | API activity Update 3 → Delete 4 | 2 of 70 | `Update`, `Delete` |
| GuardDuty | severity Medium 3 → High 4 | 3 of 30 | `Medium`, `High` |
| DNS | `NXDOMAIN` 3 → 2 | 2 of 29 | `NXDomain`, `ServError` |
| Flow logs | `REJECT` action 2 → 1 | 1 of 15 | `Denied`, `Allowed` |
| S3 access logs | Write 5 → Delete 7 | 4 of 29 | `Write`, `Delete` |

### Other criteria

- **AC-1:** eight tests compare the whole of `names`, one for each event class, in the five source files.
- **AC-3:** the diff of `tools/src/__tests__/` was read. The expected names are plain text in the test files; only `convertOne` calls `namesIn`, for the actual names.
- **AC-5:** no wrong number was found. Neither `tools/src/aws/` nor `docs/ocsf-aws-mapping.md` differs from `main`.
- **AC-6:** `npm test` passes, and `evaluation/`, where the reference results are, does not differ from `main`.

## Limit

The test of the 48 IAM calls takes the expected numbers from `docs/ocsf-aws-mapping.md`, and compares names for 16 of the calls, one for each activity (design, decision 3). For the other 32, a wrong activity written into both the normalizer and the document passes. Tried with `PutUserPolicy`, moved from Attach Policies (10) to Detach Policies (11) in both: all 70 CloudTrail tests passed. Changing the normalizer alone still fails. The document states a name beside each number, but comparing those is out of scope.

## Security

No input handling, sign-in, path or process code changed, so there is no new trust boundary to test. No credential or production-like system was used.

## System diagram

None applies: this instance drew no `architecture-diagram.md`, and its template has a deployment phase.

## Coverage

```ac-coverage
AC-1: the eight complete records in the five aws-*.test.ts files
AC-2: the tests of the names, and the trial with 89 replaced names above
AC-3: read in the diff, see "Other criteria"
AC-4: tried once for each source, see the table above
AC-5: git diff against main shows no change to tools/src/aws/ or docs/ocsf-aws-mapping.md
AC-6: npm test passes on macOS and Linux; evaluation/ does not differ from main
```
