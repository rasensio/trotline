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

- AC-3: WHEN `adapters/codex/compose-agents.sh` runs, THE SYSTEM SHALL write the Codex investigator instructions to a file under `adapters/codex/` and to no other place.
- AC-4: WHEN Codex is started the way `adapters/codex/README.md` documents, THE SYSTEM SHALL load the investigator instructions and SHALL NOT load the root development instructions.
- AC-5: Every file path that the Codex investigator instructions tell the agent to read leads to an existing file from the folder where the documented command starts Codex.
- AC-6: `adapters/codex/README.md` gives the full command to start an investigation, says where the instructions are and how to regenerate them, and no longer says that a Codex session at the root is an investigator.

### Compose scripts

- AC-7: WHEN all three compose scripts run, THE SYSTEM SHALL leave `AGENTS.md`, `CLAUDE.md` and every file under `.aidlc/` and `.claude/` unchanged.
- AC-8: IF the committed Codex, Claude Code or Kiro Crew prompt differs from what its compose script produces, THEN THE SYSTEM SHALL fail `npm test` and name the stale file and the script to run.

### References

- AC-9: `README.md`, `CONTRIBUTING.md`, `docs/product/prd.md`, and the files under `adapters/` make no statement that the root `AGENTS.md` holds, or is generated from, the investigation methodology.

### Unchanged behaviour

- AC-10: The Claude Code and Kiro Crew prompts are byte-for-byte the same as before this change.
- AC-11: The Codex investigator instructions still contain the whole of `workflow/system-prompt.md`, unmodified, and still forbid changing anything.
- AC-12: The documented Codex command still uses the read-only sandbox.
- AC-13: `adapters/claude-code/start.sh` still keeps the root `AGENTS.md` and `CLAUDE.md` out of an investigation session.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-2 |
| AC-2 | AC-3, AC-6 |
| AC-3 | AC-7 |
| AC-4 | AC-8 |
| AC-5 | AC-9, AC-13 |
| "Codex investigation still works", and the Challenge section | AC-4, AC-5, AC-11, AC-12 |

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

### ADDED agent-instructions: Codex investigator instructions in the adapter

The Codex investigator instructions are generated into `adapters/codex/`. An investigation started with the command in `adapters/codex/README.md` loads them, does not load the root development instructions, and uses the read-only sandbox.

### ADDED agent-instructions: Generated prompts stay in their adapters and up to date

The three compose scripts change no file that AIDLC manages: `AGENTS.md`, `CLAUDE.md`, `.aidlc/` and `.claude/`. `npm test` fails when the committed Codex, Claude Code or Kiro Crew prompt differs from what its compose script produces, and names the stale file and the script to run.
