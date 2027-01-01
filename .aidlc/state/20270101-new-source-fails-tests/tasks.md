# Tasks

Every task leaves the build and all tests passing, and changes no file under `evidence/`, no stored or frozen answer and no product code. Tasks run in order.

- [x] T1: Compare only the six sources of that time in `before-bundle-manifest.test.ts`, and correct its comment and its paragraph in `evaluation/README.md` (AC-1, AC-7, AC-8)
- [x] T2: Change `guidance-for-sources`, `list-sources`, `hide-answers`, `manifest-loading` and `filter-values` (all `.test.ts`) as the design says, with the new test of the sources in `GUIDES`, and correct their comments (AC-2, AC-4, AC-5, AC-7, AC-9)
- [x] T3: Write `docs/adding-a-source.md` with the three test files and their steps, link it from `README.md`, `docs/ocsf-okta-mapping.md` and the comment in `sources.ts`, and correct the text after the table of design faults (AC-3, AC-7)
- [x] T4: Write `new-source.test.ts`, which registers a made-up source in two temporary copies and compares the failing tests with the document, before and after the steps. Show that it fails when a row of the table is missing or too many, and record the time of three runs of `npm test` (AC-3, AC-4, AC-5, AC-6)
- [ ] T5: In copies, put in each fault of AC-8 and AC-9 and record which test fails, run every test with the made-up source before and after the steps, read the changed documents and comments in full for text that no longer holds, and confirm with `git diff main` that no evidence, answer or product code changed except comments (AC-2, AC-4, AC-6, AC-7, AC-8, AC-9, AC-10)
