# Test results: OCSF event types, schema validation and the AWS mapping

## Summary

All 18 acceptance criteria are covered. Testing found one defect, which is fixed.

| Run | Result |
|---|---|
| `npm run build` and `npm test`, macOS, Node 24.15.0 | pass: 17 files, 406 tests |
| The same, Linux container, Node 22 | pass: 17 files, 406 tests |
| The same, after a trial merge with `main` at `8401823` | pass, no conflicts: 17 files, 414 tests |
| `docker build --target agent`, then a start without network | pass: the image holds the OCSF licence copy |
| `npm audit` | 0 vulnerabilities |
| `evaluation/`, `evidence/` and today's tool code against the merge base | unchanged |

The `agent` image was the one check `code-complete.md` left open.

## Defect found and fixed

`validateEvent` threw a `TypeError` when `class_uid` was an object that cannot be turned into text, such as `{"toString":1}` read from JSON. AC-7 asks for a rejection with a reason. It now reports `class_uid`. The two new tests failed before the fix.

## Tests added

| Criteria | Test |
|---|---|
| AC-7 | A class number that cannot be turned into text is refused |
| AC-11 | The document names one class for GuardDuty, DNS, flow logs and S3 |
| AC-13 | The document gives the reason for Datastore Activity |
| AC-14 | The gap words the document prescribes give a valid event in each class |
| AC-15 | The differences list `errorsOnly` and `mutatingOnly`, and its count of failed sign-ins matches the demo bundle |

The AC-11, AC-13 and AC-15 tests were each made to fail once, on a changed copy of the document. The AC-14 tests of gap words passed when first run: they check what the document already says.

## Tests added in review

The review phase added 27 tests for the reviewer's findings, so `npm test` now runs 433. Twenty-two of them failed before the fix. The others check things that were already true: the `__proto__` field, the S3 record counts below, and rows the document already had. The table above shows the runs before the review; `code-review.md` has the later ones.

## Security tests

- Field names such as `__proto__` and `constructor` are refused as unknown fields.
- A network import in the validator, or the server loading a test-only file, fails a test.
- The update command refuses a folder that is not the top of a clean git checkout.
- The S3 record counts in the document (135 without an address, 17 more without a requester, of 167) match the sample bundle.

## Coverage notes

```ac-coverage
AC-17: evaluation/__tests__/reference-results.test.ts passes, and git diff against the merge base shows no change under evaluation/ or evidence/
```

## Limits of the validator, not changed

The validator is used only in tests, on events this project's own code builds.

- A `bigint` value, or nesting thousands of levels deep, makes it throw instead of reporting a path. The first cannot come from JSON.
- A list with a hole is accepted, and so is a whole number too large for 64 bits.
- The compiled copy under `dist/` cannot find `third_party/ocsf/schema.json` unless a schema is passed in. Tests run from the source, and nothing else calls it.

## Not tested

- **Real converted records.** None exist until the AWS normalizers item.
- **Whether each mapping path means the right thing.** Tests prove that a path exists. The review phase reads the meaning.

## System diagram

Not updated here: the template has a deployment phase.
