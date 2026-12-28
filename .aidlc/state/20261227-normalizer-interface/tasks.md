# Tasks

- [x] T1: Add `tools/src/normalizer.ts` with the documented interface and `normalizeRecord`, and `normalizer.test.ts` with stand-in normalizers (AC-1, AC-2, AC-3, AC-5, AC-6, AC-7, AC-8)
- [x] T2: Move `reachedFrom` to `tools/src/__tests__/imports.ts`, and add the vendor-name test with examples that must fail and must pass (AC-4, AC-16)
- [ ] T3: Add the Okta fixtures and the test of their event types, domains, addresses and field names (AC-9, AC-10)
- [ ] T4: Add the Okta trial converter, and the test of its meaning, validity, missing fields, outcomes and lack of workarounds (AC-11, AC-12, AC-13, AC-14)
- [ ] T5: Run the build and all tests on macOS and on Linux with Node 22, confirm that `evaluation/reference-results/`, `evidence/` and `package.json` match `main`, and break each new check once to see it fail (AC-15, AC-16)
