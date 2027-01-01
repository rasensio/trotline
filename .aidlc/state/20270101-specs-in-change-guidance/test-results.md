# Test results: name the specs in the guidance on changing a feature

All five criteria pass. No bug was found, and no code or page text changed in this phase.

## Test plan

The tests are in `tools/src/__tests__/guidance.test.ts`, written during implementation. This phase ran the build, the whole suite and the dependency audit, and ran the test file again against wrong copies of the page.

| Criterion | Test |
|---|---|
| AC-1 | "says in the list of step 1 what belongs in the spec delta"; "names only repository files that exist" |
| AC-2 | The first of those two, which reads only the list of step 1. Also shown by the wrong pages below. |
| AC-3 | "fits on one page" |
| AC-4 | The checks of the phrases that were there before |
| AC-5 | "keeps its file and name in the index"; "says in its front matter when to read it". The second reads only the sentence that starts with "Read when". That the first sentence of the description is unchanged was checked by reading the diff. |

## Results

| Check | Result |
|---|---|
| `npm run build` | passes |
| `npm test` | 4,443 tests in 115 files pass |
| `npm audit` | 0 vulnerabilities; `package.json` and the lock file did not change |
| Size of the page | 50 lines and 448 words (`wc`) |

The 17 tests of `guidance.test.ts` were run in a copy of the repository in the scratch folder:

| Page | Failed tests |
|---|---|
| As delivered | none |
| As on `main` | the new test, the list of paths |
| Line removed | the new test, the list of paths |
| Line without `.aidlc/specs/` | the new test, the list of paths |
| Line without the part on the spec delta | the new test only |
| Line moved to step 2 | the new test, the list of paths |
| Same words in a paragraph of step 1, not in the list | the new test, the size limit |

## Coverage notes

- **AC-4, meaning of shortened text:** a test cannot judge this. The diff against `main` was read: the two joined list lines keep every item, and the two shortened explanations keep their instructions.
- **Baseline check:** `verify.baseline` is not set, so none ran. The "As on `main`" row shows that the new test fails without the change.
- **Security tests:** the change touches no trust boundary, so there are none to add.
- **Not covered:** no test shows that readers follow the new line. The requirements name this risk.
- **System diagram:** none was drawn for this item.

## Manual checks

None.
