# Deployment record: extend the removal guidance to features that change

## Release plan

### What is released

- **Guidance page:** `.aidlc/guidance/removing-a-feature.md` now also applies when a feature is replaced or changes what it covers. It says that the criterion for the affected texts covers what they say, to check text that several features share, and to look for text about how the feature worked before.
- **Test:** `tools/src/__tests__/guidance.test.ts` checks the new instructions, the description and the opening.
- **Knowledge entries:** two design decisions, under `.aidlc/knowledge/decisions/`.

The tool does not change. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Maintainers and agents get the new text when they pull `main`. People who only use the tool have nothing to do.

### Steps, in order

1. Open the pull request from `feat/20261229-changed-feature-guidance` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
3. Merge.

No step needs a person.

## Rollback

Revert the merge commit through a pull request. The page and its test go back together. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, the description of `.aidlc/guidance/removing-a-feature.md` ends with "Read when a feature is removed, renamed, replaced, or changes what it covers."

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass on macOS (Node 24) and arm64 Linux (Node 22) | done, `test-results.md` |
| No known vulnerability in the dependencies | done, `test-results.md` |
| Whole-change review has no open critical finding | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- `docs/` and `README.md`: none applied. They describe the tool, which does not change.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change extends guidance for maintainers and its test; it ships no package, image or service.
