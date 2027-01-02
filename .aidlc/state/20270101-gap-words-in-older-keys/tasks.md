# Tasks

Tasks run in order. Every commit leaves the build and all tests passing. This worktree has no installed packages: run `npm ci` first.

- [x] T1: Make the checksums in `evaluation/__tests__/answer-keys.test.ts` leave out gap words too, with the values from the design, while the keys are unchanged, and correct the comment and the test name (AC-9)
- [ ] T2: Put the words of `gap-words.json` into the three AWS keys and write `evaluation/__tests__/gap-words.test.ts` with the reports without gaps, the known texts, the cut sample reports, the demo text and the sentences for each gap. Confirm that the new tests fail with the old words (AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-8, AC-9)
- [ ] T3: Add "Writing gap words" to `evaluation/README.md`, with its link, the line on what the scorer cannot judge and the new file in the list, read the page in full, and test the section in `scorer-docs.test.ts` (AC-7)
- [ ] T4: Score the texts of `gap-texts.json` with the real scorer and write the figures into `code-complete.md`, with any difference from the design, compare the branch with `main` to show that the Larkfield key, the scorer, the evidence and the sample reports did not change, and run the build and all tests (AC-8, AC-10)
