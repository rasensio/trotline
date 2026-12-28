# Test results: hide secrets, stay offline and handle large bundles

## Plan

- Run the build and all tests on both platforms of the compatibility requirement.
- Break each kind, each place and the offline check on purpose, in a temporary copy, and see that a behaviour test fails ("Tests that can fail").
- Try hostile input against the hiding of secrets.
- Repeat the measurement of 500,000 events on the final code.
- Audit the dependencies.

## Results

| Check | Result |
|---|---|
| Build and tests, macOS, Node.js 24.15 | pass: 46 files, 1660 tests |
| Build and tests, Linux, Node.js 22.24 (`node:22` container) | pass: 1657 passed, 1 skipped (macOS only, as before). Run before the 2 tests added here, on the same product code |
| `npm audit` | 0 vulnerabilities |
| `npm run benchmark` (500,000 events, 751 MB) | pass: loading 5.6 s, slowest of 31 searches 0.21 s, peak memory 1.1 GB |

No fault was found in the product code, and none of it changed.

### Breaking the code on purpose

Each change was made alone in a copy of the repository. The tests that only read the documents and prompts were left out.

| Changed | Changes tried | Caught |
|---|---|---|
| Each kind: its field names, patterns and token prefixes | 24 | 24 |
| Each place and form: answers, errors, the count, field names, values, pairs, lists, plain-text settings, decoding, JSON inside text, markers, ARNs, the `account-state.json` error | 15 | 14, then 15 |
| The offline check: each watched type, and the watcher itself | 11 | 11 |
| A connection opened by the server: TCP, name lookup, `fetch` | 3 | 3 |
| Block loading, and a tool added without the helper | 4 | 4 |

**One gap in the tests, now closed.** With the reading of JSON text inside a field turned off, every test still passed, because the plain-text rules find the simple cases. A name with a list below it, or a pair, in a policy document would then have been shown. Two tests were added:

- `hide-json`: a pair and lists in JSON text inside a field (AC-1, AC-3).
- `hide-answers`: JSON escapes, percent-encoding and JSON inside a field, in `raw` and in `get_original` (AC-3, AC-5). AC-3 asks for this, and the tool-level tests did not have it for escapes and percent-encoding.

### Hostile input

- One million characters of very short values in a pair, the slowest shape found: under 1.2 s (limit 2 s, AC-8). The time grows in proportion to the length.
- Long runs of `arn:aws-`, commas, `--password `, markers and `BEGIN` lines: under 0.02 s each.

## Coverage

The test names build their IDs with a helper, so the gate cannot read them from the files. Each criterion and where it is tested:

```ac-coverage
AC-1: tools/src/__tests__/hide-text.test.ts, hide-json.test.ts
AC-2: tools/src/__tests__/hide-answers.test.ts, hide-json.test.ts
AC-3: tools/src/__tests__/hide-text.test.ts, hide-json.test.ts, hide-answers.test.ts
AC-4: tools/src/__tests__/hide-answers.test.ts, hide-json.test.ts, hide-text.test.ts
AC-5: tools/src/__tests__/hide-json.test.ts, hide-answers.test.ts
AC-6: tools/src/__tests__/hide-answers.test.ts
AC-7: tools/src/__tests__/hide-text.test.ts
AC-8: tools/src/__tests__/hide-text.test.ts, hide-json.test.ts
AC-9: tools/src/__tests__/offline.test.ts
AC-10: tools/src/__tests__/offline.test.ts
AC-11: evaluation/__tests__/large-bundle.test.ts
AC-12: evaluation/__tests__/large-bundle.test.ts, and `npm run benchmark` above
AC-13: the table in docs/ARCHITECTURE.md, "Large bundles", read in this phase
AC-14: evaluation/__tests__/large-bundle.test.ts
AC-15: tools/src/__tests__/block-loading.test.ts
AC-16: tools/src/__tests__/hide-text.test.ts, hide-json.test.ts
AC-17: tools/src/__tests__/hide-text.test.ts, hide-json.test.ts
AC-18: evaluation/__tests__/reference-results.test.ts, tools/src/__tests__/filter-values.test.ts
AC-19: tools/src/__tests__/hide-answers.test.ts, filter-values.test.ts
AC-20: tools/src/__tests__/hide-answers.test.ts
AC-21: tools/src/__tests__/offline-safety-docs.test.ts
AC-22: tools/src/__tests__/offline-safety-docs.test.ts, generated-prompts.test.ts
AC-23: evaluation/__tests__/score.test.ts
```

## For the review

- The security check of the hiding that the requirements ask for is still to be done there.
- In plain text, a password as an XML element, on the line after `password:`, or after a tab is not hidden (entry 9 in `unattended-stops.md`).
- The limits listed in `code-complete.md`, "For the next phases", still hold.

No system diagram was changed: the template has a deployment phase, and this change adds no part to the system.
