# Deployment record: say how to check which tools Claude Code approves

## Release plan

### What is released

- **The adapter guide has the steps of a check by hand.** `adapters/claude-code/README.md`, "For maintainers: checking what Claude Code approves", shows whether Claude Code still refuses a tool that is not on our list, and how to read each result.
- **The `Dockerfile` points to these steps** in a comment directly above `CLAUDE_CODE_VERSION`.
- **`npm test` guards the two texts**, in `tools/src/__tests__/approval-check-docs.test.ts`. It does not do the check itself.

`start.sh`, its list of ten tools and the pinned version of Claude Code do not change. There is no new version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`, for each maintainer who has pulled `main`. The next change of `CLAUDE_CODE_VERSION` is the first time the steps are needed.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`, which has moved since the branch started. `main` now has a test that finds short time limits in tests, so run `npm test` again afterwards.
2. Open the pull request from `feat/20261229-repeat-the-approval-check` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20261229-repeat-the-approval-check` and commit the result on `main`. It adds one requirement to `agent-instructions`.

## Rollback

Revert the merge commit through a pull request. The section, the comment and their test are then gone. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- The guide on `main` has the section, and the comment in the `Dockerfile` names it.

There is nothing else to monitor. Nothing forces a maintainer to follow the steps; the comment stands at the line that has to be edited.

## Checklist

| Check | State |
|---|---|
| Build, tests and `npm audit`, macOS | see `code-review.md`, "Checks on the final code" |
| The steps of the guide with the real Claude Code 2.1.358, macOS | both results as expected, `test-results.md` |
| The steps of the guide on Linux | not run |
| Dependencies | unchanged and pinned by `package-lock.json` |
| Code review, security included | see `code-review.md` |
| "Build and test" on GitHub | not run; needs the pull request |
| Deferred tasks | T3 in `tasks.md` was deferred to the testing phase and done there, `test-results.md` |

## Docs

- Updated: `adapters/claude-code/README.md`, during implementation. No page in `docs/` describes what Claude Code approves, so none needed a change.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is in a guide, a comment and a test; it ships no package, image or service.
