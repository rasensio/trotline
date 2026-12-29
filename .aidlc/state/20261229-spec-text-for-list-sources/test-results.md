# Test results: correct three spec sentences about list_sources

## Test plan

The change is the spec delta in `requirements.md`. No code changes. No test was added to `npm test`, as decision 1 of `design.md` says: the spec changes only at the close-out. So the criteria were checked by hand on this branch, and the existing tests cover the behaviour that the new text describes.

## Results

On macOS with Node 24.15.0, on 0b6dd5a, after `npm run build`. All pass.

| Check | Result | Criteria |
|---|---|---|
| `npm test` | 2,368 tests in 63 files pass | |
| `npm audit` | 0 vulnerabilities | |
| An MCP client lists the tools of the built server | 10 | AC-1 |
| Folders in `evaluation/reference-results/` | 10 for each of the two bundles | AC-1 |
| All ten tools called on `incomplete-bundle`, on `sample-incident`, and on a temporary copy of the first with the sample snapshot plus two records of an unknown kind | See below | AC-2, AC-3 |
| `aidlc spec fold` on a copy of `.aidlc/` outside the repository, then `git diff --word-diff` | The three `Base` revisions match. "nine" becomes "ten" twice, the sentence about `coverage` gets its exception and two sentences follow it, the three "Last changed by" lines change, and the fold adds its archive file. Nothing else differs. | AC-1, AC-4 |
| `git diff --name-only main...HEAD -- tools/src workflow adapters` | Lists nothing | AC-5 |

The calls:

- `list_sources`, `get_original`, `inventory_search` and `catalog_lookup` never had `coverage`, also when their source had records that could not be read.
- The six search tools had `coverage` on the two bundles with such records, as a list in `evidence_search` and `evidence_aggregate`. On `sample-incident`, which has none, no answer had it.
- Each entry of `list_sources` for a source that it could read had the counts that apply, also when zero. The snapshot had only the count of unknown kinds. The absent snapshot had none.

A failed source was not called here. `tools/src/__tests__/list-sources.test.ts`, "is failed when its file cannot be loaded", checks that its entry has no number.

## After `main` moved

The checks above ran on the tools of `e17e93f`. `20261227-compact-results` was then merged into `main`, and it changes five of the six search tools. So review repeated the checks on a trial merge of `370eb34` with `main` at `0f959d2`, in a clone outside the repository. All pass.

| Check | Result | Criteria |
|---|---|---|
| Merge | no conflict | |
| `npm run build`, then `npm test` | 2,485 tests in 67 files pass | |
| Tools that an MCP client lists | 10 | AC-1 |
| Folders in `evaluation/reference-results/` | 10 for each of the two bundles | AC-1 |
| All ten tools called on the same three bundles | As in "The calls" above. The second page of `evidence_search`, which the new cursor gives, has `coverage` too. | AC-2, AC-3 |
| `aidlc spec fold`, then `git diff --word-diff` | The three `Base` revisions match, and the differences are the same as above | AC-1, AC-4 |

A count on this branch alone, as `design.md` plans, cannot see a tool that another item adds on `main`. The count on the merged code can.

## Security

No trust boundary is touched, so no negative security test was added.

## Coverage

```ac-coverage
AC-1: tools counted through an MCP client and in the stored results; folded text read (table above)
AC-2: all ten tools called on three bundles; failed source in list-sources.test.ts
AC-3: get_original, inventory_search and catalog_lookup called on three bundles
AC-4: fold on a copy and word diff (table above)
AC-5: git diff of tools/src, workflow and adapters lists nothing
```

## Not checked

A real Claude Code session. That the adapter offers all ten tools was read in `adapters/claude-code/start.sh`.

## System diagram

Not applicable: this instance drew no diagram.
