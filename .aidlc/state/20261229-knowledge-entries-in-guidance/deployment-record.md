# Deployment record: name the knowledge entries in the guidance on changing a feature

## Release plan

### What is released

- **Guidance page:** `.aidlc/guidance/removing-a-feature.md` now names the knowledge entries in `.aidlc/knowledge/` in its list of texts to check. It also says to look for every other file that repeats a statement when that statement is corrected. Its description and opening name a corrected statement as a reason to read it.
- **Test:** `tools/src/__tests__/guidance.test.ts` checks the new instructions, the description and the opening.
- **Knowledge entry:** one design decision, `.aidlc/knowledge/decisions/guidance-corrected-statement-in-step-one.yaml`.

The tool does not change. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Maintainers and agents get the new text when they pull `main`. People who only use the tool have nothing to do.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`.
2. Open the pull request from `feat/20261229-knowledge-entries-in-guidance` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
4. Merge. No question to a person is open.

## Rollback

Revert the merge commit through a pull request. The page, its test and the knowledge entry go back together. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, the list in step 1 of `.aidlc/guidance/removing-a-feature.md` has the line "the knowledge entries in `.aidlc/knowledge/`".

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS, Node 24.15 | pass, 2,749 tests, `test-results.md` |
| Linux, Node 22 | not run; "Build and test" on the pull request runs it |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- `docs/`, `README.md` and `AGENTS.md`: none applied. None of them describes the guidance page.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change extends guidance for maintainers and its test, and adds one knowledge entry; it ships no package, image or service.
