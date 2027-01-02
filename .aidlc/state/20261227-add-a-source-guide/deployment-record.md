# Deployment record: a guide for adding a source

## Release plan

### What is released

- **Guide:** `docs/adding-a-source.md` has every step for adding a log source, from the description of the log to the last test run. Before, this page listed only the tests that fail for a new source.
- **Example:** `tools/src/__tests__/fixtures/acme-docs/` is a finished source for the invented product AcmeDocs. The server does not know it.
- **Tests:** `npm test` follows the guide in a temporary copy, and fails when a path, script, line or code example in it is wrong.
- **Links** to the guide in `CONTRIBUTING.md`, `README.md`, `catalog/README.md`, `docs/ARCHITECTURE.md` and `docs/ocsf-okta-mapping.md`.

The server does not change: in its code, only a comment differs. No stored answer changes, so no answer needs approval. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People read the guide there, or get it when they pull `main`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. When this plan was written, `main` was at `de3dad6`, and the branch had it. If `main` has changed how a source is added since then, the guide has to follow.
2. Open the pull request from `feat/20261227-add-a-source-guide` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. **Wait for the trial by a person.** Somebody who did not build the project follows the guide. Entry 5 in `unattended-stops.md` has the steps and says what a pass is. No agent writes the result. Question 1 in `requirements-questions.md` asks whether the merge has to wait for it, and nobody has answered yet.
5. Merge.
6. At the close-out, run `aidlc spec fold 20261227-add-a-source-guide` and commit the result on `main`. It adds one requirement to `event-format`.

### Known after the release

- **Agents tried the guide, and no person has.** `trial-record.md` has the 19 gaps that they found, all fixed.
- **Changes after the last round were not tried by another agent:** two sentences from that round, a row under "If something fails", the entry for `SERVICES` in step 6, the row for `workflow/README.md` in step 9, and what the review changed in the text. Tests follow the code of step 6.

## Rollback

Revert the merge commit through a pull request. The guide becomes the short list of tests again, and the example and its tests go. Nothing else depends on them. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On GitHub, the link "Adding a source" in `CONTRIBUTING.md` opens the guide, and its link to the README of the example works.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS | pass, 4,885 tests, `test-results.md`; see `code-review.md` for the final code |
| Linux, Node.js 22 | pass in a container at `91cd741`; "Build and test" on the pull request runs it again |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Trial by a person | not done; the pull request waits for it |
| Deferred tasks | none in `tasks.md` |

## Docs

- **Updated during implementation:** `docs/adding-a-source.md`, `CONTRIBUTING.md`, `README.md`, `catalog/README.md`, `docs/ARCHITECTURE.md` and `docs/ocsf-okta-mapping.md`.
- **Updated in review:** `docs/adding-a-source.md`, for the change to `catalog_lookup` that came with `main`, and for what the review found: the three words Agent, Tool and Analyst, the activities, the rule for `readOnly`, the check of step 4, the link texts, and the lookup test of step 8. `code-review.md` lists each finding.
- **Release blog post:** none. This project does not write them.
- **System diagram:** none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
