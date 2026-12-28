# Requirements: free the root agent instructions

Source: `roadmap-item.md` (PRD requirements FND-001, FND-002 and FND-005, `docs/product/prd.md:159-163`).

## What happens today

Checked in this branch, which matches `main` at `dbaf31b`:

- **The root file is the investigator prompt.** `adapters/codex/compose-agents.sh:20` writes the whole root `AGENTS.md`. The result tells the agent it is "an AWS security investigation assistant" (`AGENTS.md:5`) and allows "no file writes or edits".
- **AIDLC would lose its block.** The script replaces the file (`adapters/codex/compose-agents.sh:22-27`), so anything AIDLC adds to it disappears on the next run. No such block exists yet: AIDLC is set up here for Claude Code only (`.aidlc/config.yaml`, `platforms`).
- **The other two scripts are already safe.** They write only `adapters/claude-code/prompt.md` and `adapters/kiro-crew/prompt.md`.
- **Nothing detects a stale prompt.** No test runs or reads the compose scripts. All three prompts are up to date today: running the scripts changed no file.
- **Codex reads both files.** With Codex CLI 0.179.0, a session started in a subfolder loads the root `AGENTS.md` and the subfolder's own. With `project_root_markers=[]` it loads only the subfolder's. Tried in a scratch repository with `codex debug prompt-input`, which needs no model call.
- **The Codex prompt uses paths from the root.** It points to output formats under `workflow/schemas/` (`adapters/codex/agents-preamble.md:30-31`). Those paths stop resolving if Codex starts in another folder and nothing else changes.
- **`CONTRIBUTING.md` does not mention the old location.** The roadmap item lists it among the files to correct, but it has no reference to `AGENTS.md` or to the scripts.

## User stories

- As a developer using a coding agent, I want the agent to get development instructions when I open it at the root, so that it can change code instead of refusing to write files.
- As an analyst using Codex, I want a documented way to start an investigation, so that the move does not cost me the read-only investigator.
- As a maintainer, I want a stale generated prompt to fail the tests, so that the three adapters never drift from the methodology.

## Acceptance criteria

### Root instructions

- AC-1: The root `AGENTS.md` says how to build, test and contribute to this project. It gives the agent no investigator role, contains none of the investigation methodology, and does not forbid writing files.
- AC-2: The root `AGENTS.md` is written by hand. It carries no "generated" notice, and no script in the repository writes it.

### Codex investigation

- AC-3 (retired 2026-12-28, superseded by AC-14): the Codex compose script writes only under `adapters/codex/`.
- AC-4 (retired 2026-12-28, superseded by AC-16): the documented Codex start loads the investigator instructions and not the root file.
- AC-5 (retired 2026-12-28, superseded by AC-16): every path in the Codex instructions exists where Codex starts.
- AC-6 (retired 2026-12-28, superseded by AC-16): the Codex guide documents the start command and the source of its instructions.

### Compose scripts

- AC-7 (retired 2026-12-28, superseded by AC-14): all three compose scripts leave the files AIDLC manages unchanged.
- AC-8 (retired 2026-12-28, superseded by AC-15): a stale Codex, Claude Code or Kiro Crew prompt fails `npm test`.

### References

- AC-9: `README.md`, `CONTRIBUTING.md`, `docs/product/prd.md`, and the files under `adapters/` make no statement that the root `AGENTS.md` holds, or is generated from, the investigation methodology.

### Unchanged behaviour

- AC-10 (retired 2026-12-28, superseded by AC-17): the Claude Code and Kiro Crew prompts do not change.
- AC-11 (retired 2026-12-28, superseded by AC-17): the Codex instructions hold the whole methodology and forbid changes.
- AC-12 (retired 2026-12-28, superseded by AC-16): the Codex command uses the read-only sandbox.
- AC-13: `adapters/claude-code/start.sh` still keeps the root `AGENTS.md` and `CLAUDE.md` out of an investigation session.

### Claude Code only (Amendment 1)

