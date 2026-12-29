# Test results: extend the removal guidance to features that change

Tested at `410a170`. All criteria pass. No bug was found, so neither the page nor the test changed in this phase.

## Test plan

The change is one guidance page and its test, `tools/src/__tests__/guidance.test.ts`. No product code changed.

1. Build and run all tests on macOS and on Linux with Node 22, the version CI uses.
2. In a copy outside the repository, run the guidance test against the old page, then against the new page with each AC-7 instruction removed in turn.
3. Check what the test cannot: that no other index entry changed (AC-5).
4. Audit the dependencies.

## Results

| Check | Result |
|---|---|
| `npm run build`, `npm test`, macOS, Node 24.15.0 | 58 files, 2220 tests passed |
| The same, Linux arm64 container, Node 22.24.0 | 58 files, 2219 passed, 1 skipped |
| Guidance test against the page at `120addb` | 5 failed (AC-1 to AC-4), 8 passed |
| Guidance test with each of the five AC-7 instructions removed | Exactly the test for that instruction failed, each time |
| Guidance test with the new page | 13 passed |
| Page size | 49 lines, 403 words (limits 50 and 450) |
| `git diff 120addb -- .aidlc/guidance/index.yaml` | Prints nothing |
| `npm audit` | 0 vulnerabilities; no package file changed |

This closes the two gaps in `code-complete.md`: Linux with Node 22 is now run, and all five AC-7 instructions were removed one by one.

## Coverage

| Criterion | Evidence |
|---|---|
| AC-1 | The front matter check and the opening check |
| AC-2, AC-3, AC-4 | One phrase check each |
| AC-5 | The front matter and index checks, and the index diff above |
| AC-6 | The size check |
| AC-7 | The five phrase checks |

## Notes

- **No new test was added.** Implementation had already written one for every criterion.
- **AC-5 to AC-7 are unchanged behaviour.** Their tests pass before and after the change, as they should.
- **No baseline or verify receipt:** `.aidlc/config.yaml` sets neither.
- **Security tests:** none apply. The change touches no user input, authentication, paths or commands in the product.
- **`main` has moved** since the branch started. The merge is clean in a trial (`git merge-tree`), and `main` changed neither the page, its test nor the index. The tests were not run on the merged result.
- **The checks compare exact phrases.** They show the wording is there, not that readers will follow it.
- **System diagram:** none applies.

## Repeated in review

At `3674aac`, which made the AC-4 check read step 2 only (`code-review.md.review.md` F2). The page did not change.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | 58 files, 2220 tests passed |
| The same, Linux arm64 container, Node 22 | 58 files, 2219 passed, 1 skipped |
| Trial merge with `main` at `0f959d2`: conflicts | None |
| The merged result, macOS, Node 24.15.0 | 67 files, 2489 tests passed |
| The merged result, Linux arm64 container, Node 22 | 67 files, 2482 passed, 7 skipped |
| A copy of the page with the AC-4 sentence moved to step 3 | The old check passed; the new one fails |
| `npm audit` | 0 vulnerabilities |

This replaces the note above that the merged result was not tested. The test skipped on both Linux runs is for macOS only. The six others came with `main` and are skipped because the container runs as root.
