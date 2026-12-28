# Deployment record: originals, missing fields and unreadable records

## Release plan

### What is released

- **An ID for every event, and a ninth read-only tool.** Each event and finding has `original.id`. `get_original` returns the unmodified record for that ID.
- **Named gaps.** A value that the log did not supply is shown as `not provided by source`, and a list next to the event names the field. A value that cannot be read is shown as `not readable`. `evidence_aggregate` counts events without the value in a group of their own, and five filters find them by the same words.
- **`coverage`.** When a source has records that could not be parsed, are of an unknown kind or have no usable time, every answer from it gives their number.
- **Lower `limit` values** in the Claude Code adapter, so that answers with gaps still fit: 40 instead of 50 for flow logs, and 22 instead of 30 for DNS.
- **Tests, stored answers and docs** for all of this.

There is no new dependency, version number, package or published image, so nothing is deployed.

### Differences in the stored answers

`evaluation/README.md` asks for a review and approval of these before the merge. The comparison with the answers of `80a21ba` covers all 199 stored files and found no other difference: counts, order, filter matches and group totals are the same.

| Kind of difference | Files |
|---|---|
| An `id` on each event, as `original.id` | 129 |
| `not provided by source` in place of `-` | 11, all from `s3_access_search` |
| The list `notProvided` | 11, the same files |
| New files for `get_original` | 12 |

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and restart the server. No setting and no evidence file has to change.

A script that reads the answers has to expect these changes. `docs/ocsf-aws-mapping.md`, "Answers that changed to report originals and gaps", lists each one:

- `not provided by source` in place of empty text, `-` or `null`, and in place of the stand-ins `unknown` (`principal`), `0` (`severity`) and `Management` (`eventCategory`).
- Text, also `not readable`, in fields that otherwise hold a number or true/false.
- In `evidence_aggregate`, the key `not provided by source` with `gap`, in place of empty text or `unknown`.

### Steps, in order

1. **A person approves the four kinds of difference above.** This is question 2 in `requirements-questions.md`. The work is built as if the answer were yes, but nobody has given it.
2. Bring the branch up to date with `main`. Whatever runs this instance does this and the next steps, not the review session. See "Conflict with `main`" below.
3. Open the pull request from `feat/20261227-evidence-honesty` to `main`.
4. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
5. Merge, once step 1 is done.

### Conflict with `main`

`20261228-failed-sign-ins-in-errors-only` merged while this branch was in progress. The two conflict in one file, `docs/ocsf-aws-mapping.md`, section "Where results would differ from today", in two places. Both sides only added text there.

- **Resolution:** keep both tables. The introduction has to describe all of them. Where it says "the third table", it means "Answers that changed to report originals and gaps".
- **Tried on 2026-12-28** in a separate copy, with `main` at `85481b9`, keeping both sides: the build and all 1250 tests passed, stored answers included. So `npm run reference:update` is not needed for this merge.
- `compare-answers.mjs` compares with `80a21ba`, which is older than that change. After the merge, the stored answer it changed (`evidence_aggregate`, `errors-only`) can show up as a further difference. That one comes from `main`.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy and restart the server. That restores the tools, the stored answers, the prompt and the docs together. The change writes no data and alters no setting or evidence file, so nothing else needs undoing. The revert has not been rehearsed. Later items will use the IDs; any that has merged by then has to be reverted first.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run includes the stored answers for both sample bundles.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Stored answer differences approved by a person | **open**, step 1 |
| Build and tests on macOS (Node 24) and Linux (Node 22) | see `code-review.md` for the final code |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | see `code-review.md` |
| Code review, security included | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- Updated during implementation: `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, two pages in `docs/product/`, the guides in `workflow/` and the Claude Code adapter with its generated prompt.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
