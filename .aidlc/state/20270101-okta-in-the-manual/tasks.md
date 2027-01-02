# Tasks

Every task leaves the build and all tests passing, and changes no product code and no existing test. Tasks run in order.

- [ ] T1: Write the new text in `docs/product/manual.html` in every place the design names, compare the page with `main` by words, section IDs and links, and look at it at 375 pixels and at full width (AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-8)
- [ ] T2: Write `tools/src/__tests__/manual-docs.test.ts` with the check of the row "Evidence" and the cases that show it fails, run it against the manual of `main` to see it fail there, and run `npm test` (AC-7, AC-8)
