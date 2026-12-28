# Test results: guidance for removing a feature

## Test plan

The criteria are in `requirements.md`. `tools/src/__tests__/guidance.test.ts`, written in implementation, covers all four, so testing added no test files. Testing ran the suite again, ran the one thing implementation had not checked (Linux with Node 22), and checked the branch merged with the current `main`.

The change touches no trust boundary: no user input, credential, file path or command handling in the product. So there are no new negative security tests.

## Results

Run on commit `05aa0d8`. The later commit holds only this instance's records.

| Run | Result |
|---|---|
| `npm run build`, `npm test` on macOS, Node 24.15.0 | exit 0; 13 files, 216 tests |
| `npm ci`, `npm run build`, `npm test` in `node:22-bookworm-slim` (Node 22.24.0, arm64), from `git archive HEAD` | exit 0; 13 files, 216 tests |
| `npm audit` | no vulnerabilities, so no new advisory |
| `guidance.test.ts` on the code before the change (merge base with `main`) | all 9 tests fail, so each one depends on the change |
| `git diff main...HEAD -- .aidlc/guidance/index.yaml` | three added lines and no other change (AC-2) |
| Build and tests on the branch merged with `main` at `5d98907`, in a temporary copy, macOS | merge has no conflict; 18 files, 450 tests, all pass |

### Run again in review

The review changed the guidance text and one test, so these were run again on commit `69b228e`, which holds both fixes, except where a row names another commit. Only this instance's records changed after `69b228e`. This also answers `code-review F4`. The runs left no log in the repository.

| Command | Where | Result |
|---|---|---|
| `npm run build`, `npm test` | macOS, Node 24.15.0 | exit 0 for each; 13 files, 216 tests |
| `npm ci`, `npm run build`, `npm test` | `node:22-bookworm-slim` (Node 22.24.0, arm64), from `git archive HEAD` | exit 0 for each; 13 files, 216 tests |
| `npm audit` | macOS | exit 0; 0 vulnerabilities |
| `npm ci`, `npm run build`, `npm test` on a merge with `main` at `f147482` | a temporary clone, macOS | merge has no conflict; exit 0 for each; 18 files, 450 tests |
| `npm ci`, `npm run build`, `npm test` on commit `db672f7` merged with `main` at `9fdbdf5`, after `main` moved (`code-review F9`) | a temporary clone, macOS | merge has no conflict; exit 0 for each; 18 files, 452 tests |

## Coverage

| Criteria | Evidence |
|---|---|
| AC-1 | `guidance.test.ts`: the five instructions, and the repository paths named in the file are the expected five and exist |
| AC-2 | `guidance.test.ts`, and the diff above for "the other entries do not change" |
| AC-3 | `guidance.test.ts`; `wc` gives 45 lines and 325 words |
| AC-4 | `guidance.test.ts` |

## Gaps

- The AC-1 test checks exact phrases, so it shows that the wording is there, not that the guidance is clear or gets followed. `design.md` accepts this.
- `.aidlc/config.yaml` sets no `verify.baseline.command`, so `aidlc verify --baseline` was not run. The same check was made by hand, as in the table.
- The merge with `main` was checked at `5d98907` and, in review, at `f147482` and `9fdbdf5`. The branch itself was not updated.

## System diagram

Not applicable here: the template has a deployment phase.
