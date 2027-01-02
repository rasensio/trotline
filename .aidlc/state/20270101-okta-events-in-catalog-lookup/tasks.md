# Tasks

Every task leaves the build and all tests passing, and changes no file under `evidence/`, `evaluation/` or `catalog/packs/`. (The testing phase later changed one test title in `evaluation/__tests__/`.) Tasks run in order.

- [x] T1: Index each link of the Okta pack also with `Okta:` before its event in `catalog/load.ts`, correct the comments in `catalog/` that say how an event is matched, and test every form, the wrong services, hostile texts, `otherEvents` and `catalog:list`. Change the test of code-review F9 and the two places in `docs/ocsf-okta-mapping.md` with it, because that test reads the document (AC-1, AC-3, AC-4, AC-5, AC-6, AC-8, AC-12, AC-14)
- [x] T2: Change the description of the argument `event` in `tools/src/tools.ts`, and test that each example in it returns a technique and that no tool names a vendor (AC-2, AC-13)
- [x] T3: Correct `workflow/README.md` and `catalog/README.md`, read every other file in "Files that describe the lookup" in full, update the knowledge entry of the Okta pack, and list the files read in `code-complete.md` (AC-7, AC-9)
- [x] T4: Run the whole test suite, and confirm that no stored or frozen answer, pack, evidence file or package differs from `main` (AC-10, AC-11)
