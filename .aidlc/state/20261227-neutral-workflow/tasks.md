# Tasks

Every task leaves the build and all tests passing. A task that changes a file under `workflow/` or the preamble also runs `./adapters/claude-code/compose-prompt.sh`, and updates `docs/workflow-safeguards.md` with the old and new words. Tasks run in order, because most of them change the same prompt.

- [x] T1: Write `docs/workflow-safeguards.md` from the unchanged system prompt, guidelines, report formats and preamble, read in full, and add `workflow-safeguards.test.ts`, which passes on the old text and fails for a lost sentence, phase, loop-back rule or "stop" (AC-5, AC-7, AC-24)
- [x] T2: Move the vendor lists of `neutral-tools.test.ts` to `vendor-names.ts`, and add `vendorWordingIn()` for calls, regions, command line tools, SDKs and record fields, with tests of what it finds and does not find (AC-1)
- [x] T3: Keep digests of the two answers of `list_sources`, then add `workflow/guidance/aws.md`, `tools/src/guidance.ts` and the field `guidance`, describe it in the tool, update the two stored answers, and test all cases of the design with planted text, size and an unreadable file (AC-13, AC-14, AC-15, AC-16, AC-17, AC-19, AC-21, AC-23, AC-26)
- [x] T4: Test that the guidance is found by the compiled server when `start.sh` runs from another folder, with `workflow/` in the compiled copy, and that the Docker image gets the folder (AC-22)
- [x] T5: Add the section "Guidance for sources" to the system prompt, with a test for each of its rules (AC-18)
- [x] T6: Remove the vendor wording from the four report formats, rename `ttc-coverage.md` to `technique-coverage.md` with every reference to it, and add `neutral-workflow.test.ts` for the report formats and the guidelines, with the approved list (AC-1, AC-2, AC-4, AC-6, AC-20, AC-25)
- [x] T7: Remove the vendor wording from the system prompt and the preamble, extend the test to every file of the core workflow, and test that the generated prompt holds each file it names and no line of the guidance (AC-1, AC-3, AC-4, AC-6, AC-8, AC-15, AC-20, AC-24)
- [ ] T8: Add the first call of `list_sources` and the section "Coverage report" to the system prompt, ask for its gaps in Phase 5 and in `triage-report.md`, and test each rule in `coverage-prompt.test.ts` (AC-9, AC-10, AC-11, AC-12)
- [ ] T9: Read the five documents in full and bring them and `AGENTS.md` up to date (AC-21)
- [ ] T10: Compare every old text in `docs/workflow-safeguards.md` with `git show 0f959d2:<file>`, read the old files once more for a safeguard without an entry, and record the result in `code-complete.md` (AC-5, AC-6)
