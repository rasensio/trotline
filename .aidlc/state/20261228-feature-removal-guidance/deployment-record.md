# Deployment record: guidance for removing a feature

## Release plan

### What is released

- **Guidance file:** `.aidlc/guidance/removing-a-feature.md` says how to remove or rename a feature without leaving instructions for it behind. It fits on one page.
- **Index entry:** `.aidlc/guidance/index.yaml` lists it as an on-demand layer, so agents read it only when the work gives a reason to.
- **Test:** `tools/src/__tests__/guidance.test.ts` checks the file's main instructions, its length, its front matter, its index entry, and that the repository paths it names exist.

The tool does not change. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Maintainers and agents get the guidance when they pull `main`. People who only use the tool have nothing to do.

### Steps, in order

1. Open the pull request from `feat/20261228-feature-removal-guidance` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
3. Merge.

No step needs a person.

## Rollback

Revert the merge commit through a pull request. No data, setting or published artifact needs undoing, and no copy has to be rebuilt. The revert has not been rehearsed. `.aidlc/guidance/lessons.md` named the file before this change, so after a revert that mention points to nothing again.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, `.aidlc/guidance/removing-a-feature.md` exists and `.aidlc/guidance/index.yaml` lists it once, with `on_demand: true`.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass on macOS (Node 24) and arm64 Linux (Node 22) | done, `test-results.md` |
| Build and tests pass after a trial merge with `main` at `5d98907` | done, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | done, 0 vulnerabilities |
| Code review | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- `docs/` and `README.md`: none applied. They describe the tool, which does not change.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change adds guidance for maintainers and a test; it ships no package, image or service.
