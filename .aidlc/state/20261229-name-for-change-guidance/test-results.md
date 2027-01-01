# Test results: give the guidance on changing a feature a name that fits

All five acceptance criteria are met on macOS. Linux with Node 22 has not been run.

Tested on 2027-01-01 with Node 24.15.0.

## Test plan

"The tests" are `tools/src/__tests__/guidance.test.ts`.

| Criterion | How it was checked |
|---|---|
| AC-1 | The check and its result are in `requirements.md`, "Is the rename needed?". The session transcripts were not read again in testing; review did, with the same result. |
| AC-2 | The front matter test, the two index tests and "has its old name nowhere in use" |
| AC-3 | The same four tests, and the broken states below |
| AC-4 (unchanged) | "keeps its description and heading", added in this phase, the existing wording tests, and a comparison of the whole page with `main` |
| AC-5 (unchanged) | The two index tests, and `git diff main` on the index |

## Results

- **Build:** `npm run build` passes.
- **Tests:** 4,444 passed, 0 failed, in 115 files.
- **Dependencies:** `npm audit` reports no vulnerabilities. No package was added.
- **AC-4:** the page differs from the one on `main` in one line, `name`.
- **AC-5:** the diff of the index changes only the `file` and `name` of the page's entry.

### The tests can fail

`.aidlc/config.yaml` sets no `verify.baseline.command`, so this was done by hand, in a temporary worktree that was removed afterwards. Each row is one change to the committed code, with only `guidance.test.ts` run (18 tests).

| State | Result |
|---|---|
| As committed | All 18 pass |
| Only the file has the old name | The tests that read the page fail |
| Old name in the front matter | 1 fails |
| Old name in the index entry | 3 fail |
| An old index entry beside the new one | "has its old name nowhere in use" fails |
| An old copy of the page beside the new one | "has its old name nowhere in use" fails |
| One knowledge entry with the old name | "has its old name nowhere in use" fails |
| `on_demand: true` on the entry | 1 fails |
| Another heading | "keeps its description and heading" fails |

## Security

No trust boundary is touched: the change is a file name, an index entry, knowledge entries and a test. So there are no negative security tests.

## Findings

No fault found in this change. The tests do not show that an agent reads the page or follows it, which the requirements list as a risk.

**Merging with `20270101-specs-in-change-guidance`.** That branch now has code (`69f7caa`), which it did not when the design was tried. A trial merge into this branch, then discarded, showed:

- The page merges without a conflict, under the new name.
- `guidance.test.ts` has conflicts. In the test titles, both sets of criterion IDs have to be kept. At "keeps its description and heading", this side's new test and that side's title of the next test have to be kept.
- With this side of each conflict kept, 18 tests pass and 1 fails: "has its old name nowhere in use" names `decisions/guidance-specs-in-step-one.yaml`. That entry has to get the new name.

Whichever item is merged second has to do this.

No system diagram changed.

## Not checked

- **Linux with Node 22.** The checks on the pull request will show it.

## Coverage

```ac-coverage
AC-1: requirements.md, "Is the rename needed?"
AC-2: guidance.test.ts
AC-3: guidance.test.ts, and the broken states above
AC-4: guidance.test.ts, and the comparison of the page with main
AC-5: guidance.test.ts, and the diff of the index
```
