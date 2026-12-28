# Deployment record: free the root agent instructions

## Release plan

Rewritten on 2026-12-28 for Amendment 1: Claude Code is the only supported host.

### What is released

- The root `AGENTS.md` becomes hand-written development instructions.
- The Codex and Kiro Crew adapters, the Kiro Crew bot included, are removed. The README, guides and PRD describe Claude Code only.
- `npm test` fails when the Claude Code prompt is out of date, when its compose script writes any other file, or when `adapters/` holds another adapter.

The tool server changes in comments only. `package.json` and the lock file do not change. There is no new version, package or image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`.

**Codex and Kiro Crew users lose their adapter.** After pulling, an agent or profile they installed from it may point at files that no longer exist. They can move to Claude Code, or stay on an older commit. Claude Code users do nothing.

### Steps, in order

1. Bring `main` into the branch of pull request #4. `docs/ARCHITECTURE.md` will conflict in "Analyst in the loop": `main` corrected the tool count in the Kiro Crew sentence that this branch replaces. Keep this branch's sentence.
2. Wait for "Build and test" on the pull request. It must pass.
3. A person does the check below. This must happen before the merge.
4. Merge.

### Before the merge: a person starts Claude Code once

This proves that the remaining adapter works in a real session. It uses the bundled sample and no AWS account. It can be done now.

1. If you may be signed out of Claude Code, run `claude auth login` in a terminal.
2. In the same terminal, run:

   ```sh
   cd /Users/rodrigo/projects/trotline-20261227-free-root-agent-instructions \
     && npm ci && npm run build && npm test \
     && test ! -e adapters/codex && test ! -e adapters/kiro-crew && echo 'FOLDERS GONE' \
     && ./adapters/claude-code/start.sh
   ```

3. In Claude Code, type `/mcp` and look at `sec_tools`. Then type `/exit`.

**Success:** all tests pass, `FOLDERS GONE` is printed, and `/mcp` shows `sec_tools` connected with eight tools. Send back that it passed.

**If it does not match:** do not merge. Send back the last lines printed, or what `/mcp` shows.

## Rollback

Revert the merge commit through a pull request. That restores both removed adapters and the investigator prompt at the root. No data, setting or published artifact on GitHub needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, `AGENTS.md` starts with "Developing this project", and `adapters/` holds only `claude-code`.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass on macOS | done after Amendment 1, `test-results.md` |
| Build and tests pass on Linux with Node 22 | done before Amendment 1 only; the pull request check covers it |
| Code review | done before Amendment 1 only; the removal has not been reviewed |
| Dependencies pinned | done, by `package-lock.json`, unchanged |
| Dependency audit | not repeated; two advisories, `vite` (critical) and `hono` (low), were already on `main` and in the roadmap inbox |
| Real start in Claude Code | waiting for a person (entry 8 in `unattended-stops.md`) |

## Docs

- Updated: `README.md`, `AGENTS.md`, `adapters/claude-code/README.md`, `workflow/README.md`, `docs/ARCHITECTURE.md`, `docs/AUTHENTICATION.md`, the PRD, the HTML manual and the architecture page.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change moves instructions for coding agents, removes two adapters and adds a test; it ships no package, image or service.
