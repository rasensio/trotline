# Deployment record: check AWS events against the official OCSF names

OCSF (Open Cybersecurity Schema Framework) is a vendor-neutral format for security events. "Name" means the official OCSF caption of a number, such as "Read".

## Release plan

### What is released

Test code only, in six files of `tools/src/__tests__/`. The tests of converted AWS records now compare the official name of each number with a name written by hand. A valid number with the wrong meaning therefore fails a test, also when the expected number is wrong in the same way.

- **The helper `convertOne`** also returns the names of the numbers in the event. It reports an event that breaks the schema without ending the test, so the names are still compared. Such an event still fails the test.
- **The tests of the five AWS sources** state the expected names. A new table adds 16 tests, one for each activity of an IAM call.

No wrong number was found, so no normalizer, tool, answer, stored reference result or document in `docs/` changes. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Maintainers get the change when they pull `main`. Nobody has to change a setting.

### Steps, in order

1. Open the pull request from `feat/20261228-aws-event-names` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
3. Merge.

No step needs a person.

## Rollback

Revert the merge commit through a pull request. That restores the earlier tests. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.

There is nothing else to monitor.

## Checklist

| Check | State |
|---|---|
| Build and tests | see `code-review.md` for the final code |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | see `code-review.md` |
| Code review | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Known and left as it is

For 32 of the 48 IAM calls, the expected number comes from `docs/ocsf-aws-mapping.md` and no name is compared. A wrong activity written into both the normalizer and that document would pass (`test-results.md`, "Limit").

## Docs

- Updated: none. No page in `docs/` describes these tests, and no documented behaviour changed.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is test code only; it ships no package, image or service.
