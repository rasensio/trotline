# Spec fold — 20261227-free-root-agent-instructions

Folded on 2026-12-28 from `.aidlc/state/20261227-free-root-agent-instructions/requirements.md`.

## Operations

- ADDED agent-instructions: Development instructions at the root — none → 3d44c77e
- ADDED agent-instructions: Claude Code is the only supported host — none → cfadd7ab
- ADDED agent-instructions: The generated prompt stays in its adapter and up to date — none → d4de902c

## Delta as written

## Spec delta

### ADDED agent-instructions: Development instructions at the root

The root `AGENTS.md` is a hand-written file that tells coding agents how to build, test and contribute to the project. It holds no investigator role. No script in the repository writes it.

### ADDED agent-instructions: Claude Code is the only supported host

`adapters/` holds one adapter, for Claude Code. An investigation started with `adapters/claude-code/start.sh` does not load the root `AGENTS.md` or `CLAUDE.md`, and offers the eight `sec_tools` tools and no others.

### ADDED agent-instructions: The generated prompt stays in its adapter and up to date

`adapters/claude-code/compose-prompt.sh` writes only `adapters/claude-code/prompt.md`. It changes no file that AIDLC manages: `AGENTS.md`, `CLAUDE.md`, `.aidlc/` and `.claude/`. `npm test` fails when the committed prompt differs from what the script produces, and names the stale file and the script to run.
