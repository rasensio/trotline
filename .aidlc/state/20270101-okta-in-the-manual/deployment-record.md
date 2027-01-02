# Deployment record: say in the manual that Okta logs work today

## Release plan

### What is released

- **The manual:** `docs/product/manual.html` says that the Okta System Log and files of OCSF events work today, and that both need a manifest. It says when `cloudtrail-mgmt.jsonl` is required, covers a tenant beside an account, shows which decisions are made, and says what exists of Stage 4. It also says that the rules for Okta have not been tried with a real export yet.
- **New test:** `tools/src/__tests__/manual-docs.test.ts` fails when the row about today's evidence stops naming one of the two sources, or the server no longer has it. It also checks that the sections stay and that the menu leads to each.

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

- **The same outdated statement stays in other files**, because the roadmap item covers only the manual. There is no roadmap item for them yet; the retrospective of this instance should record one. They are:
  - `README.md:3` and `:52-54`, and `package.json:5`: only AWS logs.
  - `README.md:184` and `:193`: `cloudtrail-mgmt.jsonl` is "Required: Yes", and only line 198 limits that.
  - `adapters/claude-code/README.md:3`: "AWS security investigation".
  - `docs/product/architecture.html:29`: "Today it works with exported AWS logs". The manual links this page. The item leaves it out by name.
  - `docs/product/prd.md:383` and `:385`: D-2 and D-4 are still proposals there. The manual says so.
- **The next new source can make the row "Evidence" outdated again.** `docs/adding-a-source.md`, step 9, does not name the manual among the documents to change. A row for it belongs in the same new item.
- **Other statements of the manual have no test** and can become outdated again. The requirements accept this.
- **A rewording of the row "Evidence" can fail the new test**, when "Okta System Log" or "OCSF" is no longer marked there as working today (class `now`). The message says which one is missing.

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
