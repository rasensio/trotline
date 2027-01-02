# Test results: gap words that only a statement of the gap earns

**These are the results of the testing phase.** The review then changed the gap words and added 67 test cases; `code-review.md` has the results on the final code.

All tests pass. The build passes, and `npm test` runs 127 files and 5,042 tests with no failure. `npm audit` reports 0 vulnerabilities, and the branch adds no package.

## Test plan

| Criterion | Where it is tested |
|---|---|
| AC-1, AC-2 | `evaluation/__tests__/gap-words.test.ts`, "a report that names no gap" |
| AC-3, AC-4 | the same, the known texts and the cut sample reports |
| AC-5, AC-6 | the same, "a report that names the gaps" |
| AC-7 | `evaluation/__tests__/scorer-docs.test.ts`, "says how to write gap words" |
| AC-8 | `gap-words.test.ts`, "the sample reports with these words" (added in this phase). `unchanged-scores.test.ts`, `score.test.ts`, `scorer-docs.test.ts` and `current-names.test.ts` also hold these scores |
| AC-9 | `evaluation/__tests__/answer-keys.test.ts`, the checksums |
| AC-10 | by comparison with `main`, below |

## Results

- **Against the old code.** `gap-words.test.ts` was run in a temporary worktree at the merge base with `main`: 20 of its 31 cases fail there and 11 pass. The 5 cases for AC-8 pass both before and after, as unchanged behaviour should. The other 6 do not depend on the changed words.
- **AC-10.** `git diff <merge base> HEAD` is empty for `evaluation/answer-keys/larkfield-incident.json`, `evaluation/score.ts`, `evidence/` and `evaluation/samples/`.
- **Merge with `main`.** `main` has newer commits from `20261229-network-block-for-checks`. A trial merge has no conflict. The tests were not run on the merged result.

## Coverage notes

- The figures for careless and fair made-up reports are in `code-complete.md`. They were measured again in review, after the words changed. On texts that the words were not tuned on, 10 of 30 fair reports pass: this is question 1 in `design-questions.md`, answered with option A, and no test changes it.
- The list of resources of each key in `NO_GAP` is written by hand. The test checks that the report has them, not that the list is complete.
- No test takes input from outside the repository, and no trust boundary changed, so there are no new negative security tests. The time the scorer takes on a hostile report is still tested in `unchanged-scores.test.ts`.
- No system diagram was drawn for this instance.

```ac-coverage
AC-10: compared with git diff against the merge base with main, empty for the Larkfield key, the scorer, the evidence and the sample reports
```
