# Deployment record: typed scopes in place of the account check

## Release plan

### What is released

- **Every record says where it comes from.** A `scope`, such as `account:111122223333`, and a `scopeStatus` replace the single `account` of an answer. `scopes.found` lists every scope in the whole source that was read.
- **A case can have several scopes**, of the types account, subscription, project, tenant and domain. The analyst names them in the opening message, or the server configuration does: `SEC_SCOPES`, or `--scope` in `start.sh`.
- **Evidence from an unknown place is blocked** until the analyst accepts its source, in one reply or in the configuration: `SEC_ACCEPT_UNKNOWN_SCOPE`, or `--accept-unknown-scope`.
- **Groups.** `evidence_aggregate` counts the events of a group that are out of scope or blocked. When the logs hold several accounts and none is configured, it warns that a group can mix them.
- **The agent's prompt** keeps the stop on evidence from the wrong place, and adds a stop on evidence from an unknown one. It also asks for fewer records at a time from four tools, so that an answer with many scopes stays short enough.
- **Tests, docs, the demo and the stored answers** for all of this.

There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and restart the server. Both settings are optional, and no evidence file has to change.

Two things are different for people who update:

- **The agent stops more often.** S3 access logs and `account-state.json` never name their account, so the agent asks about them in each case. `README.md`, "Evidence scope", says how to accept them in the opening message or in the configuration.
- **A script that reads `account` from an answer fails.** The field is gone, without an alias. `docs/ocsf-aws-mapping.md`, "Answers that changed to report scopes", says what replaces it.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. When this plan was written, `main` was one commit ahead, at `d689854`. It changes only `.aidlc/guidance/lessons.md` and the retrospective of another instance, which this branch does not touch.
2. Open the pull request from `feat/20261227-typed-scopes` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
4. Merge.

If a later merge fails the test that the generated prompt is up to date, run `adapters/claude-code/compose-prompt.sh` and commit the result.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy and restart the server. That restores the tools, the prompt and the docs together. Remove `--scope` and `--accept-unknown-scope` from your own scripts, because the older `start.sh` does not know them. The change writes no data and alters no evidence file, so nothing else needs undoing. The revert has not been rehearsed.

After a revert, an answer again shows only the most common account of CloudTrail, and a second account in the evidence goes unseen.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run includes the tests of every status, both settings, the prompt rules and the stored answers.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests on macOS (Node 24) and Linux (Node 22) | see `code-review.md` for the final code |
| 500,000 events within the targets | done in testing, and again after the fixes of the review, `code-review.md` |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | see `code-review.md` |
| Code review, security included | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| A real session with the new prompt | not done; the requirements leave it to the evaluation runs of Stage 4 |
| Deferred tasks | none |

## Docs

- Updated during implementation: `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `workflow/`, the guides of the demo, and the Claude Code adapter with its generated prompt.
- Updated during the review: `docs/product/manual.html`, with the first message and the new stop, and parts of the others above.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
