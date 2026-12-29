# Claude Code Adapter

Run Incident Response Agent's AWS security investigation in
[Claude Code](https://code.claude.com/docs/en/overview). Claude Code drives the
read-only MCP tool server (`tools/`) and follows the six-phase methodology
(`workflow/`).

[`start.sh`](./start.sh) starts a Claude Code session with:

- **Instructions:** [`prompt.md`](./prompt.md) as the system prompt.
- **Tools:** the ten `sec_tools` investigation tools, and nothing else.

It installs nothing and doesn't change your Claude Code settings.

## Prerequisites

- Node.js 22 or later
- Claude Code, [installed](https://code.claude.com/docs/en/setup) and signed in
- macOS, Linux, or WSL (the scripts need Bash)

## Set up

Build the tool server from the repo root:

```bash
npm install
npm run build
```

## Run an investigation

> [!IMPORTANT]
> **Tool results leave your machine.** They hold your log data, and Claude Code sends them to its
> model provider. This is usually Anthropic, or another provider when your Claude Code is set up
> for one. [Known kinds of secret](../../README.md#hidden-secrets) are hidden first. Everything else is sent as
> it is, also secrets of other kinds. Before you start, check that this evidence may go there.

Start a new session for each investigation, using one of these:

```bash
# Bundled sample incident. Start here.
./adapters/claude-code/start.sh

# Your own exported logs (see "Investigate your own exported logs offline" in the README)
./adapters/claude-code/start.sh --bundle /path/to/my-bundle

# The same, with the scopes of the case. The server then compares every record itself.
./adapters/claude-code/start.sh --bundle /path/to/my-bundle \
  --scope tenant:example-org --scope account:111122223333 \
  --accept-unknown-scope s3Access --accept-unknown-scope accountState
```

To pass options to Claude Code itself, put them after `--`, for example
`./adapters/claude-code/start.sh -- --model opus`.

Type `/mcp` to check the connection. You should see `sec_tools` with ten tools.

Then describe the suspected event: what was reported, the time window, and the scopes of
the case, unless you gave them with `--scope`. For the bundled sample, add:

> Account 111122223333 is in scope. I accept the DNS logs, the S3 access logs and the account
> state snapshot, which name no account.

The agent stops when evidence is from another account or tenant, and when a source does not say
where it is from. S3 access logs and `account-state.json` never do. You can accept a source in
one reply, or in advance with `--accept-unknown-scope`: see
[Evidence scope](../../README.md#evidence-scope). The agent also stops at the end of each phase
for you to review before it continues.

For a starting report on the bundled sample, see the scenario description in
[evidence/sample-incident/README.md](../../evidence/sample-incident/README.md).

## What the session can and can't do

- **Known secrets are hidden.** The tools replace known kinds of secret in the evidence before
  Claude sees it, also in original records. Other secrets are not found: see
  [Hidden secrets](../../README.md#hidden-secrets).
- **No shell, file, or web tools.** `start.sh` turns off Claude Code's built-in tools
  (`--tools ""`), so the agent can't change files or run commands.
- **No other MCP servers.** Servers you have configured elsewhere are not loaded
  (`--strict-mcp-config`), so case data can't reach them through the agent.
- **No approval prompts.** `start.sh` approves the ten `sec_tools` tools by name, because all
  ten are read-only. Claude Code asks you before it uses any tool that is not on that list,
  unless your own Claude Code settings allow it.
- **No access to AWS.** The tool server reads only the files in the folder you give it,
  makes no network calls and takes no credentials. Tool results still go to Claude Code's
  model provider.

## Notes

- **Starting `claude` directly doesn't apply these limits.** You get a session for
  developing this project, without the investigation methodology, the `sec_tools` server,
  or the tool restrictions. Use `start.sh` to investigate.
- **Your own Claude Code configuration still applies.** Your user settings, hooks, and
  personal `CLAUDE.md` are loaded as in any session. This repository's own development
  settings, hooks, and `CLAUDE.md` are not.
- **Sessions are saved locally.** Claude Code keeps transcripts, including tool results,
  under `~/.claude/projects/`. Handle them as case data.
- **Large results.** Claude Code saves a tool result longer than about 50,000 characters
  to a file, which this agent can't open. Search results are compact and come in parts of
  40 events, which fit for the sample bundles. Longer events may not. The prompt tells the
  agent to ask again with a lower `limit`, to read a cut result to its end or narrow it, and
  to list what it did not read. If it reports a result it couldn't read, ask it to narrow
  the time window.

## For maintainers: keeping prompt.md in sync

`prompt.md` is generated from [`prompt-preamble.md`](./prompt-preamble.md),
`workflow/system-prompt.md`, the output schemas, and the communication guidelines. After
changing any of them, regenerate it and commit the result:

```bash
./adapters/claude-code/compose-prompt.sh
```

Do not edit `prompt.md` by hand; the compose step overwrites it.

The advice for AWS sources in `workflow/guidance/` is not a part of `prompt.md`. The agent gets it
from `list_sources` when the evidence has AWS sources, so a change of it needs no new `prompt.md`.

## For maintainers: adding or removing a tool

The tool server decides which tools exist, and `start.sh` decides which of them the agent may use
without asking. A new tool is not approved until someone adds it, so decide that on purpose:

1. Change `ALLOWED_TOOLS` in [`start.sh`](./start.sh).
2. Change the list of tools in [`prompt-preamble.md`](./prompt-preamble.md).
3. Run `./adapters/claude-code/compose-prompt.sh`.

`npm test` fails and names the tool when one of the two lists differs from the server.
