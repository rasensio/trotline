# Deployment record: compact results that say what they leave out

## Release plan

### What is released

- **Compact events.** The five search tools no longer return the original record. Each event names the fields it leaves out in `notShown`, and `get_original` returns the whole record.
- **Cut results say so.** When more events match than are returned, `part` gives the number of all matches and a cursor for the next part.
- **Fewer events by default.** A search without `limit` returns 40 events; it was 100. With each event on one line, the longest default answer on both sample bundles is under 50,000 characters, the length above which Claude Code does not show a result.
- **Sign-ins say whether they failed.** `signInResult` is `failed`, `succeeded` or `unclear`.
- **Secrets in left-out fields are still reported.** `secretsNotShown` names their kind.
- **The agent's prompt, the timeline format, the docs, the demo tour, the benchmark and the stored answers** for all of this.

There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and restart the server. Evidence files and settings stay as they are.

People who update will notice these differences. `docs/ocsf-aws-mapping.md`, "Answers that changed to be compact", lists them.

- **`raw` is gone** from search results, and no parameter brings it back. A script that read it must call `get_original` with the `original.id` of the event.
- **A script that relied on 100 events** must give a `limit`, or follow the cursor.
- **A failed sign-in** is read from `signInResult`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. When this plan was written, `main` was a few commits ahead. They change only files under `.aidlc/`, and a trial merge had no conflict.
2. Open the pull request from `feat/20261227-compact-results` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
4. Merge. No question to a person is open in `unattended-stops.md`.

If a later merge fails the test that the generated prompt is up to date, run `adapters/claude-code/compose-prompt.sh` and commit the result.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy and restart the server. That restores the tools, the prompt and the docs together. Scripts that already use `notShown`, `part` or `signInResult` must go back to `raw`. The change writes no data and alters no evidence file, so nothing else needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run includes the tests of the left-out fields, the cursors and the sizes, and the comparison with the answers from before the change.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests on macOS (Node 24) and Linux (Node 22) | passed in testing, `test-results.md`; see `code-review.md` for the final code |
| 500,000 events within the targets | yes, in three runs during implementation, where the slowest search took 1.01 seconds, and in one on the final code in review: loading took 5.8 seconds and the slowest search 0.30 |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities in testing; see `code-review.md` |
| Code review, security included | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| A real session with the new prompt | one, in testing, with a score of 94 of 100. It followed cursors to the end and looked up originals. One run does not show how often; the evaluation runs of Stage 4 do |
| Tests on a busy machine | at a load of about 30 or more, some took longer than the 5-second limit of Vitest. In review, three of them got 30 seconds |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated during implementation: `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `evaluation/README.md`, `adapters/claude-code/README.md`, `workflow/system-prompt.md`, `workflow/schemas/timeline.md`, and the preamble with its generated prompt.
- Checked at the start of review: `docs/product/manual.html`, `docs/product/architecture.html` and `workflow/README.md` say nothing about results that this change made untrue. No page needed an update then.
- Changed in review, for the findings: `docs/ocsf-aws-mapping.md`, "What an event leaves out", and the benchmark in `docs/ARCHITECTURE.md`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
