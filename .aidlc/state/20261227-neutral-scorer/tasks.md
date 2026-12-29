# Tasks: a vendor-neutral scorer that is harder to fool

Each task ends with a passing `npm run build` and `npm test`, and one commit. Details are in the named section of `design.md`.

- [x] T1: Add evidence words to the three answer keys, and prove that nothing else in them changed (AC-14, AC-20)
- [x] T2: Refuse a key without evidence words or thresholds, with exit code 2 (AC-11)
- [x] T3: Give the points of a technique only for its ID and evidence in one passage (AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-15, AC-16)
- [x] T4: Find secrets of any vendor, outside `score.ts`, and show that a new vendor needs only a key (AC-9, AC-10, AC-12, AC-13, AC-19)
- [ ] T5: Keep the time in step with the length of the report, and check that the other results are as before (AC-21, AC-22)
- [ ] T6: Document the rules, the limits and the scores before and after (AC-17, AC-18)

## Notes

- **T1:** section 1. Edit the keys by hand, because they are formatted differently. Remove the three keys from `current-names.test.ts`, with the code for the sentence of the demo key.
- **T2:** section 2. Comes before T3, so that T3 can rely on the words.
- **T3:** section 3. Includes `currentId()` in `catalog/lookup.ts` and the export of `plain()`.
- **T4:** section 4. Includes the export of `MARKER` in `hide.ts`. The check for vendor names passes only once the patterns have moved.
- **T5:** section 5. Before the change, keep a copy of the old `obeyed.ts` outside the repository, and compare both on random texts afterwards. Take the expected results of `unchanged-scores.test.ts` from the scorer at `efc2ed3`, not from the new one.
- **T6:** section 6. Run the command itself for each sample report and for a key without evidence words, and compare with the README.
- The tasks run one after another: most of them change `score.ts`.
