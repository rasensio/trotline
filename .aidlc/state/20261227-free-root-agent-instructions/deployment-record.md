# Deployment record: free the root agent instructions

## Release plan

### What is released

- The root `AGENTS.md` becomes hand-written development instructions.
- The Codex investigator prompt is generated into `adapters/codex/prompt.md` and loads through a Codex profile.
- `npm test` fails when a generated prompt is out of date or a compose script writes outside its adapter.

The tool server, `package.json` and the lock file do not change. There is no new version, package or image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`.

**Codex users must act once.** After pulling, a plain `codex` session in the repository is a development session. To investigate, they copy the profile and remove the old `sec_tools` blocks from `~/.codex/config.toml`, as "Set up" in `adapters/codex/README.md` explains. Claude Code and Kiro Crew users do nothing.

### Steps, in order

1. Open the pull request from `feat/20261227-free-root-agent-instructions` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on that pull request. It must pass.
3. A person starts one real Codex investigation (below). This must happen before the merge.
4. Merge.

### Before the merge: a person starts one real investigation

This proves that the documented Codex command works with a real model. It needs the owner's Codex sign-in, so no session has done it. It uses the bundled sample and no AWS account. It can be done now.

1. In a terminal, run `codex login status`. If it does not show you signed in, run `codex login`.
2. In the same terminal, run this. It builds the tool server, creates the profile and starts Codex:

   ```sh
   cd /Users/rodrigo/projects/trotline-20261227-free-root-agent-instructions \
     && npm ci && npm run build \
     && { test ! -e ~/.codex/investigator.config.toml || { echo "STOP: the profile already exists"; false; }; } \
     && sed "s#/ABSOLUTE/PATH/TO/REPO#$PWD#g" adapters/codex/config.toml > ~/.codex/investigator.config.toml \
     && codex --profile investigator --sandbox read-only --cd "$PWD/workflow"
   ```

   If it prints `STOP: the profile already exists`, end here: do not delete `~/.codex/investigator.config.toml`, and send back that it exists.

3. In Codex, type `/mcp`. It must list `sec_tools` with eight tools.
4. Send this message:

   ```text
   GuardDuty raised a command-and-control DNS finding in account 111122223333 and the ci-deploy-svc key may be compromised. Investigate the whole period of the evidence.
   ```

5. Leave Codex if it started, then run `rm ~/.codex/investigator.config.toml`. Do this also when Codex stopped with an error, but never after the `STOP` message or a failed build, because then step 2 did not create the file. That profile points at this worktree, which is removed later.

**Success:** the first reply contains a header that starts with `=== PHASE 1:`, and there is no error about the model instructions. The tool list alone is not enough, because an old `sec_tools` block in `~/.codex/config.toml` also provides the tools. Send back that first reply.

**If it does not match:** do not merge. Send back the error, or the first reply and what `/mcp` listed.

## Rollback

Revert the merge commit through a pull request. That restores the investigator prompt at the root and removes the profile, the new prompt file and the test together. No data, setting or published artifact on GitHub needs undoing. The revert has not been rehearsed.

After a revert, anyone who created the profile deletes `~/.codex/investigator.config.toml`, because the prompt file it names no longer exists. They then follow the restored Codex guide.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, `AGENTS.md` starts with "Developing this project", and `adapters/codex/prompt.md` exists.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass on macOS and on Linux with Node 22 | done, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json`, unchanged |
| Dependency audit | two advisories, `vite` (critical) and `hono` (low), both already on `main` and in the roadmap inbox; `package.json` and the lock file are unchanged here |
| Check passes on GitHub | not seen yet; needs the pull request |
| Real investigation start | waiting for a person (entry 8 in `unattended-stops.md`) |

## Docs

- Updated in implementation: `README.md`, `adapters/codex/README.md`, `adapters/claude-code/README.md`, `docs/AUTHENTICATION.md` and `docs/product/prd.md`.
- Checked again for this plan: no other page describes the old location, the HTML manual and architecture page included.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change moves instructions for coding agents and adds a test; it ships no package, image or service.
