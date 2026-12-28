# Tasks

- [x] T1: Make `errorsOnly` read `status_id` in `local-bundle.ts`, with the tests in `demo-incident.test.ts`, `aws-answers.test.ts` and `incomplete-records.test.ts`, and update the stored results (AC-1, AC-2, AC-3, AC-6, AC-7, AC-8, AC-9)
- [x] T2: Change the description of `errorsOnly` in `tools.ts` and the comment in `types.ts`, with a test of the description in both tools (AC-4)
- [x] T3: Update `docs/ocsf-aws-mapping.md` and `ocsf-mapping.test.ts`: the filter's note, the first sentence, and the row under its new heading (AC-5)
- [ ] T4: Run the build and all tests, and confirm with `git diff` that `evidence/` is unchanged and that only `demo-incident/evidence_aggregate/errors-only.json` changed in the stored results (AC-3, AC-8, AC-10)
