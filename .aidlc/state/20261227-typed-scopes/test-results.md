# Test results: typed scopes in place of the account check

Run on 2026-12-28, macOS with Node 24.15.0.

## Test plan

- The tests from implementation, in `tools/src/__tests__/scope*.test.ts`, check the definition of a scope, every status, both settings, every tool's answer through an MCP client, the counts, the prompt rules and the guides.
- The changed tests in the other files check the launcher, the server start, hidden secrets, answer sizes, the mapping document and the stored results.
- Hostile input was tried on the built server: an ID that is a number, a list or an object; look-alike and zero-width characters; a repeated key; and very long IDs.
- The stored results before and after the change were compared again, with the scope fields taken out.
- The demo tour and the 500,000-event measurement were run again.

## Results

| Check | Result |
|---|---|
| `npm run build`, `npm test` | pass: 52 test files, 2,007 tests (1,791 before the change) |
| `npm audit` | 0 vulnerabilities; no dependency changed |
| Stored results against `380f771`, without scope fields | 211 before and after, none added, removed or different |
| `node demo/tour.mjs --no-pause` | exit 0 |
| `npm run benchmark` | 500,000 events load in 5.6 seconds; the slowest of 31 searches takes 0.22 seconds |
| Other account, look-alike or zero-width characters | `outOfScope`. The review found some that were still equal, and fixed them: `code-review.md`, F2 |
| An ID that is a list or an object | `unknown`, so `blocked` |

## Found and fixed

**A very long ID in one record was in every answer of its source.** `scopes.found` covers the whole source, so a planted account ID of 200,000 characters made each CloudTrail answer longer than Claude Code shows, also when the filters left the record out. The agent could then not read any of them. The list now says how long such an ID is in place of the ID, over 256 characters, and keeps its status and count. The review added a limit for all IDs of a list together, and the field `idLength` (F3). Two tests in `scope-answers.test.ts` covered it at that time, and the first failed before the fix. The review added more.

A record that a search returns still holds its whole `scope.id`, as it holds every other long value of a record. That is as before this change and was not touched.

## For the review

- An account ID written as a JSON number is read as that account.
- Blanks at the ends of an ID included a no-break space when this was tested. Since the review (F2) only spaces and tabs count as blanks (AC-8).

## Not checked

- A real Claude Code session with the new prompt. The tests read the wording; they do not show that a model follows it. The requirements leave that to the Stage 4 evaluation runs.
- The Docker images of the demo.
- Linux. CI runs the build and tests there.

## Coverage

Every criterion is named in a test, except as listed here.

```ac-coverage
AC-18: tools/src/__tests__/scope-docs.test.ts, which builds the names of its criteria in code
AC-20: tools/src/__tests__/scope-docs.test.ts, for the opening message; the demo tour run above
AC-25: npm run benchmark above; docs/ARCHITECTURE.md records the measurement
```

No architecture diagram was drawn for this instance.
