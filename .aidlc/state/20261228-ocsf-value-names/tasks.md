# Tasks

- [ ] T1: Read the names in `build-schema.ts` and stop when one is missing, with captions added to the made-up source in `ocsf-schema.test.ts` and tests of inherited, overridden, class, category, type and missing names (AC-1, AC-2, AC-4)
- [ ] T2: Rebuild `third_party/ocsf/schema.json` from the pinned commit, correct `README.md` and `NOTICE`, and test the names in the stored copy and the statements in both documents (AC-1, AC-2, AC-3, AC-5, AC-10)
- [ ] T3: Add `namesIn` in `tools/src/__tests__/ocsf/names.ts`, and `ocsf-names.test.ts` (AC-7, AC-8)
- [ ] T4: State the expected names in both tables of `okta-normalizer.test.ts`, and compare them before the validator runs (AC-6, AC-7, AC-8)
- [ ] T5: Run the build and all tests, rebuild once more to see no difference, compare the old and new `schema.json` without the names, and confirm that `types.ts`, the validator and the code of the server do not differ from `main` (AC-3, AC-9, AC-10, AC-11)
