# Test results: normalizer interface, tried on Okta events

All 16 criteria are covered. In this phase the build and all 581 tests passed, and no bug was found in the implementation. Review then changed the code and added tests: see "Added in review".

## Test plan

| Criteria | Where | What is checked |
|---|---|---|
| AC-1 to AC-3, AC-5 to AC-7 | `tools/src/__tests__/normalizer.test.ts` | Each outcome, several events, a crash, a mixed set, the original and the scope |
| AC-4 | `normalizer-neutral.test.ts` | No vendor name in the interface or its imports, with examples that must fail |
| AC-9, AC-10 | `okta-fixtures.test.ts` | Event types, domains, addresses, IDs and field names of the fixtures |
| AC-11 to AC-14 | `okta-normalizer.test.ts` | Expected events and missing fields, schema validity, unusable records, no workarounds |
| AC-15 | `evaluation/__tests__/reference-results.test.ts` | Today's answers match the stored results |
| AC-16 | `ocsf-isolation.test.ts` | The server loads no test code, names no Okta fixture, and needs no new package |

Added in this phase, all on untrusted record content:

- Empty text, blank text, JSON that is no object, a value that is not text and very deep unclosed nesting are `unparsed`, and not through a crash.
- Each field the converter reads is given values of the wrong type in every fixture. The record is still converted to a valid event.
- A text of one million characters is converted.
- AC-15 and AC-16 are now named in the tests that cover them.

## Results

| Check | Result |
|---|---|
| `npm run build` and `npm test`, macOS, Node 24.15.0 | 581 of 581 pass |
| The same in a clean `node:22` container (Linux, Node 22.24.0), from a clone of the commit, after `npm ci` | 581 of 581 pass |
| The same after a trial merge with `main` at `d9b7a64`, in a throwaway clone | no conflict, 592 of 592 pass |
| `npm audit` | 0 vulnerabilities; this change adds no package |
| `git diff` from the merge base over `evaluation/reference-results`, `evidence`, `package.json`, the lock file, the backend, the tools and the server entry | empty |

The new checks were broken on purpose in a copy: removing the converter's object, array or string check fails tests, and so does a server that loads the trial or names its fixtures. Removing the converter's "is it text" check failed no test at that time. Parsing would then have accepted a list or a buffer that holds the text of a record. The review added a test for both.

`verify.command` and `verify.baseline.command` are not set, so there is no receipt or baseline result.

## Criteria checked without a test

```ac-coverage
AC-8: read tools/src/normalizer.ts: the types and members say what they mean and when they are absent, `reason` in the comment on `Conversion`; the file header and `NormalizedRecord.original` say that record content is untrusted and can hold secrets
```

## Added in review

The results above are from before the review. 21 more tests cover findings F2, F4, F12 and F13 in `code-review.md`: a scope or a conversion of the wrong shape, and a list or a buffer in place of the text of a record. The total is now 602. `code-review.md` gives the results on the final code, for macOS, Linux and a trial merge with `main`.

## Not covered

- The fixtures are made up from Okta's public documentation. They can disprove the interface but not prove it.
- A normalizer that breaks its declared types, for example by returning nothing, was not tried in this phase. The review added tests for it.
