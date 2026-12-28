# Test results: record reference results for the AWS evidence

All 15 criteria are covered. 134 tests pass, and no bug was found in the implementation.

## Test plan

The tests are in `evaluation/__tests__/reference-results.test.ts`. Each now names the criteria it checks.

| Criteria | What is checked |
|---|---|
| AC-1 to AC-3 | Both bundles use every tool, parameter, listed value and grouping mode, and combine filters |
| AC-4 | Every filter narrows at least one stored result; the two ignored parameters change nothing; only the eight known answers are empty |
| AC-5 | Every record in the evidence appears in a stored result |
| AC-6 to AC-8 | Today's answers match; changed, missing, unexpected, reordered and truncated results are each reported |
| AC-9 | A failing comparison leaves the results unchanged, and the comparison imports no function that writes |
| AC-10 | Answers are the same with another time zone and date, contain no machine path, and use no live backend |
| AC-11 | The update function reproduces the committed files and removes a leftover one |

One test was added in this phase: the update command writes nothing when a tool returns an error (AC-11), so a broken tool cannot replace good results.

## Results

Run on macOS with Node 24.15.0.

| Check | Result |
|---|---|
| `npm run build` | passes |
| `npm test` | 134 of 134 pass |
| `npm test` in a second clone (holding this phase's test file), empty environment and home folder, `TZ=Pacific/Auckland`, Turkish locale | 134 of 134 pass |
| `npm run reference:update` | wrote 179 results; no file changed |
| Default limit of `evidence_search` changed from 100 to 99 in that clone | fails, naming the bundle, tool, arguments, file and line |
| `git diff main...HEAD -- tools catalog evidence package-lock.json` | empty |

The implementation phase also ran the build and its 133 tests on Linux with Node 22.24.0 (`code-complete.md`). That was not repeated here; the new test is covered there by the pull request check.

## Criteria checked without a lasting test

```ac-coverage
AC-12: read evaluation/README.md, "Reference results": gives `npm run reference:update`, when to run it, and that every difference must be reviewed and approved
AC-13: read docs/ARCHITECTURE.md: both tool counts are eight
AC-14: read docs/ARCHITECTURE.md, network telemetry item: offline reads flow-logs.jsonl, live mode reports a visibility gap
AC-15: `git diff main...HEAD -- tools catalog evidence` is empty, and the tests that existed before this change pass
```

## Security

The change adds no input from users, network call or credential use, so no negative input tests were added.

**Dependency audit:** `npm audit` reports two advisories, `vite` (critical) and `hono` (low). This change introduces neither: `package-lock.json` is the same as on `main`. Both are already in the roadmap inbox on `main` (`20261227-dependency-advisories.md`).

## System diagram

Not updated here: the template has a deployment phase.

## After the review

The results above are from the testing phase. The review added 24 tests and 20 stored answers (code-review F2 and F3). Run again on macOS with Node 24.15.0:

| Check | Result |
|---|---|
| `npm run build` | passes |
| `npm test` | 158 of 158 pass |
| `npm run reference:update` | wrote 199 results; no committed file changed |
| Eight deliberate breakages in a scratch copy: finding title or description no longer searched, or a filter made to depend on letter case | each one makes the comparison fail |

The added tests were not run on Linux; the pull request check covers them.
