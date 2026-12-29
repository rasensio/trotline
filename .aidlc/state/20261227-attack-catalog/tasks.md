# Tasks: build the technique catalog from official ATT&CK data

Each task ends with a passing `npm test` and one commit. Details are in the named section of `design.md`.

- [x] T1: Reduce the official data and write the build command, tested with a made-up source (AC-1, AC-2, AC-3, AC-4, AC-7, AC-22)
- [x] T2: Run the command and commit the catalog with MITRE's licence, and test its content (AC-5, AC-6, AC-7, AC-19, AC-24)
- [x] T3: Load both files and answer lookups by ID, event and tactic, and write the stored results again (AC-8, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17, AC-23, AC-24, AC-25, AC-26)
- [x] T4: Print the same answers in `npm run catalog:list` (AC-18)
- [ ] T5: Describe the catalog, the command and the licences in the documents and `NOTICE` (AC-1, AC-20, AC-21)

## Notes

- **T1:** section 1. New files `attack-source.ts`, `reduce.ts`, `update.ts` and `catalog-update.test.ts`, the types of `attack.json`, the script `catalog:update`, and `.gitignore`.
- **T2:** section 2. Needs the network once, for the command and for `LICENSE.txt` of the tag `v20.2`. Compare both checksums with `design.md`. Run the command twice and check that `git status` shows no difference after the second run. Add the lines of `NOTICE` for the new files here, so that no commit has MITRE's data without them.
- **T3:** sections 3, 4 and 6. `list.ts` must still compile, so it moves to the new functions here with its output as before; T4 adds the rest. Before the commit, check that only `event.json` and `tactic-id.json` of `catalog_lookup` differ in `evaluation/reference-results`. Includes the rows in `docs/ocsf-aws-mapping.md`, the two frozen comparisons, `vendor-names.ts` and the case in `ocsf-isolation.test.ts`.
- **T4:** section 5.
- **T5:** section 7. Do not change `workflow/guidance/aws.md` or the prompt.
