# Deployment record: the Claude Code adapter allows exactly the server's tools

## Release plan

### What is released

- **The adapter allows the ten tools by name.** `adapters/claude-code/start.sh` lists them in place of the pattern `mcp__sec_tools__*`. A tool that is added to the server later is not approved in advance until someone adds it to the list.
- **A notice before the start.** `README.md` and `adapters/claude-code/README.md` say, before the command that starts an investigation, that tool results hold the user's log data and are sent to Claude Code's model provider.
- **A corrected guide.** The adapter guide says how tools are approved, and how a maintainer adds or removes one.
- **Tests.** They fail when the server, `start.sh` and the preamble do not name the same tools, when the notice is missing or comes too late, or when the record of the real start is incomplete.

The tool server does not change. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`; the next start with `start.sh` uses it. They will notice no difference in a session: the same ten tools are approved.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. `code-review.md` says how a trial merge went.
2. Open the pull request from `feat/20261227-host-adapters` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
4. Merge. No question to a person is open.
5. At the close-out, fold the spec delta in `requirements.md`: one requirement is modified and one is added.

If a later change adds, renames or removes a tool, `npm test` names it. Then change `ALLOWED_TOOLS` in `start.sh` and the list in `prompt-preamble.md`, and run `adapters/claude-code/compose-prompt.sh`.

## Rollback

Revert the merge commit through a pull request. The list, the notice and their tests go back together, and the pattern approves every tool of the server again. The change writes no data and needs no rebuild of the server. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run compares the tools of the server with the list in `start.sh`, and checks the notice in both guides.

There is nothing else to monitor: the adapter runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests | passed on macOS (Node 24) in testing, `test-results.md`; see `code-review.md` for the final code and for Linux |
| Start of the real Claude Code through `start.sh` | done once, version 2.1.358, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Questions to a person | none open |
| Deferred tasks | none; T5 was done in testing |

## Docs

- Updated during implementation: `README.md` and `adapters/claude-code/README.md`.
- Read and not changed, because they stay true: `docs/ARCHITECTURE.md` and `docs/product/manual.html`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
