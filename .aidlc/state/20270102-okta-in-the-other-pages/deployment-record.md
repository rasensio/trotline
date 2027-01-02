# Deployment record: say in the other pages that Okta logs work today

## Release plan

### What is released

- **The first pages:** `README.md`, the description in `package.json`, `adapters/claude-code/README.md`, `AGENTS.md` and `docs/product/architecture.html` no longer describe an agent for AWS logs only. The README, `package.json` and the architecture page name the Okta System Log as an example beside AWS logs. The README also says that no real Okta export was tried yet.
- **The table of files in the README:** `cloudtrail-mgmt.jsonl` is required only in a folder without a `bundle-manifest.json`.
- **The product plan:** `docs/product/prd.md` says that "only AWS" describes its baseline. It and `docs/product/manual.html` both give D-2 (Okta System Log) and D-4 (no aliases for old tool names) as decided.
- **The guide for a new source:** step 9 of `docs/adding-a-source.md` names the manual, row "Evidence".
- **Tests:** `guides.test.ts` fails when one of the three first places names no source outside AWS. `adding-a-source-guide.test.ts` fails when step 9 does not name the manual.

The tool does not change. No stored or frozen answer changes, so no answer needs approval. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Readers see the new text on `main`. Nobody has to do anything.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. Pull request #60 also changed `README.md` and `adapters/claude-code/README.md`. A trial merge on 2027-01-02 had no conflict.
2. Open the pull request from `feat/20270102-okta-in-the-other-pages` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. **Get a person's answer: are D-2 and D-4 decided?** The question, its options and what each one changes are in `requirements-questions.md`, question 1. The pages are written for "yes, both". Another answer changes text in the PRD and the manual, and no code.
5. Merge, only after that answer.

### Known after the release

- **Only three places have a test** for a source outside AWS. The others can become outdated again. The requirements accept this.
- **A rewording can fail the new test** when "Okta System Log" is no longer in one of the three places. The message names the place. Another product can be added to the list in the test.

## Rollback

Revert the merge commit through a pull request. The pages and their tests go back together. No data, setting or published artifact needs undoing. This has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- The first paragraph of `README.md` on `main` names the Okta System Log.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests | pass, 5,831 tests in 134 files, on `6add8ccc` |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |
| A person's answer on D-2 and D-4 | waiting, step 4 |

## Docs

- **Touched by the tasks:** the documents under "What is released", which are the change itself. No other page applies.
- **Release blog post:** none. This project does not write them.
- **System diagram:** none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change alters documents and tests; it ships no package, image or service.
