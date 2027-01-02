# Test results: more ways to say that two names are one person

## Summary

All criteria are met. The build passes, all 5,462 tests in 129 files pass, and `npm audit` reports 0 vulnerabilities. No bug was found. The only change to code in this phase is five comments in `wexcombe-incident.test.ts` that name AC-1 to AC-4 and AC-6: the tests built these names at run time, so the testing gate did not see them.

## Test plan

- **Automated tests**, written during implementation: `evaluation/__tests__/links.test.ts` (a sentence about another person, with invented vendors) and `evaluation/__tests__/wexcombe-incident.test.ts` (the real key). Both were read against each criterion.
- **Whole suite:** `npm run build` and `npm test`.
- **Can the new tests fail?** `wexcombe-incident.test.ts` was run with the key of `main`: 25 tests fail, 141 pass. The key was then restored. For `links.ts`, `code-complete.md` records 73 failures with the old scorer; this was not repeated.
- **New sentences**, not in the tests, given to the built scorer (a report is untrusted text):
  - each of the 15 new link words after "It is not true that", "Nothing shows that", "We doubt that", "It is unclear if", as a question, and with "a colleague of": all missing;
  - each alone: all stated;
  - a doubt directly on the bracket form, and "a colleague of" with bold, a line break, a list mark or a Markdown link: all missing.

## Coverage

| Criterion | Evidence |
|---|---|
| AC-1, AC-2 | each sentence alone, real key |
| AC-3, AC-4 | denied, doubted and asked sentences, real key |
| AC-5 | both test files |
| AC-6 | the good report with each of the nine sentences |
| AC-7, AC-11 | checked by hand, below |
| AC-8 | the test of the README table, and a reading of the section |
| AC-9 | the older tests pass, and the diff of the test files against `main` removes no line |
| AC-10 | the tests of the sample reports pass |
| AC-12 | growth tests for hostile reports, both test files |

```ac-coverage
AC-7: `git show --stat df5bcf0c` names only the key, and its message says what was wrong; the pull request text in code-complete.md lists it and asks for a merge commit
AC-8: the section has two new forms as "Stated" and a colleague sentence as "Missing", keeps its header row and still says to read the report; the existing table test checks the rows
AC-10: the existing sample tests in the evaluation test files pass
AC-11: the key of main and of this branch are equal as JSON without linkWords; the 14 old words are first and in order
```

## Finding

A doubt that stands after the action, not on the link, does not count against a bracket form: "`imogen.tarrant` (`wx20417` in AWS) opened the port (unverified)" is stated, as are the same sentence with ", which is unlikely" or in a table row with "no". The doubt is about the port. The requirements leave a doubt about something else in the same sentence out of scope, so nothing was changed. The review can judge it.

## Diagram

None: the template has a deployment phase.
