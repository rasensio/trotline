# Deployment record: correct three spec sentences about list_sources

## Release plan

### What is released

A correction of three requirements in `.aidlc/specs/`, the files that say what the system does today:

- **"Claude Code is the only supported host"** and **"Detect changes in tool answers"** say ten tools instead of nine.
- **"Count records that could not be read"** says that four tools never have `coverage`. `list_sources` gives the counts in the entry of each source instead. `get_original`, `inventory_search` and `catalog_lookup` do not give them.

No code, guide, prompt, test, dependency or version number changes, so nothing is deployed and nobody has to update anything.

### Where it takes effect

The GitHub repository `rasensio/trotline`. The pull request holds only the records of this item and two entries in `.aidlc/knowledge/decisions/`. **The spec itself changes at the close-out, after the merge,** when the delta in `requirements.md` is folded into it.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. At the last check in review, `main` was at `0f959d2` and included `20261227-compact-results`, which this branch does not have. A trial merge had no conflict.
2. Open the pull request from `feat/20261229-spec-text-for-list-sources` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20261229-spec-text-for-list-sources` and commit the result on `main`.

If another item adds a tool or changes one of the three requirements before step 5, stop before the fold: the delta then needs an amendment. The fold itself refuses a requirement whose text has changed, but it does not notice a new tool.

## Rollback

Revert the close-out commit that folded the delta. That restores the old sentences, which are untrue. Reverting the merge commit removes only the records. No program or evidence file is affected. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- After the close-out, the three requirements in `.aidlc/specs/` have the text of the delta, and `.aidlc/specs/archive/` has a file for this item.

There is nothing to monitor.

## Checklist

| Check | State |
|---|---|
| Build and tests on this branch, macOS, Node 24.15.0 | pass, 2,368 tests, on de114ec |
| Build and tests on a trial merge with `main` at `0f959d2` | pass, 2,485 tests; see `test-results.md`, "After `main` moved" |
| The delta is true of the merged code | yes, see the same section. The server lists 10 tools, both bundles have stored results of 10, and calls to all ten tools on three bundles agree with the text about `coverage` |
| The fold on the trial merge | succeeds. The three `Base` revisions match, and only the agreed text and the "Last changed by" lines change |
| Dependencies | unchanged; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none in `tasks.md` |

## Docs

- No page applied. The guides already describe the ten tools and the four without `coverage`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change corrects the text of the spec and ships no package, image or service.