- AC-14: WHEN `adapters/claude-code/compose-prompt.sh`, the only compose script, runs, THE SYSTEM SHALL write `adapters/claude-code/prompt.md` and leave every other file unchanged, including `AGENTS.md`, `CLAUDE.md` and everything under `.aidlc/` and `.claude/`.
- AC-15: IF the committed Claude Code prompt differs from what its compose script produces, THEN THE SYSTEM SHALL fail `npm test` and name the stale file and the script to run.
- AC-16: `adapters/` holds only the Claude Code adapter. Code, tests, `README.md`, `AGENTS.md`, `docs/` and `workflow/` do not mention Codex or Kiro, except the dated note in PRD requirement WRK-005 that records the removal. `evidence/` and `evaluation/reference-results/` do not change, because `kiro` there is log data.
- AC-17: The Claude Code prompt is byte-for-byte the same as before this change. It contains the whole of `workflow/system-prompt.md` and tells the agent it has no shell, file or web access.
- AC-18: WHEN `adapters/claude-code/start.sh` starts, THE SYSTEM SHALL offer the eight `sec_tools` tools.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-2 |
| AC-2 | none: the Codex adapter is removed (Amendment 1) |
| AC-3 | AC-14 |
| AC-4 | AC-15 |
| AC-5 | AC-9, AC-13 |
| "Codex investigation still works", and the Challenge section | none: the Codex adapter is removed (Amendment 1) |

## Decisions

- **Where the Codex instructions go:** under `adapters/codex/`. The exact file, and how Codex is started, are design choices (`roadmap-item.md`, `## Decisions`).
- **The two instruction sets never mix.** The item allows either "the investigator instructions win" or "the root file is not read". AC-4 takes the second, because it can be checked and does not depend on how a model settles a conflict. Logged as entry 2 in `unattended-stops.md`.
- **References beyond the three files the item names** are corrected too, because the move makes them false. Logged as entry 3 in `unattended-stops.md`.

## Non-functional requirements

- **Security:** AC-4, AC-11, AC-12 and AC-13 keep the investigator read-only. The change touches no credential, permission or tool. SAF-001 to SAF-008 are not affected.
- **Compatibility:** the tests run with `npm test` on Linux with Node 22 and on macOS, and need neither Codex nor a network connection.
- **Performance:** no target.
- **Accessibility:** not relevant; there is no user interface.

## Out of scope

- Rewriting the investigation method or the output formats.
- Changing the pull request check. It already runs `npm test`, so AC-8 takes effect there without a workflow change.
- Setting AIDLC up for Codex. This change only makes it safe to do.
- The Kiro Crew bot file (`incident-response-agent.kirobot`). It is built from its own `rules.md`, not from a compose script.

## Notes for design and testing

- The stale-prompt test must not regenerate the committed files before comparing them, or it can never fail. Running the scripts on a temporary copy avoids this and also serves AC-7.
- AC-4 needs a real Codex to prove. `codex debug prompt-input` shows what is loaded, and Codex is installed on this machine but not in the pull request check. The automated test can check the documented command; the real result goes into the test evidence with the Codex version.

## Open decisions

Nothing open

## Spec delta

### ADDED agent-instructions: Development instructions at the root

The root `AGENTS.md` is a hand-written file that tells coding agents how to build, test and contribute to the project. It holds no investigator role. No script in the repository writes it.

### ADDED agent-instructions: Claude Code is the only supported host

`adapters/` holds one adapter, for Claude Code. An investigation started with `adapters/claude-code/start.sh` does not load the root `AGENTS.md` or `CLAUDE.md`, and offers the eight `sec_tools` tools and no others.

### ADDED agent-instructions: The generated prompt stays in its adapter and up to date

`adapters/claude-code/compose-prompt.sh` writes only `adapters/claude-code/prompt.md`. It changes no file that AIDLC manages: `AGENTS.md`, `CLAUDE.md`, `.aidlc/` and `.claude/`. `npm test` fails when the committed prompt differs from what the script produces, and names the stale file and the script to run.

## Amendment 1 — 2026-12-28, after a person's check of entry 8
- **Retires:** AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-10, AC-11, AC-12
- **Issues:** AC-14, AC-15, AC-16, AC-17, AC-18
- **Reopens:** design
- **Reason:** Rodrigo decided on 2026-12-28 to support Claude Code only, and approved deleting `adapters/codex` and `adapters/kiro-crew`. Sections above that describe Codex or Kiro Crew record what was true before this amendment.
