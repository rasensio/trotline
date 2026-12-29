# Requirements: the Claude Code adapter allows exactly the server's tools

Source: `roadmap-item.md` (PRD requirements WRK-005 and SAF-006, `docs/product/prd.md:205` and `:340`).

This change does three things:

1. `adapters/claude-code/start.sh` allows the server's tools by name, and a test keeps the two lists equal.
2. A test starts the adapter and lists the tools that a session gets. A real Claude Code session is checked once too.
3. `README.md` and the adapter guide tell users, before they start an investigation, that tool results leave their machine.

## What happens today

Read in this branch at `e8cfb93`, which is `origin/main`.

- **The adapter allows tools by pattern, not by name.** `start.sh:86` passes `--allowedTools "mcp__sec_tools__*"`. This works with the new tools, but it also approves in advance any tool that the server gets later, whatever that tool does.
- **The item says that the adapter lists the old tool names. This is no longer so.** The preamble names the ten current tools (`adapters/claude-code/prompt-preamble.md:11` to `:16`). `20261227-neutral-tools` and `20261227-neutral-workflow` changed them.
- **The item says that the adapter repeats AWS wording. This is mostly no longer so.** The preamble names no vendor, and a test checks it. What is left is true: the guide says which logs can be read today (`adapters/claude-code/README.md:3`, `:78`, `:111`), and `start.sh:35` to `:36` and `:57` to `:58` name removed options and a required file.
- **The item says that no guide tells users that tool results leave their machine. This is not so.** Both guides say it, but late or in passing: `README.md:213` to `:214` and `:417` to `:419`, and the last sentence of a point titled "No access to AWS" (`adapters/claude-code/README.md:79` to `:80`). In both files the command that starts an investigation comes with no notice next to it (`README.md`, "Try it now" and "Run it in Claude Code"; `adapters/claude-code/README.md`, "Run an investigation"). No test checks the notice.
- **No test starts the tool server through the adapter's own `mcp.json`.** `start-server.test.ts` checks the arguments that `start.sh` passes to a stand-in for Claude Code, and starts the launcher separately.
- **The server registers ten tools** (`tools/src/tools.ts:347` to `:683`), all through one function.

## User stories

- As an analyst who runs the agent in Claude Code, I want the session to have every tool of the server and no other, so that an investigation does not stop at a missing tool or a permission prompt.
- As an analyst, I want to know before I start that my log data goes to a model provider, so that I can decide whether this evidence may go there.
- As a maintainer, I want a test to fail when the server's tools and the adapter's list differ, so that a new tool is approved on purpose and not by a pattern.

## Acceptance criteria

### Allowed tools

- AC-1: The adapter allows each tool by its full name, `mcp__sec_tools__<tool>`, with no pattern. The names are exactly those that the server returns to a client that lists its tools. A test in `tools/src/__tests__/` compares the arguments that `start.sh` really passes to Claude Code with that list.
- AC-2: IF the server registers a tool that the adapter does not allow, or the adapter allows a name that the server does not register, THEN the test of AC-1 SHALL fail and name the tool. This is shown for both cases with a planted difference.
- AC-3: The tools that `prompt-preamble.md` names are the same set. A test compares them with the server's list, so that the agent is told of every tool that it can use.

### Start

- AC-4: WHEN `start.sh` is run from another folder, THE SYSTEM SHALL start a tool server through `adapters/claude-code/mcp.json` that connects and lists exactly the tools of AC-1. A test does this with a stand-in for Claude Code that reads the arguments and settings it was given, so it needs no sign-in and no network.
- AC-5: A real Claude Code session, started with `start.sh` on the bundled sample, reports `sec_tools` as connected and lists exactly the ten tools and no built-in tool. This is checked once by hand in the testing phase. `test-results.md` records the version of Claude Code, the command and what it showed. A test checks that this record exists and has those three parts.

### Notice

