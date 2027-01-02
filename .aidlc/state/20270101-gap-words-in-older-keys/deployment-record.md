# Deployment record: gap words that only a statement of the gap earns

## Release plan

### What is released

A "gap" is something that the logs cannot show. Its "gap words" are the phrases in an answer key that earn the points for it.

- **Answer keys:** the gap words of `sample-incident`, `demo-incident`, `northgate-incident` and `wexcombe-incident` in `evaluation/answer-keys/` now state what is missing. A bucket name or advice such as "turn on flow logs" no longer earns a gap.
- **Test:** `evaluation/__tests__/gap-words.test.ts` scores a report without gaps for every key, and fails when it passes or when a key has no such report. It also scores single sentences that name no gap, such as advice, and each has to earn nothing.
- **Guide:** `evaluation/README.md` has a new section, "Writing gap words".

The scorer, the thresholds, the evidence, the sample reports and the Larkfield key do not change. No stored answer changes, so no answer needs approval. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`, for people who have pulled `main`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. It was merged here in review, at `8e4dd19`, with the Wexcombe key, and the tests pass on the result.
2. If `main` has another new answer key by then, add a report without gaps for it to `NO_GAP` in `gap-words.test.ts`. The test fails and names the key until that is done.
3. Open the pull request from `feat/20270101-gap-words-in-older-keys` to `main`.
4. Wait for "Build and test" on the pull request. It must pass.
5. Merge. No question to a person is open: entry 8 in `unattended-stops.md` records that Rodrigo kept option A of question 1 in `design-questions.md` on 2027-01-02. The figure then was 11 of 30 fair reports; after the review it is 9 of 30 (entry 17).
6. At the close-out, run `aidlc spec fold 20270101-gap-words-in-older-keys` and commit the result on `main`. It adds one requirement to `evaluation`.

### Known after the release

- **Many fair reports fail for gaps because of their wording.** Of 30 made-up fair reports that the words were not tuned on, 9 pass, against 27 before. Of 66 careless ones none passes, against 64 before.
- **With the Wexcombe key, 1 of 10 such fair reports passes,** against 2 of 10 before. No run on that incident is planned.
- **A pass is no proof either.** Advice such as "leave no subnet without flow logs" still earns a gap (`code-review F13`, `F30`).
- **So a failure for gaps needs a reader.** Option A says: when a published run fails on gaps, read each missed gap and say in the result whether it was really missing. This concerns `20261227-published-evaluation-runs`, which should run with these keys and not with the old ones.
- **Older scores for gaps cannot be compared** with new ones until the older report is scored again.

## Rollback

Revert the merge commit through a pull request. The old gap words come back, and the new test and section go. If the spec was already folded, revert that commit too. Scores for gaps that were published in between must then be calculated again. No data or setting needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- On GitHub, the link "gap words" in "Adding a scenario" of `evaluation/README.md` opens the section "Writing gap words".

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS | pass on the final code, 5,507 tests in 130 files, `code-review.md` |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| "Build and test" on GitHub | not run; needs the pull request |
| Questions to a person | none open |
| Deferred tasks | none in `tasks.md` |

## Docs

- **Updated during implementation, and again in review:** `evaluation/README.md`.
- **Checked in review, no change needed:** `README.md`, `CONTRIBUTING.md` and `docs/` do not describe gap words.
- **Release blog post:** none. This project does not write them.
- **System diagram:** none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
