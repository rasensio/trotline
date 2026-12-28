# agent-instructions

What the system does today for `agent-instructions`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Development instructions at the root
The root `AGENTS.md` is a hand-written file that tells coding agents how to build, test and contribute to the project. It holds no investigator role. No script in the repository writes it.

_Last changed by 20261227-free-root-agent-instructions, 2026-12-28._

### Requirement: Claude Code is the only supported host
`adapters/` holds one adapter, for Claude Code. An investigation started with `adapters/claude-code/start.sh` does not load the root `AGENTS.md` or `CLAUDE.md`, and offers the eight `sec_tools` tools and no others.

_Last changed by 20261227-free-root-agent-instructions, 2026-12-28._

### Requirement: The generated prompt stays in its adapter and up to date
`adapters/claude-code/compose-prompt.sh` writes only `adapters/claude-code/prompt.md`. It changes no file that AIDLC manages: `AGENTS.md`, `CLAUDE.md`, `.aidlc/` and `.claude/`. `npm test` fails when the committed prompt differs from what the script produces, and names the stale file and the script to run.

_Last changed by 20261227-free-root-agent-instructions, 2026-12-28._
