# Deployment record: tell people with an existing copy to rebuild it

## Release plan

### What is released

- `README.md` has a new section, "Update an existing copy". It gives the update commands in order, says that the old server keeps running until the rebuild, and says what to clean up after AWS access.
- Two tests check that section. The existing check for live AWS wording is unchanged except for its name.

The tool server does not change. There is no new version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People see the section on the repository page once it is on `main`.

### Steps, in order

1. Open the pull request from `feat/20261228-update-existing-copy` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux.
3. Merge.

No step needs a person.

## Rollback

Revert the merge commit through a pull request. That removes the section and its tests. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- `README.md` on `main` shows the section "Update an existing copy".

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass on macOS (Node 24) | done, `test-results.md` |
| Update steps followed on a real old copy | done, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json`; none changed |
| Dependency audit | done, 0 vulnerabilities, `test-results.md` |
| Code review | see `code-review.md` |
| Build and tests on Linux (Node 22) | not run; needs the pull request |
| Deferred tasks | none |

## Docs

- Updated: `README.md`, which is the change itself. No other page applies.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is text and tests in the repository; it ships no package, image or service.
