# Deployment record: say in the manual that Okta logs work today

## Release plan

### What is released

- **The manual:** `docs/product/manual.html` says that the Okta System Log and files of OCSF events work today, and that both need a manifest. It says when `cloudtrail-mgmt.jsonl` is required, covers a tenant beside an account, shows which decisions are made, and says what exists of Stage 4.
- **New test:** `tools/src/__tests__/manual-docs.test.ts` fails when the row about today's evidence stops naming one of the two sources, or the server no longer has it. It also checks that the menu leads to every section.

The tool does not change. No stored or frozen answer changes, so no answer needs approval. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Readers see the new text when they open the manual from `main`. Nobody has to do anything.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`.
2. Open the pull request from `feat/20270101-okta-in-the-manual` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. Merge. No question to a person is open.

### Known after the release

- **The same outdated statement stays in other files:** `README.md`, `package.json` and `docs/product/architecture.html` still speak only of AWS logs in some places. `requirements.md`, "Out of scope", lists them.
- **Other statements of the manual have no test** and can become outdated again. The requirements accept this.
- **A rewording of the row "Evidence" can fail the new test**, when it no longer has the words "Okta System Log" or "OCSF". The message says which one is missing.

## Rollback

Revert the merge commit through a pull request. The manual and its test go back together. No data, setting or published artifact needs undoing. This has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- In the manual on `main`, the row "Evidence" names the Okta System Log in the column for today.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests | pass, 5,018 tests, `test-results.md` |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- **Touched by the tasks:** `docs/product/manual.html`, which is the change itself. No other page applies.
- **Release blog post:** none. This project does not write them.
- **System diagram:** none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change alters one document and adds a test; it ships no package, image or service.
