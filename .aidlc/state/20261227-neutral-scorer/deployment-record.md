# Deployment record: a vendor-neutral scorer that is harder to fool

## Release plan

### What is released

- **A technique needs its ID and its evidence.** The scorer gives the points only when one table row, list item or paragraph of the report has both. The name of a tactic earns nothing. A technique that was ruled out also needs the wording for that in the same place.
- **A new incident needs only an answer key.** `evaluation/score.ts` names no vendor. The three answer keys have evidence words for each technique.
- **An incomplete answer key is refused.** The scorer names what is missing, gives no score and exits with `2`.
- **Secrets of other vendors count too,** such as bearer tokens, passwords in a URL, and GitHub and Slack tokens.
- **A very long or hostile report no longer makes the scorer slow.**

The tool server answers as before: its code gains only one export. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main` and run `npm run build`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`, which has one newer commit with lifecycle records only. A trial merge on 2026-12-29 had no conflicts. Run `npm test` again afterwards.
2. Open the pull request from `feat/20261227-neutral-scorer` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is also the first run of this change on Linux with Node 22.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20261227-neutral-scorer` and commit the result on `main`. It adds two requirements to `evaluation`.

### Known after the release

- **Scores from before and after cannot be compared.** `evaluation/README.md` has both for the sample reports and says so. The repository stores no score of a real agent run.
- **An answer key from outside this repository stops working** until it has evidence words. It is also refused when another part that the scorer reads is missing, empty or not valid, such as an empty list of keywords. The error names each problem.
- **Some shown secrets are not found:** a password after its name, a presigned URL with `X-Amz-Signature` or `X-Amz-Security-Token`, and a placeholder word used as the password in a URL. `evaluation/README.md` says so.
- **It is still word matching.** A report with the right IDs beside the right words passes, whatever it concludes.
- **No report of a real agent run was scored.** None is stored in the repository.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. The scorer, the keys and the README return together. The old scorer ignores evidence words, so a key written in the meantime still works with it. If the spec was already folded, revert that commit too. The change writes no user data. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- After `npm run build` on `main`, the two sample commands in `evaluation/README.md`, "How to run", give 100 with PASS and 23 with FAIL.

There is nothing else to monitor: the scorer runs only when someone starts it.

## Checklist

| Check | State |
|---|---|
| Build and tests | passed on macOS with Node 24, `test-results.md`; see `code-review.md` for the final code |
| Linux with Node 22 | not run; "Build and test" on the pull request does it |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Questions to a person | none open |
| Deferred tasks | none |

## Docs

- Updated during implementation: `evaluation/README.md`.
- Checked in review, no change needed: `README.md` and `docs/ARCHITECTURE.md`, which describe the scorer in general words and link to that page.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
