# Test results: keep three tests from failing on a stray .DS_Store

The criteria are tested, on macOS and Linux, and no bug was found. No code changed in this phase.

## Test plan

| Criteria | What checks them |
|---|---|
| AC-1, AC-2, AC-3 | `stray-files.test.ts` for the function; the trials with real files below for the three tests that use it; for AC-3 also "writes the same files again and removes leftover ones", since the review |
| AC-4 | `stray-files.test.ts` for the names that must stay; the trials with other files |

No test was added in this phase. The review later extended one for AC-3. Implementation added the two in `stray-files.test.ts`.

## Results

Run on 2027-01-01.

| Where | Tests |
|---|---|
| This branch, macOS, Node 24.15.0: build and `npm test` | 4029 passed in 115 files |
| A copy of this branch, Linux, Node 22.24.0, no network, as a user that is not root, with the five `.DS_Store` files | 4028 passed, 1 skipped, in 115 files |
| In review, after its change to one test (`bbc6324`): this branch, macOS, build and `npm test` | 4029 passed in 115 files |
| In review, the same code in a Linux copy with its own git repository, set up as above | 4028 passed, 1 skipped, in 115 files |

The first two rows are from before that change.

Dependency audit (`npm audit`): 0 vulnerabilities. The change adds no package.

## Trials with real files

All in copies of the repository outside it. The five `.DS_Store` files were empty ones in `workflow/schemas/`, `adapters/`, `adapters/claude-code/`, `evaluation/reference-results/` and its `demo-incident/`.

| Copy and files added | Result (macOS, `npm test`) |
|---|---|
| this branch, the `.DS_Store` files | all 4029 pass |
| the code before the change, the `.DS_Store` files | the three tests named in the requirements fail, 4024 pass |
| this branch, also `a.DS_Store` in the three folders | the same three fail, 4026 pass |
| this branch, also `.hidden` there instead | the same three fail, 4026 pass |
| this branch, also `other.md` there instead | 5 fail: the same three, and two in `neutral-workflow.test.ts`, which this change does not touch |
| this branch, only the `.DS_Store` files again | all 4029 pass |

One more run, of the four test files concerned only, added a second adapter (`adapters/other-adapter/start.sh`), a leftover result (`demo-incident/leftover.json`) and a new file in `workflow/schemas/` to the `.DS_Store` files. The three tests fail, as do other tests that compare the stored results: 9 fail, 126 pass.

## Gaps and limits

- Two of the three tests have no automatic check that they use the filter. They are `workflow-safeguards.test.ts` and `generated-prompts.test.ts`; the trials show it. The test of the reference results checks it itself since the review (`code-review.md.review.md`, F2).
- `.DS_Store` was made by the test, not by the Mac file browser. The tests look only at the name.
- No `architecture-diagram.md` was drawn, and deployment is a later phase.
