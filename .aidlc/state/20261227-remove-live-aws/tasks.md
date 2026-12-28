# Tasks

- [x] T1: Remove the live backend, its dependencies and its test cases, refuse `SEC_BACKEND=aws`, and correct the comments and tool descriptions in `tools/src/` and `package.json` (AC-1, AC-3, AC-4, AC-10, AC-14)
- [ ] T2: Add the check that no source file imports an AWS package, and that neither package file lists one (AC-1, AC-2)
- [ ] T3: Remove AWS from the launcher, let it start without `HOME`, and test the real server and launcher in a compiled temporary copy (AC-3, AC-4, AC-6, AC-15)
- [ ] T4: Replace the live options of `start.sh` with a refusal, and test it with a stand-in `claude`; check that no code reads an `AWS_*` variable (AC-5, AC-7, AC-16)
- [ ] T5: Delete the three AWS guides and correct `README.md`, `docs/ARCHITECTURE.md` and the Claude Code adapter guide (AC-8, AC-9, AC-11, AC-12)
- [ ] T6: Correct the workflow guide, the prompt preamble and generated prompt, the manual and the architecture page (AC-10)
- [ ] T7: Add the guide tests for removed names, live wording and links (AC-8, AC-9, AC-10, AC-11, AC-12)
- [ ] T8: Run the build and all tests, confirm that the reference results and `evidence/` match `main`, and break each new check once to see it fail (AC-13, AC-14)
