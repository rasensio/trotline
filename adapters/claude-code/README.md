# Claude Code Adapter

Run Incident Response Agent's AWS security investigation in
[Claude Code](https://code.claude.com/docs/en/overview). Claude Code drives the same
read-only MCP tool server (`tools/`) and six-phase methodology (`workflow/`) as the
other adapters.

[`start.sh`](./start.sh) starts a Claude Code session with:

- **Instructions:** [`prompt.md`](./prompt.md) as the system prompt.
- **Tools:** the eight `sec_tools` investigation tools, and nothing else.

It installs nothing and doesn't change your Claude Code settings.

## Prerequisites

- Node.js 22 or later
- Claude Code, [installed](https://code.claude.com/docs/en/setup) and signed in
- macOS, Linux, or WSL (the scripts need Bash)
- For live investigation only: read-only AWS credentials (see
  [docs/AUTHENTICATION.md](../../docs/AUTHENTICATION.md))

## Set up

Build the tool server from the repo root:

```bash
npm install
npm run build
```

## Run an investigation

Start a new session for each investigation, using one of these:

```bash
# Bundled sample incident. No AWS needed. Start here.
./adapters/claude-code/start.sh

# Your own exported logs (see "Investigate your own exported logs offline" in the README)
./adapters/claude-code/start.sh --bundle /path/to/my-bundle

# A live AWS account, through a read-only profile
./adapters/claude-code/start.sh --aws --region us-east-1 --profile <your-profile>
```

To pass options to Claude Code itself, put them after `--`, for example
`./adapters/claude-code/start.sh -- --model opus`.

Type `/mcp` to check the connection. You should see `sec_tools` with eight tools.

Then describe the suspected event: what was reported, the time window, and the account
in scope. Name the account the tool server is connected to (`111122223333` for the
bundled sample, or your live profile's account); otherwise the agent stops at Phase 1
and asks about scope. The agent stops at the end of each phase for you to review before
it continues.

For a starting report on the bundled sample, see the scenario description in
[evidence/sample-incident/README.md](../../evidence/sample-incident/README.md).

For live investigations, give a narrow time window (for example a one- to two-hour
span). That keeps the CloudTrail load small and the run fast.

## What the session can and can't do

- **No shell, file, or web tools.** `start.sh` turns off Claude Code's built-in tools
  (`--tools ""`), so the agent can't change files or run commands.
- **No other MCP servers.** Servers you have configured elsewhere are not loaded
  (`--strict-mcp-config`), so case data can't reach them through the agent.
- **No approval prompts.** The `sec_tools` tools are pre-approved because all eight are
  read-only.
- **IAM is still the boundary for AWS.** The agent can do whatever the credentials
  allow. Use a least-privilege read-only role
  ([docs/IAM-POLICY.md](../../docs/IAM-POLICY.md)).

## Notes

- **Starting `claude` directly doesn't apply these limits.** Recent versions of Claude
  Code read the root `AGENTS.md`, which carries the same methodology written for Codex,
  but without the `sec_tools` server or the tool restrictions. Use `start.sh` to
  investigate.
- **Your own Claude Code configuration still applies.** Your user settings, hooks, and
  personal `CLAUDE.md` are loaded as in any session. This repository's own development
  settings, hooks, and `CLAUDE.md` are not.
- **Sessions are saved locally.** Claude Code keeps transcripts, including tool results,
  under `~/.claude/projects/`. Handle them as case data.
- **Large results.** Claude Code saves a tool result longer than about 50,000 characters
  to a file, which this agent can't open. The prompt tells it to split large queries. If
  it reports a result it couldn't read, ask it to narrow the time window.

## For maintainers: keeping prompt.md in sync

`prompt.md` is generated from [`prompt-preamble.md`](./prompt-preamble.md),
`workflow/system-prompt.md`, the output schemas, and the communication guidelines. After
changing any of them, regenerate it and commit the result:

```bash
./adapters/claude-code/compose-prompt.sh
```

Do not edit `prompt.md` by hand; the compose step overwrites it.
