# Deployment record: accept more ways to say that two names are one person

## Release plan

### What is released

- **The answer key** `evaluation/answer-keys/wexcombe-incident.json` has 15 more link words. A report that says in a normal way that `imogen.tarrant` and `wx20417` are one person now passes this check, in both directions. Before, nine of twelve fair sentences counted as missing.
- **The scorer,** `evaluation/links.ts`, no longer takes a sentence about another person for the link, such as "A colleague of `imogen.tarrant` is `wx20417` in AWS".
- **Tests** for each new form, stated, denied and doubted, and for hostile reports.
- **Documents:** `evaluation/README.md` shows new forms and a sentence about a colleague, and names the limits.
- **Knowledge entries:** two new decisions, `link-words-name-both-people` and `other-person-blanked-in-clause`, and the corrected entry `required-link-check`.

No name, fact or threshold in the key changes. The evidence, the sample reports, the agent's prompt, the server and the stored answers in `evaluation/reference-results/` do not change, so no stored answer needs approval. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main` and run `npm run build`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main` by a merge, never by a rebase: a rebase gives the commits new ids, and the text below names one. When this plan was written, `main` was at `5580d798`, where the branch started. If `main` has moved, run `npm ci`, `npm run build`, `npm test` and `npm audit` again after the merge.
2. Open the pull request from `feat/20270102-more-ways-to-state-a-link` to `main`, with the text below.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux.
4. **Merge with a merge commit, not a squash and not a rebase.** Afterwards, `git merge-base --is-ancestor df5bcf0c main` must succeed.

No question to a person is open. There is no spec delta, so nothing is folded at the close-out.

### Text for the pull request

> **Merge this with a merge commit, not a squash.** The change to the answer key is a commit of its own (`df5bcf0c`), and it has to stay visible.
>
> A report on `wexcombe-incident` passes only if it says that `imogen.tarrant` in Okta and `wx20417` in AWS are one person. Many normal ways to say this counted as missing. They count now, in both directions. A link that is denied, doubted or asked still counts as missing.
>
> The scorer also no longer takes a sentence about another person for the link, such as "A colleague of `imogen.tarrant` is `wx20417` in AWS". This passed before. One cost: a report fails if its only statement of the link names one of the two through a relation, as in "The manager of `imogen.tarrant` confirmed that she and `wx20417` are the same person". `evaluation/README.md` says so.
>
> **Changes to the answer key after the evidence existed:** one. `df5bcf0c` adds 15 link words, because the key did not have the normal wordings. No name, fact or threshold changed.
>
> **A limit to know:** a sentence that only compares something of the two names can now count as the link, such as "The source address of `wx20417` corresponds to `imogen.tarrant`'s sign-in address in Okta". It did not count before (code-review F18). Read a report that passed, too.
>
> Every sample report keeps its result, and no result of an agent on this incident was published.

### Known after the release

- **The list of wordings is not complete,** and cannot be. A fair report can still fail for its words, and the scorer then names the missing link.
- **No real report on this incident exists.** The new wordings were chosen by an AI model, and nobody knows yet which ones agents use.
- **Some ways to speak of another person are not known to the scorer,** such as "a person who works with `imogen.tarrant`" or "an account other than `imogen.tarrant`". The scorer also reads each table cell alone, so "a colleague of `imogen.tarrant`" in one cell does not stop "same person" in another. Such a report can pass (code-review F2, F3).
- **A comparison can count as the link.** "The source address of `wx20417` corresponds to `imogen.tarrant`'s sign-in address in Okta" counts as stated, and was missing before. The same holds for "maps to" (code-review F18). `evaluation/README.md` does not name this limit.
- **A doubt about the action is not a doubt about the link.** "`imogen.tarrant` (`wx20417` in AWS) opened the port (unverified)" counts as stated (`test-results.md`, "Finding").

`evaluation/README.md` tells people to read the report after a failure and after a pass.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. Key, scorer, tests and documents go back together. To take back only the wordings, revert `df5bcf0c`, and in the same commit delete the block `describe("the ways to state the link", …)` and the import of `expectSteadySearch` from `evaluation/__tests__/wexcombe-incident.test.ts`, and the two rows "appears in AWS as" and "opened the port" from the table in `evaluation/README.md`, because tests read all three. Do not revert `b9ecab4e` for this: it conflicts with later commits. No data, setting or published artifact needs undoing. The revert of the merge has not been rehearsed. The smaller one was, in a copy of the branch: the build and both test files of the check passed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- The command in step 4 succeeds on `main`.
- After `npm run build` on `main`, `npm run evaluate -- evaluation/answer-keys/wexcombe-incident.json evaluation/samples/wexcombe-incident-good.md` says PASS (100). The same with `wexcombe-incident-no-link.md` says FAIL (100) and names the missing link.

There is nothing else to monitor: the scorer runs only on the computer of the person who starts it.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS | pass, 5,462 tests in 129 files, `test-results.md`; see `code-review.md` for the final code |
| Linux | not run; "Build and test" on the pull request runs it |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Questions to a person | none open |
| Deferred tasks | none in `tasks.md` |

## Docs

- **Updated during implementation:** `evaluation/README.md`, "A key that requires a link" and "Adding a scenario".
- **Updated in review:** the same section, with two more limits and the sentence about the manager in the table.
- **Release blog post:** none. This project does not write them.
- **System diagram:** none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
