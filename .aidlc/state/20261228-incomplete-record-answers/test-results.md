# Test results: today's answers for incomplete AWS records

## Test plan

The change is itself a set of tests, so this phase checked that they can fail, that they
run on both platforms, and that nothing else changed.

- **Breakages:** one change at a time in a temporary copy of the code, then the new test
  file. The list is the one in `design.md`, "Non-functional requirements", and one second
  gap in a fixture record.
- **Platforms:** build and all tests on macOS and on Linux.
- **Unchanged behaviour:** the stored reference results, and the list of changed files.
- **Dependencies:** `npm audit`.

## Results

| Check | Result |
|---|---|
| macOS, Node 24.15.0: `npm run build`, `npm test` | Pass, 529 tests in 19 files |
| Linux (aarch64, `node:22-bookworm` container), Node 22.24.0: the same | Pass, 529 tests in 19 files |
| Breakages | 45 of 47 caught by the new test file, the other 2 by the rest of the suite |
| `npm audit` | No advisories. No dependency was added. |

### Found and fixed

The first run of the breakages found eight fallbacks that no test in the whole suite
caught: the five caller fields after `arn` in `principalOf`, and `eventTime`, `userAgent`
and `eventCategory` in `normalize`. The design says each of them is broken and caught. Eight
tests were added for them, in "today's answers: other CloudTrail fallbacks". They build
their events in a temporary folder, so the fixture and the answers already stated did not
change. No tool code changed, and no fault in a tool was found.

### Left to the rest of the suite

`accessKeyId` and `recipientAccountId` are not covered by the new file. No filter or
grouping mode reads them. Breaking the first fails the stored reference results, and
breaking the second fails `account.test.ts` or `local-bundle.test.ts`.

## Coverage

| Criteria | Where |
|---|---|
| AC-1, AC-2 | `incomplete-records.test.ts`, "the incomplete-records fixture" |
| AC-3 to AC-7 | "today's answers: CloudTrail events" |
| AC-8, AC-10 | "today's answers: flow, S3 access and DNS logs" |
| AC-9, AC-13 | The CloudTrail and log blocks, and AC-9 also the findings block and "today's answers: other CloudTrail fallbacks" |
| AC-11, AC-12 | "today's answers: findings" |
| AC-14 | Below |

```ac-coverage
AC-14: evaluation/__tests__/reference-results.test.ts passes, and outside .aidlc/ `git diff main...HEAD` lists only the five fixture files and incomplete-records.test.ts, all under tools/src/__tests__/
```

Not broken on purpose: the fallbacks of DNS, flow, S3 access and finding records that the
design does not name, such as a finding without a region.

No system diagram applies: none was drawn for this instance. Review follows this phase.

## After the review

The review added four tests: two for `contains` across a missing user agent (code-review F3)
and two for a DNS record without a query name (F4). `npm run build` and `npm test` pass on
macOS, Node 24.15.0, and in a `node:22-bookworm` container on Linux: 533 tests in 19 files. In a temporary copy, another text in place of a missing user agent failed
three tests, and one in place of a missing query name failed one. So the DNS query name is
no longer among the fallbacks not broken on purpose.
