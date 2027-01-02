# Test results: say in the other pages that Okta logs work today

## Test plan

- **The three first places (AC-9)** have automated tests in `tools/src/__tests__/guides.test.ts`. Each place must name a source outside AWS. Each is also reported when the name is taken out of that place only and added elsewhere in the file.
- **The guide for a new source (AC-7)** has one test in `adding-a-source-guide.test.ts`: step 9 has a row for the manual that names the row "Evidence", and the manual has that row.
- **The other text (AC-1 to AC-6, AC-8, AC-10)** was checked by reading the changes. The design gives these no test, because fixed sentences would fail on every rewording.
- **Unchanged behaviour (AC-11)** was checked with the existing tests and the comparison with `main`.

## Results

| Check | Result |
|---|---|
| `npm run build` | passed |
| `npm test` | 5,831 tests in 134 files passed |
| `npm audit` | 0 vulnerabilities; the only change in `package.json` is the description |
| The two changed test files with the documents of `main` | 7 new tests fail, 81 tests pass |

One test was improved in this phase. Without the row in step 9, the AC-7 test failed with an error about the types of the assertion. It now says "step 9 has no row for the manual". It was run with the guide of `main` to see this message.

No bug was found in the texts. No product code changed, and the change touches no trust boundary, so there are no new security tests.

## What was read

| Criterion | Found |
|---|---|
| AC-1 | The introduction of `README.md` and "Works from exported logs" name AWS logs and the Okta System Log |
| AC-2 | `package.json` names both. `adapters/claude-code/README.md` and `AGENTS.md` say "exported security logs" |
| AC-3 | The introduction of `architecture.html` names both, and the heading of "Today" says "exported files" |
| AC-4 | Each new text says "exported", none speaks of a live connection, and `README.md` says that no real export was tried |
| AC-5 | Sections 1 and 2 of the PRD say that "only AWS" is true for the baseline |
| AC-6 | The table row and the text below it name the condition: a folder without a `bundle-manifest.json` |
| AC-8 | The pages say "such as", so the sentence of step 9 about other places that name Okta stays true |
| AC-10 | D-2 and D-4 are "Decided" in both pages, without a date or a person. SRC-001 no longer says "Proposed" |
| AC-11 | In the manual, only the cells of D-2 and D-4 differ from `main`. No existing check is weaker |

```ac-coverage
AC-1: read in README.md, see "What was read"
AC-2: read in the three files, see "What was read"
AC-3: read in architecture.html, see "What was read"
AC-4: read in the changed texts, see "What was read"
AC-5: read in the PRD, see "What was read"
AC-6: read in README.md, see "What was read"
AC-8: read in the changed texts and step 9, see "What was read"
AC-10: read in the PRD and the manual, see "What was read"
AC-11: npm test and comparison with main, see "What was read"
```

## Coverage notes

- The pages were not looked at in a browser again, because no page changed in this phase. `code-complete.md` records that check.
- The tests cover three places. The others can become outdated again; `requirements.md`, "Risks", accepts this. The review reads each changed file in full.
- The living system diagram is not touched: the template has a deployment phase.
- A person still has to confirm D-2 and D-4 before the merge: entry 2 of `unattended-stops.md`.
