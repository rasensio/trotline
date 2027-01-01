# Tasks

Every task leaves the build and all tests passing.

- [x] T1: Export `PRESIGNED_URL_FIELDS` from `tools/src/secrets/kinds.ts`, add `showsPresignedValue` to `evaluation/secrets.ts` with its comment at the top, bring the two forms back into `report-secrets.test.ts`, add the texts that count and that do not, and show once that the test fails with `evaluation/secrets.ts` of `2a99dfa` (AC-1, AC-2, AC-3, AC-4, AC-5, AC-9, AC-10, AC-11)
- [x] T2: Add the hostile reports with the two names to `unchanged-scores.test.ts`, and confirm that the sample results there are unchanged (AC-7, AC-8)
- [ ] T3: Take the presigned URL out of "What the scorer cannot judge" in `evaluation/README.md`, make `scorer-docs.test.ts` fail when it comes back, and update the knowledge entry `scorer-uses-the-shared-secret-kinds` (AC-6)
