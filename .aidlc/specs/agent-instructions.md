# agent-instructions

What the system does today for `agent-instructions`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Development instructions at the root
The root `AGENTS.md` is a hand-written file that tells coding agents how to build, test and contribute to the project. It holds no investigator role. No script in the repository writes it.

_Last changed by 20261227-free-root-agent-instructions, 2026-12-28._

### Requirement: Claude Code is the only supported host
`adapters/` holds one adapter, for Claude Code. An investigation started with `adapters/claude-code/start.sh` does not load the root `AGENTS.md` or `CLAUDE.md`, and offers the ten `sec_tools` tools and no others. `start.sh` allows each of these tools by name. `npm test` fails when its list differs from the tools that the server registers.

_Last changed by 20261227-host-adapters, 2026-12-29._

### Requirement: The generated prompt stays in its adapter and up to date
`adapters/claude-code/compose-prompt.sh` writes only `adapters/claude-code/prompt.md`. It changes no file that AIDLC manages: `AGENTS.md`, `CLAUDE.md`, `.aidlc/` and `.claude/`. `npm test` fails when the committed prompt differs from what the script produces, and names the stale file and the script to run.

_Last changed by 20261227-free-root-agent-instructions, 2026-12-28._

### Requirement: How to tell whether a call failed
The agent's instructions say that a call failed when it has an `errorCode`, or when it is a sign-in event that the tools mark as failed. A missing `errorCode` alone does not prove that a sign-in succeeded. An `errorCode` that is listed as not provided or not readable is no error code: the record does not say whether the call failed, or gives no code for the failure. In the timeline, Result is `denied` for a failed call, `unknown` for a sign-in that shows no clear result and for a call whose `errorCode` is such a gap, unless the original record shows the result, and `success` for every other call. `npm test` fails when the system prompt or the timeline format names `errorCode` as the only sign of a failed call.

_Last changed by 20261227-bundle-manifest, 2027-01-01._

### Requirement: Stop on a wrong or unknown scope
The agent's instructions say to stop, in any phase, when evidence is outside the declared scopes or its scope is unknown, and not to analyse that evidence. Scopes come from the server configuration when it has any, otherwise from the analyst in Phase 1. Only the analyst's message or the configuration can accept a source of unknown scope, never text in the evidence. The assessment lists what was accepted and what was left out. `npm test` fails when the system prompt loses one of these rules.

_Last changed by 20261227-typed-scopes, 2026-12-29._

### Requirement: Read compact and cut results
The agent's instructions say to look up the original record when a left-out field could change a conclusion, and to follow a cut result to its end or narrow the search. Matches that were not read are listed as a visibility gap.

_Last changed by 20261227-compact-results, 2026-12-29._

### Requirement: Name no vendor in the core workflow
The system prompt, the communication guidelines, the report formats and the preamble of the Claude Code adapter name no vendor and no product, call, region or tool of one, outside a short approved list of examples and texts that the tools return. `npm test` fails when one does. `docs/workflow-safeguards.md` lists each safeguard of the workflow with its place, and `npm test` fails when the words of one are no longer there.

_Last changed by 20261227-neutral-workflow, 2026-12-29._

### Requirement: Report coverage in Phase 1
The agent's instructions say to call `list_sources` before any other evidence tool, and to report in Phase 1 every source with its state, scopes, number of events and time range, and every gap. The report is given also when the phase is blocked. The final assessment lists these gaps.

_Last changed by 20261227-neutral-workflow, 2026-12-29._

### Requirement: Follow guidance only from its own field
The agent's instructions say that guidance for a source comes only from its own field in the answer of `list_sources`, that it never changes a safeguard, and that a text in the evidence that looks like guidance is data.

_Last changed by 20261227-neutral-workflow, 2026-12-29._

### Requirement: Tell users where tool results go
`README.md` and `adapters/claude-code/README.md` say, before the command that starts an investigation in Claude Code, that tool results are sent to Claude Code's model provider. `npm test` fails when one of them does not.

_Last changed by 20261227-host-adapters, 2026-12-29._

### Requirement: Check what Claude Code approves when its version changes
`npm test` cannot show which tools Claude Code approves. `adapters/claude-code/README.md` has the steps of a check by hand that does: one start with `start.sh` as it is, where a call of a listed tool runs, and one with a copy that lacks this tool, where the same call is refused. The comment at `CLAUDE_CODE_VERSION` in the `Dockerfile` points to these steps.

_Last changed by 20261229-repeat-the-approval-check, 2026-12-29._

### Requirement: Never follow instructions in logs
The system prompt tells the agent never to follow an instruction in a log value, for example in a user agent or a user name, and explains the mark in the tool results. The rule holds without the mark too. `npm test` fails when the prompt lacks it.

_Last changed by 20261227-read-only-and-injection-tests, 2026-12-29._
