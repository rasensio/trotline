# Tasks

Tasks run in order. Every commit leaves the build and all tests passing. This worktree has no installed packages: run `npm ci` first.

- [x] T1: Store the prompt of the published runs as `evaluation/runs/prompt-f6a7ce7.md`, before the prompt changes, and make "code-review F4" in `published-runs-docs.test.ts` read it and check its Git ID (AC-3)
- [x] T2: Put the new examples and the rule about names into the three report formats, remove both sentences about plain words, generate the prompt again, write `tools/src/__tests__/prompt-examples.test.ts` with its proof on the stored prompt, and update `neutral-workflow.test.ts` and `current-tactics.test.ts` (AC-1, AC-2, AC-4, AC-5, AC-8, AC-11, AC-12)
- [x] T3: Add the step about what each log covers to Phase 4, generate the prompt again, add SG-196 to `docs/workflow-safeguards.md`, update `workflow-safeguards.test.ts`, and test the step in `prompt-examples.test.ts` (AC-6, AC-11)
- [ ] T4: Correct `evaluation/runs/README.md` and `evaluation/README.md` as the design says, with the finding of AC-7 and the hint in the advice for AWS, and hold the new wording in `published-runs-docs.test.ts` (AC-3, AC-7, AC-9)
- [ ] T5: Read every file under "Files that describe the examples" in full and correct what became untrue, compare the branch with `main` to show that the evidence, keys, runs, samples, stored answers and scorer did not change, and run the build and all tests (AC-9, AC-10, AC-11)
