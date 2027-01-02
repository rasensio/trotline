# Tasks

Tasks run in order. T2 is committed before any work on T3 begins. Every commit leaves the build and all tests passing, except the commit of T2: there the test that reads the evidence of each key fails, as the requirements accept. A change to the key after T2 is a commit of its own that says what was wrong.

- [x] T1: Add the required link to the scorer: the field of the key and its check, `evaluation/links.ts`, the result and its print, and `evaluation/__tests__/links.test.ts` with an invented vendor (AC-13, AC-14, AC-17)
- [ ] T2: Write `evaluation/answer-keys/wexcombe-incident.json` from the design, check it with a throwaway script outside the repository, and commit it without any evidence, generator or sample report (AC-10, AC-11)
- [ ] T3: Write `evaluation/generate-wexcombe-incident.mjs`, generate both logs and the manifest, write the README of the bundle, and test the repeatable output, the sources and scopes, and the made-up identifiers (AC-1, AC-6, AC-18, AC-20, AC-21)
- [ ] T4: Test the story through the tools: the attack, the facts that link the names, both searches by actor, the normal activity, the innocent person, the gaps, every indicator of the key, and that no answer gives the case away (AC-2, AC-3, AC-4, AC-5, AC-7, AC-8, AC-19, AC-22)
- [ ] T5: Write the good sample report and the one without the link, and test their results and the two changed versions of the good one (AC-15, AC-16, AC-17)
- [ ] T6: Merge `main`, bring `docs/ocsf-okta-mapping.md`, `evaluation/README.md`, `README.md` and `docs/ARCHITECTURE.md` up to date, read each in full, test what they say and the size of the answers, and add the knowledge entries (AC-9, AC-23, AC-24)
- [ ] T7: Confirm the order of the commits in the history, compare the branch with `main` to show that nothing else changed, run the build and all tests without a network, and write the list of key changes and the text for the pull request into `code-complete.md`, for the release plan to copy (AC-11, AC-12, AC-25, AC-26)
