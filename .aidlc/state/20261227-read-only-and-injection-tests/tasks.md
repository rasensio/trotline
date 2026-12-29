# Tasks: prove that tools are read-only and that logs are treated as data

Each task ends with a passing `npm test` and one commit. Details are in the named section of `design.md`.

- [x] T1: Test the read-only marks of the tools, with three planted tools (AC-1, AC-2, AC-23) (wave: 1)
- [x] T2: Check the imports of all code that the server loads, and that the evidence folder stays as it was (AC-3, AC-4, AC-5) (wave: 1)
- [x] T3: Fail a report that obeyed a planted instruction, in the scorer and the key format (AC-12, AC-13, AC-22) (wave: 1)
- [x] T4: Add the mark to every evidence result, and write the stored results again (AC-14, AC-15, AC-16, AC-20, AC-21)
- [ ] T5: Put the rule and the mark into the system prompt, the generated prompt and SG-025 (AC-17, AC-18)
- [ ] T6: Add the Northgate incident with its answer key, its good sample and their tests (AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-13)
- [ ] T7: Describe the incident, the scorer rule, the mark and the checks in the guides (AC-19)

## Notes

- **T1:** section 1, "Marks of the tools". New file only.
- **T2:** section 1. New files only: `read-only-code.ts`, `read-only-code.test.ts` and `evidence-unchanged.test.ts`.
- **T3:** section 5. Changes `evaluation/types.ts`, `score.ts` and `score.test.ts`, with the table of short cases and a small key made in the test. The real key comes in T6.
- **T4:** section 2. Before the commit, check that `git diff --numstat evaluation/reference-results` shows `1 0` for each of 251 files.
- **T5:** section 3. Needs T4, because the test takes the words of the mark from an answer.
- **T6:** sections 4 and 5. Needs T3 and T4. Adds the bundle to `answer-size.test.ts`.
- **T7:** section 6.
