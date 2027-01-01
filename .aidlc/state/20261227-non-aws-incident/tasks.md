# Tasks

Tasks run in order. T1 is committed before any work on T2 begins. Every commit from T2 on leaves the build and all tests passing. On the commit of T1 one test fails, the one that reads the evidence of each key, as the requirements accept. A change to the key after T1 is a commit of its own that says what was wrong.

- [x] T1: Write `evaluation/answer-keys/larkfield-incident.json` from the design, check it with a throwaway script outside the repository, and commit it without any evidence, generator or sample report (AC-8, AC-9)
- [x] T2: Write `evaluation/generate-larkfield-incident.mjs`, generate the log and the manifest, write the README of the bundle, and test the repeatable output, the sources, the absence of AWS data and the made-up identifiers (AC-1, AC-2, AC-12, AC-17, AC-18)
- [x] T3: Test the story through the tools: the attack, the normal activity, the innocent user, the gaps, the expected fields, every indicator of the key, and that no answer gives the case away (AC-3, AC-4, AC-5, AC-6, AC-7, AC-13, AC-19)
- [ ] T4: Write the good and the weak sample report, and test their results and the two changed versions of the good one (AC-14, AC-15, AC-16)
- [ ] T5: Bring `README.md`, `docs/ARCHITECTURE.md` and `evaluation/README.md` up to date, read each in full and `docs/product/manual.html` too, test the row of the table of scopes and the size of the answers, and add the knowledge entry (AC-20, AC-21)
- [ ] T6: Confirm the order of the commits in the history, compare the branch with `main` to show that nothing else changed, run the build and all tests without a network, and write the list of key changes and the text for the pull request into `code-complete.md`, for the release plan to copy (AC-9, AC-10, AC-11, AC-22, AC-23)
