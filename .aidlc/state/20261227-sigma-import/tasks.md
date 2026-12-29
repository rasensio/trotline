# Tasks: suggest mapping pack entries from Sigma rules

Each task ends with a passing `npm run build` and `npm test`, and one commit. Details are in the named section of `design.md`.

- [x] T1: Leave entries that are not reviewed out of every lookup (AC-18, AC-19, AC-25, AC-26)
- [ ] T2: Check the mark, the licence, `NOTICE` and links in two packs in `npm test` (AC-20, AC-22, AC-23)
- [ ] T3: Read the events and techniques of one Sigma rule (AC-4, AC-5, AC-8, AC-10)
- [ ] T4: Find, read and parse rule files safely, with the package `yaml` (AC-13, AC-15, AC-27)
- [ ] T5: Write the suggestions with `npm run catalog:suggest`, and list what was skipped (AC-1, AC-2, AC-3, AC-6, AC-7, AC-9, AC-11, AC-12, AC-14, AC-16, AC-17)
- [ ] T6: Describe the command, the review and the text for `NOTICE` (AC-1, AC-21, AC-22, AC-24)

## Notes

- **T1:** sections 1 and 3. Types, `isInUse` and `notReviewed` in `load.ts`, and `mapping-packs-review.test.ts` with a made-up pack in `fixtures/packs/`. `npm run reference:update` must change nothing.
- **T2:** section 4. Change the sentence "The links of a source are all in one pack" in `catalog/README.md` and its test here, because the new check replaces it.
- **T3:** section 2, "Reading one rule". `sigma-rule.ts` takes a `Map` and needs no parser, so its tests build the maps in code.
- **T4:** section 2, "Finding and reading files". Install with `npm install --save-dev --save-exact yaml@2.9.1`, and check that only this package is added to `package-lock.json` and no other version moves. Run `npm audit`. Tests make the hostile files: too large, too many aliases, deep nesting, `__proto__`, a link in a folder.
- **T5:** section 2, "Naming the event" and "Joining and writing". The test of AC-11 uses `cloudtrail:StopLogging`, and `DeleteLogGroup` of `logs.amazonaws.com` for the second name.
- **T6:** section 5. A test takes the text for `NOTICE` from `README.md` and runs `noticeProblems` on it. Update the entry "Technique catalog" in the knowledge graph.
