# Test results: a synthetic incident with no AWS data

All criteria are covered, and all tests pass. No defect was found in the evidence, the key, the generator or the documents. Two holes in the tests were found and closed.

## Test plan

- The tests of this incident are in `evaluation/__tests__/larkfield-incident.test.ts`. They run the generator, ask the server as an agent does, score the two sample reports and read the documents. No model is run.
- The other tests show that nothing else changed.
- The order of the commits and the comparison with `main` are checked with git, because `npm test` does not read the history.

## Results

| Run | Code | Result |
|---|---|---|
| `npm run build` and `npm test`, network blocked by `sandbox-exec` apart from this computer | `fe58bc9` | Passed: 120 files, 4,718 tests |
| The same tests on a copy of the merge with `main` (`d182320`), no conflict | merged tree `1050205` | Passed: 121 files, 4,898 tests |
| The tests from before the change | `9d7403f` | Passed: 119 files, 4,646 tests |
| `npm audit` | `e4816f3`, no package changed | 0 vulnerabilities |

After these runs, `99a0c4f` added only comments that name the criteria above each group of tests, for the gate. The build and `npm test` passed again on it: 4,718 tests.

## Found and closed

| Hole in the tests | Added (commit `fe58bc9`) |
|---|---|
| AC-17 was checked only in the log and the manifest | Addresses and domains of the key, both sample reports, the generator and the README of the bundle, and domains that the check must refuse |
| The checks of AC-18 were never tried on something that they must refuse, although the design says so | Three texts that ask for something, and a record with an invented token, which the server hides |

Both were holes in the tests only: the new checks passed on the files as they were.

## Coverage

| Criteria | Covered by |
|---|---|
| AC-1 to AC-8, AC-12 to AC-19, AC-21 | Tests that name them, in `larkfield-incident.test.ts` |
| AC-20 | A test compares the row of the table of scopes with the bundle. The rest of the criterion was checked by reading the changes in the three documents, and a search for "three bundles" and like words |
| AC-9 to AC-11, AC-22, AC-23 | By hand, below |

```ac-coverage
AC-9: `git merge-base --is-ancestor b77e085 041f080` succeeds. b77e085 has the key, tasks.md and unattended-stops.md, and no evidence, generator or sample. The branch is not yet merged, so "not squashed later" rests on the text for the pull request
AC-10: `git log -- evaluation/answer-keys/larkfield-incident.json` has only b77e085, and code-complete.md says that there are no changes. Since then there is one change, `1676499`, a commit of its own with its reason, and code-complete.md lists it
AC-11: the text for the pull request is in code-complete.md, with both commits and the merge commit. The release plan, which has to copy it, is written after the review
AC-22: `git diff --name-status 9d7403f` shows no change in the other bundles, keys, samples or stored answers, and the existing tests pass before and after
AC-23: the same diff shows nothing in tools/, catalog/, workflow/, adapters/ or the scorer. Build and tests pass without a network (first row of "Results")
```

## Gaps that remain

- Whether the incident is too easy cannot be tested. A person reads the key before the merge (`unattended-stops.md`, entry 4).
- No agent was run on the incident. That is out of scope.
- No real Okta export was compared with the evidence.
