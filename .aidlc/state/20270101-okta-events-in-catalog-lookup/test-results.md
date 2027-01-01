# Test results: find the techniques of an Okta event in the form the tool asks for

All tests pass: 4,842 in 122 files, and the build passes. No fault was found in the product code.

## Test plan

Each criterion of `requirements.md` was traced to a test. Implementation wrote the new tests.

| Criteria | Test file | What it tests |
|---|---|---|
| AC-1, AC-3, AC-4 | `tools/src/__tests__/okta-pack.test.ts` | Both forms for every linked type, in any letter case and with blanks; the service and operation that `evidence_search` returns; types without a link; wrong services |
| AC-2 | `okta-pack.test.ts` | Each example in the description of `event` returns a technique |
| AC-5 | `tools/src/__tests__/catalog-list.test.ts` | `catalog:list` prints what `catalog_lookup` answers, in both forms |
| AC-6 to AC-9 | `okta-pack.test.ts` | The new statements in the three documents, and the changed test of code-review F9 |
| AC-10 | `tools/src/__tests__/catalog-lookup.test.ts` | The AWS events, and `CreateUser` without its service |
| AC-11 | `evaluation/__tests__/reference-results.test.ts`, and the `before-*` tests there | The stored and frozen answers |
| AC-12 | `okta-pack.test.ts`, `catalog-lookup.test.ts` | Answers by technique and tactic; `otherEvents` without `Okta:` |
| AC-13 | `tools/src/__tests__/unchanged-behaviour.test.ts`, `okta-pack.test.ts` | Tool names and arguments; `query.event` repeats the text |
| AC-14 | `okta-pack.test.ts`, `catalog-lookup.test.ts` | Hostile and very long texts; values that are no text are refused without a stack trace |

## Added in this phase

No new test. AC-10 and AC-11 had tests that did not cite them, so their names now do. The same was done for the tool list of AC-13.

## Results

| Check | Result |
|---|---|
| `npm run build` | Passes |
| `npm test` | 4,842 passed, 0 failed |
| `npm audit` | 0 vulnerabilities. No package was added or changed |
| `git diff main` over `evidence/`, `evaluation/reference-results/`, `evaluation/before-*`, `catalog/packs/`, `package.json`, `package-lock.json` | Empty |
| `okta-pack.test.ts` and `catalog-list.test.ts` against the code and documents from before the change | 5 failed, 38 passed. The failures cite AC-1, AC-2, AC-6 to AC-9 and AC-13 |

The run against the old code was made in a temporary worktree, which was removed. The AC-5 cases pass there too: they compare the list with the tool, and the two agreed before the change as well. That both find `Okta:` events now rests on the AC-1 tests. The AC-3 and AC-4 cases also pass on the old code, which had no mapping for any `Okta:` text.

## Coverage notes

Every criterion, AC-1 to AC-14, has a test. For AC-9 the tests cover the two documents with new statements; the reading of the other files is in `code-complete.md`.

**Security tests.** The event is the one untrusted input. The tests give it hostile, very long and wrongly typed values. No sign-in, permission, secret or file path is involved.

**Living system diagram.** Not changed: no diagram was drawn, and the template has a deployment phase.

## Not tested

- **Whether an agent asks in the form with `Okta:`.** The requirements leave it out.
- **Linux.** Only macOS was used.
