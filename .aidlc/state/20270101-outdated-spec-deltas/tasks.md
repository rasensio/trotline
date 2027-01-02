# Tasks

Every task leaves the build and all tests passing, and changes only files under `tools/src/__tests__/`. Tasks run in order.

- [x] T1: Write `spec-deltas.ts` with `revisionOf`, `requirementsOf` and `entriesOf`, and in `spec-deltas.test.ts` the tests of spaces, blank lines, letter case, bold text and code blocks, and the comparison with every file in `.aidlc/specs/archive/` (AC-6)
- [ ] T2: Add `outdatedEntries` with its three messages, the test of the repository, the tests of faulty and of skipped instances in temporary folders, and the test of the imports (AC-1, AC-2, AC-3, AC-5, AC-7, AC-8)
- [ ] T3: Store the five files of `fbb720f` unchanged in `fixtures/outdated-spec-delta/`, and add the test that only the Okta entry is reported (AC-2, AC-4)
- [ ] T4: Compare the revisions of all requirements with `aidlc spec show`, put an outdated entry into a copy of the repository and record what `npm test` prints, run the new test file in a copy without `aidlc` in the path and without `.git`, and run the build and the whole `npm test` (AC-2, AC-5, AC-6, AC-7)