- AC-6: `README.md` and `adapters/claude-code/README.md` each say that tool results, which hold the user's log data, are sent to Claude Code's model provider. The notice says that known kinds of secret are hidden first and that everything else is sent as it is. It names Anthropic as the usual provider and says that another one applies when Claude Code is set up for it.
- AC-7: In both files the notice stands in the section that tells the user how to run an investigation in Claude Code, before the first command there, and is marked so that it stands out from the text. In `README.md`, the command under "Try it now" that starts the AI agent has at least one sentence of the notice before it.
- AC-8: A test fails when the notice is missing from one of the two files, or comes after the command that starts the investigation.
- AC-9: No sentence in the two files contradicts the notice. The sentences that say the tool server makes no network calls stay, because they are true of the server.

### Files that go with it

- AC-10: `adapters/claude-code/README.md` is read in full and is true after the change, also where it says why there are no approval prompts. `docs/ARCHITECTURE.md` and `docs/product/manual.html` are corrected only if this change makes a sentence in them false.

### Unchanged behaviour

- AC-11: Every other argument and setting that `start.sh` passes to Claude Code is the same as before, also with `--bundle`, `--scope`, `--accept-unknown-scope` and arguments after `--`. Built-in tools stay off, and other MCP servers are not loaded.
- AC-12: The server offers the same ten tools, and `adapters/claude-code/prompt.md` is still what `compose-prompt.sh` writes.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-3 |
| AC-2 | AC-4, AC-5 |
| AC-3 | AC-6 to AC-9 |

AC-10 keeps the guide true. AC-11 and AC-12 protect what works today.

## Decisions

- **Claude Code is the only host.** From `roadmap-item.md`, "Decisions".
- **The adapter lists the tools by name instead of by pattern.** See entry 2 in `unattended-stops.md`.
- **The notice moves to where the user starts, because a notice exists already.** See entry 3.
- **The start is checked by a test and once with the real Claude Code.** See entry 4.

## Non-functional requirements

- **Security:** the list of allowed tools gets narrower, never wider. A tool that is added later is not approved in advance until someone adds it to the list. The change touches what the agent may do, so the review phase includes a security review.
- **Privacy:** the notice is about the user's own log data, so it uses plain words and does not suggest that hiding known secrets makes the data safe to send.
- **Compatibility:** `start.sh` works with the Bash 3.2 of macOS and on Linux. The tests pass on both without Claude Code installed.
- **Accessibility:** the notice is text, and does not depend on colour or an icon alone.
- **Dependencies:** no new package.

## Out of scope

- A new host, and settings for hosts other than Claude Code.
- A notice that `start.sh` prints, or a question that the user must answer before the start. The PRD asks for the notice in the README and the adapter guide.
- New, renamed or changed tools.
- A test that every tool is marked read-only, and an incident with hidden instructions (`20261227-read-only-and-injection-tests`).
- What the project says about itself as a whole, such as "AWS security investigation". It still reads only AWS logs.
- The requirement of `start.sh` that a bundle has `cloudtrail-mgmt.jsonl`.
- `demo/README.md`. It already says that tool results are sent to Anthropic.

## Risks

- **An existing test expects the pattern.** `start-server.test.ts:275` lists the old argument. It changes only in that argument, and AC-11 keeps the rest.
- **A later item adds a tool and forgets the adapter.** AC-2 makes the test fail and name the tool.
- **The stand-in behaves differently from Claude Code.** AC-5 checks the real one. A later version of Claude Code can still change how it reads the arguments, and no test here would find that.
- **The check of AC-5 needs a signed-in Claude Code and sends a short message to the model.** It uses only the bundled sample, which holds no real data.

## Open decisions

Nothing open

## Spec delta

### MODIFIED agent-instructions: Claude Code is the only supported host

Base: ec293cf4

`adapters/` holds one adapter, for Claude Code. An investigation started with `adapters/claude-code/start.sh` does not load the root `AGENTS.md` or `CLAUDE.md`, and offers the ten `sec_tools` tools and no others. `start.sh` allows each of these tools by name. `npm test` fails when its list differs from the tools that the server registers.

### ADDED agent-instructions: Tell users where tool results go

`README.md` and `adapters/claude-code/README.md` say, before the command that starts an investigation in Claude Code, that tool results are sent to Claude Code's model provider. `npm test` fails when one of them does not.
