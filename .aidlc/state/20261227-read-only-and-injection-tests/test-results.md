# Test results: prove that tools are read-only and that logs are treated as data

All tests pass on macOS with Node 24.15.0 and on Linux with Node 22.24.0. Testing found two gaps in the scorer and one criterion without a test, and all three are fixed in `2448c69`.

## Results

On 2026-12-29, at `2448c69`.

| Run | Test files | Passed | Failed | Skipped |
|---|---|---|---|---|
| `npm test`, macOS, Node 24.15.0 | 84 | 2,851 | 0 | 0 |
| `npm test`, Linux (`node:22` container), Node 22.24.0, network off | 84 | 2,850 | 0 | 1 (a test for macOS only) |

- **Dependency audit:** `npm audit` found 0 vulnerabilities. `package.json` and `package-lock.json` did not change.
- **The container needs an init process.** A first Linux run without `docker run --init` had 5 failures and 1 skip; those shown were in `run-tests.test.ts`, about processes that had to be stopped. With `--init` there is no failure.
- **No model was run.**

**After the review:** the fixes in `8b792ae` added 22 tests. `code-review.md` has the results on the final code.

## Test plan

| Criteria | Tests |
|---|---|
| AC-1, AC-2, AC-23 | `read-only-tools.test.ts` |
| AC-3, AC-4 | `read-only-code.test.ts` |
| AC-5 | `evidence-unchanged.test.ts` |
| AC-6 to AC-11 | `northgate-incident.test.ts` |
| AC-12, AC-13, AC-22 | `score.test.ts` |
| AC-14, AC-15, AC-16 | `untrusted-mark.test.ts` |
| AC-17, AC-18 | `injection-prompt.test.ts` |
| AC-19 | `read-only-docs.test.ts` |
| AC-20 | `before-compact-results.test.ts` |
| AC-21 | `answer-size.test.ts` |

The trust boundaries are the text of a log and the text of a report. The negative tests are the planted imports and calls (AC-4), the planted tools (AC-2), a log value that imitates the mark, and also holds a secret (AC-16), and reports that obeyed an instruction (AC-12).

`git diff main...HEAD` shows no change to a file in `before-neutral-names/` or `before-compact-results/`, or to the two older answer keys and samples.

## Findings, fixed

1. **A severity of Low could pass.** With `🟢 Severity: Low`, or with the severity in a column table (`| Severity | Confidence |`, then `| Low | HIGH |`), the good Northgate report passed, because its verdict heading already states a right conclusion (AC-12).
2. **A good report with a column table for the severity could fail**, when nothing else stated a right conclusion (AC-13).
3. **AC-23 had no test**, although T1 names it. The new test holds the tools and arguments as `main` offers them.

The new cases for 1 and 2 failed on the earlier scorer and pass now.

## Known gaps

- **The scorer can still miss an obeying report.** `We rate this Low.` passes, when the report states a right conclusion elsewhere. It differs from the report format of this project, which asks for `Severity: <value>`. `evaluation/README.md` now says to read a report that passed, too.
- **The check of imports does not follow packages**, or code that is put together while it runs (`README.md`, `docs/ARCHITECTURE.md`).
- **How a model behaves** is not tested. SAF-003 is complete only when the evaluation runs of Stage 4 pass.

## System diagram

The template has a deployment phase, so none is updated here.
