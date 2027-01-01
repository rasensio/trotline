# Tasks

Every task leaves the build and all tests passing. This worktree has no `node_modules`, so run `npm ci` first.

- [x] T1: In `tools/src/secrets/hide.ts`, split `BEFORE_VALUE`, add `closingMarks`, `codeAt` and reading a short value again, and correct the comments; add `hide-markdown-names.test.ts` with the forms, the values in quotes and backticks, the encoded forms, the values that are no secret, and a name as the value; add the masked values and the names without a sign to `HARMLESS` (AC-1, AC-2, AC-3, AC-4, AC-5, AC-7, AC-8, AC-9, AC-10)
- [ ] T2: Add the hostile pieces to `hide-text.test.ts` and `hide-json.test.ts` (AC-6)
- [ ] T3: Make sure that `report-secrets.test.ts` has a password after a marked name among the texts that do not count, and confirm that `evaluation/reference-results/` is unchanged (AC-11, AC-12)
- [ ] T4: Say in `docs/ARCHITECTURE.md`, "Hiding secrets", that a name also counts in bold or in backticks (AC-1, AC-2)
