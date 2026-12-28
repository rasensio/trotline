# Deployment record: remove live AWS access

## Release plan

### What is released

- The tool server no longer connects to AWS. It reads only a folder of exported files. The AWS backend and its six AWS SDK packages are gone.
- Asking for live AWS now stops with an explanation. This covers `SEC_BACKEND=aws` in the server, and `--aws`, `--region` and `--profile` in `adapters/claude-code/start.sh`.
- The launcher no longer handles AWS settings, and it starts when the host gives it no `HOME`.
- Three AWS access guides are deleted. The other guides describe offline use only.

Exported AWS log files, both sample incidents and the AWS technique links stay. There is no new version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`.

**This breaks live AWS setups, on purpose.** Until the Elastic connector in Stage 5, the tool has no live mode. Offline setups need no change to their settings.

### Steps, in order

1. Open the pull request from `feat/20261227-remove-live-aws` to `main`. Whatever runs this instance does this, not the review session. Put the lines under "After the merge" in its description, because people who pull `main` do not read this file.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on x64 Linux.
3. Merge.

No step needs a person: `test-results.md` records the real Claude Code session.

### After the merge

- An existing copy gets the change with `git pull`, `npm ci`, `npm run clean` and `npm run build`, in that order. **Until it is rebuilt, live AWS keeps working there,** because the launcher runs the old compiled server. `npm run clean` deletes the old compiled backend, which a build alone leaves on disk unused.
- A Docker image is built on each user's machine and changes only when it is built again.
- Someone who used live AWS exports the logs to a folder and sets `SEC_BUNDLE` to it. They remove `SEC_BACKEND=aws`, `AWS_REGION` and `AWS_PROFILE` from the tool's entry in their MCP host. If they created an AWS role, policy, profile or access key only for this tool, they can delete it.

## Rollback

Revert the merge commit through a pull request, then run `npm ci`, `npm run clean` and `npm run build` in each copy. That restores the live backend, its packages and the guides. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, `package-lock.json` contains no `@aws-sdk` package, and `docs/` contains none of the three deleted guides.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass on macOS (Node 24) and arm64 Linux (Node 22) | done, `test-results.md` |
| Reference results for both sample incidents still match | done, `test-results.md` |
| Real Claude Code session on the sample bundle | done, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json` |
| Dependency audit | done, 0 vulnerabilities |
| Code review | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- Updated: `README.md`, `docs/ARCHITECTURE.md`, `AGENTS.md`, `adapters/claude-code/README.md`, `workflow/README.md`, `docs/product/manual.html`, `docs/product/architecture.html` and the `package.json` description.
- Agent prompt updated: `workflow/system-prompt.md` and `adapters/claude-code/prompt-preamble.md`, with `prompt.md` generated from them.
- Deleted: `docs/AUTHENTICATION.md`, `docs/IAM-POLICY.md` and `docs/iam-readonly-policy.json`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change removes a backend and its guides from the repository; it ships no package, image or service.
