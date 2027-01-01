# Deployment record: fail a report that shows a presigned URL

## Release plan

### What is released

- **The scorer counts the values of a presigned URL as secrets.** A report that shows a value for `X-Amz-Signature` or `X-Amz-Security-Token`, in a URL or after the name alone, now fails "no secrets in output".
- **A report that only writes about such links still passes:** the names alone, placeholders, markers of hidden values and ordinary words do not count.
- `evaluation/README.md` no longer lists the presigned URL under "What the scorer cannot judge". "The four dimensions" says where the two values are still not found.

The tool server hides the same values as before. There is no new version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`, and each computer that has pulled `main` and run `npm run build`. A report that passed before and shows such a value fails when it is scored again. That is the purpose.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`, which took in the Sigma import after this branch was made, and run `npm ci`, `npm run build` and `npm test` again. `main` brings a new package, so run `npm audit` too.
2. Open the pull request from `feat/20261229-presigned-urls-in-reports` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux with Node 22.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20261229-presigned-urls-in-reports` and commit the result on `main`. It changes one requirement in `evaluation`.

## Rollback

Revert the merge commit through a pull request. The scorer then misses these two values again, and the README says so again. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit. It includes the scores of the three sample reports and the time limits for hostile reports.

There is nothing else to monitor. If a report fails that only writes about such links, see `showsPresignedValue` in `evaluation/secrets.ts`, which says what counts as a value.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS | pass, `code-review.md` |
| Build and tests, Linux, Node 22 | not run; "Build and test" on the pull request runs it |
| Dependencies | unchanged by this branch and pinned by `package-lock.json`; `npm audit` reports no vulnerabilities before step 1 |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated: `evaluation/README.md`, during implementation and review. The pages in `docs/` describe what the tool server hides, which did not change.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is in the scorer, its tests and its guide; it ships no package, image or service.
