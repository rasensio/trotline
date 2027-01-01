# Deployment record: give the guidance on changing a feature a name that fits

## Release plan

### What is released

- **The page:** `.aidlc/guidance/removing-a-feature.md` is renamed to `.aidlc/guidance/changing-or-removing-a-feature.md`. Its `name` changes too. Its description, heading and instructions stay.
- **Guidance index:** the entry of the page in `.aidlc/guidance/index.yaml` has the new file and name.
- **Test:** `tools/src/__tests__/guidance.test.ts` uses the new name. One new test fails when the old name comes back in the index, a knowledge entry or the file name of the page; another keeps the description and heading.
- **Knowledge entries:** one module and six decisions use the new name. `guidance-old-name-test` is new and records a decision.

The tool does not change. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Agents find the page under its new name when their branch has this change from `main`. People who only use the tool have nothing to do.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. If `20270101-specs-in-change-guidance` was merged first, follow "Merging with" in `test-results.md`.
2. Open the pull request from `feat/20261229-name-for-change-guidance` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux with Node 22.
4. Merge. No question to a person is open.

### Known after the release

- **`20270101-specs-in-change-guidance` is still open.** If it is merged second, its knowledge entry `guidance-specs-in-step-one` has to get the new name. The new test names that entry.
- **Older records name a file that no longer exists:** `lessons.md`, finished instances and finished roadmap items. The roadmap item accepts this.
- **The new name may not change what agents read.** The roadmap item accepts this too.

## Rollback

Revert the merge commit through a pull request. The page, the index, the test and the knowledge entries go back together. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, `.aidlc/guidance/` has `changing-or-removing-a-feature.md` and no `removing-a-feature.md`, and the index names the first.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS, Node 24.15 | pass, 4,444 tests, `test-results.md` |
| Linux, Node 22 | not run; "Build and test" on the pull request runs it |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- `docs/`, `README.md` and `AGENTS.md`: none applied. None of them names the page.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change renames a guidance page and updates its index entry, its test and its knowledge entries; it ships no package, image or service.
