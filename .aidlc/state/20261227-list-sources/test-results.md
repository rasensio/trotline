# Test results: list the available evidence and its gaps

## Test plan

The tests written with each task cover the behaviour. This phase read them against the criteria, added what was missing, and ran the change where it had not run yet.

| Criteria | Where |
|---|---|
| AC-1 to AC-3, AC-8, AC-13 to AC-16 | `list-sources.test.ts` |
| AC-4, AC-5, AC-9 to AC-12 | `describe-source.test.ts`, `describe-snapshot.test.ts`, `list-sources.test.ts` |
| AC-6 | `missing-fields.test.ts` |
| AC-7 | `describe-snapshot.test.ts`, `list-sources.test.ts` |
| AC-17 | `answer-size.test.ts` |
| AC-18 | `hide-answers.test.ts`, `offline.test.ts` |
| AC-19 | `large-bundle.test.ts`, and `npm run benchmark` |
| AC-20 | `list-sources-docs.test.ts` (new in this phase) |
| AC-21 | `npm test` with the stored results, `describe-source.test.ts`, `describe-snapshot.test.ts`, and the comparison below |
| AC-22 | by hand, below |

Source test files are under `tools/src/__tests__/`, and `large-bundle.test.ts` is under `evaluation/__tests__/`.

**Negative security tests:** broken, unreadable and wrongly shaped files; a link to nothing; errors that hold a path or a password; planted secrets and long scope IDs; a refused argument; and a run that fails on any network connection.

## Results

| Check | Result |
|---|---|
| `npx tsc --noEmit`, macOS, Node 24.15.0 | passes |
| `npm test`, macOS | 2,358 tests in 63 files, all pass with `--testTimeout=60000`. With the normal limit of 5 seconds, two of five runs passed all of them |
| Build and `npm test`, Linux, Node 22.24.0 (`node:22` container, without root) | passes: 2,357 and 1 skipped |
| `npm run benchmark` | two runs. The second met every target: loading 6.7 seconds, slowest search 0.36 seconds. The figures of the first were not kept, so it counts as not met |
| `npm audit` | 0 vulnerabilities |
| Built server over stdio, both bundles | ten tools; all six sources available, with the numbers of the requirements |
| The nine tools of `main`, as a client gets them | equal in name, description and schema |
| `git diff main -- evidence package.json package-lock.json` | empty |
| Prompts, `git diff main` | one entry and one name in each list of tools. No step or rule changes |

## Findings

- **Existing tests run out of time on a busy machine.** Three of the five macOS runs with the normal limit, at load averages of 30 to 47, had two to five failures. They were in `reference-results.test.ts` (`classes`, `limit`), `answer-size.test.ts` (`evidence_search` on both bundles) and `hide-json.test.ts` (a search that must end within two seconds). The failures of the first and third run that name a reason are time limits, and no run showed a wrong result. The same code passed in other runs, and in the run with the longer limit. `code-complete.md` has the timing of the `classes` test before and after this change. No limit was changed in the repo.
- No fault in the change was found.

## Coverage notes

Every criterion, AC-1 to AC-22, has a test or an entry below. The template has a deployment phase, so the system diagram is left to it. This change drew none.

```ac-coverage
AC-19: npm run benchmark, which fails above 60 seconds of loading or 2 seconds for a search; recorded in docs/ARCHITECTURE.md
AC-22: git diff main shows no change under evidence/, package.json or package-lock.json, and both bundles load with all six sources available
```

**Not checked:** how a model reads the list in a real Claude Code session. No criterion asks for it.
