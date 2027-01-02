# Tasks

Tasks run in order, and each is a commit of its own. The build and all tests pass after every commit. T1 comes before T2, so that the key never has the new words without the check for another person.

- [x] T1: Leave out a person who is named only by a relation in `evaluation/links.ts`, correct the comment at its top, and add to `evaluation/__tests__/links.test.ts` the sentences about another person, those that still count beside one, and the hostile texts for the new pattern (AC-5, AC-9, AC-12)
- [x] T2: Add the 15 link words of the design to `evaluation/answer-keys/wexcombe-incident.json`, in a commit that changes no other file and says what was wrong, and check that nothing but `linkWords` differs (AC-7, AC-11)
- [x] T3: Test the real key in `evaluation/__tests__/wexcombe-incident.test.ts`: the 12 and the 5 sentences, a denial and a doubt of each new form, the six sentences about another person, the good report with each of the nine sentences, and the hostile texts (AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-12)
- [x] T4: Bring "A key that requires a link" and step 6 of "Adding a scenario" in `evaluation/README.md` up to date, read the file in full, and correct the knowledge entry `required-link-check` (AC-8)
- [ ] T5: Confirm that no existing test sentence changed and that every sample report keeps its result, run the build and all tests, and write the list of key changes and the text for the pull request, with the merge commit, into `code-complete.md` for the release plan to copy (AC-7, AC-9, AC-10)
