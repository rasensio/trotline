# Tasks

- [x] T1: Add the OCSF version, `buildSchema` with its tests, and the schema copy with its licence and README in `third_party/ocsf/`; repeat the comparison with the official server (AC-2, AC-8, AC-16)
- [x] T2: Add `generateTypes`, the `ocsf:update` command and the generated event types, with the version, up-to-date and `@ts-expect-error` tests (AC-1, AC-2, AC-3, AC-8)
- [ ] T3: Add the validator, a valid example of each class, and a failing event for each rule (AC-4, AC-5, AC-6, AC-7, AC-8)
- [ ] T4: Write the class rules, profiles, tool tables and required-field tables in `docs/ocsf-aws-mapping.md`, checking the IAM lists against the IAM API reference (AC-3, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15)
- [ ] T5: Add the test that compares the mapping document with the tools, the evidence and the schema (AC-3, AC-9, AC-10, AC-11, AC-12, AC-14)
- [ ] T6: Add the OCSF section to `NOTICE`, copy the licence into the Docker image, link the document from `README.md`, and test the notice and that the server loads none of the test-only files (AC-16, AC-18)
- [ ] T7: Run the build and all tests, confirm that the reference results and `evidence/` match `main`, and break each new check once to see it fail (AC-17, AC-18)
