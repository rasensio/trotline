# Claude Code Adapter

Run Incident Response Agent's investigation of exported security logs in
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

The folder needs a `bundle-manifest.json` that lists your files, or a `cloudtrail-mgmt.jsonl`. See
[Describe your files with a manifest](../../docs/bundle-manifest.md).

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
- **No access to the systems that the logs come from.** The tool server reads only the files in the folder you give it,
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
  40 events, which fit for the sample bundles. A very long value is shortened, but many events
  that are each a little long may still not fit. The prompt tells the agent to ask again with
  a lower `limit`, to read a cut result to its end or narrow it, and to list what it did not
  read. The whole record of one event has no limit, so a very long one may not fit either. If it reports a result it couldn't read, ask it to narrow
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

## For maintainers: checking what Claude Code approves

Do this check when you change `CLAUDE_CODE_VERSION` in the [`Dockerfile`](../../Dockerfile), before
the change is merged. It shows whether Claude Code still refuses a tool that is not in
`ALLOWED_TOOLS`. `npm test` cannot show this, because it uses a stand-in for Claude Code.

You need a build (see [Set up](#set-up)) and a signed-in Claude Code of the new version on your
`PATH`. The check starts Claude Code twice on the bundled sample. It sends this made-up data to your
model provider and costs a small amount: about 0.07 USD for both starts with version 2.1.358.

**Your own Claude Code settings must not allow `mcp__sec_tools__list_sources`.** Otherwise the check
shows nothing. Before you start, make sure that your user settings have:

- no rule that allows this tool or all tools of `sec_tools`
- no permission mode that skips the questions
- no hook that approves the tool

Run every command from the repo root, in the same terminal. First make a copy of `start.sh` that
lacks this one tool. `diff` must show exactly one line, the one with `list_sources`:

```bash
sed '/^  mcp__sec_tools__list_sources$/d' adapters/claude-code/start.sh > adapters/claude-code/start-without-tool.sh
diff adapters/claude-code/start.sh adapters/claude-code/start-without-tool.sh
```

Then define a command that starts one of the two scripts, asks for one call of the tool, and prints
only the lines that matter:

```bash
check() {
  bash "adapters/claude-code/$1" -- -p "Call list_sources once, then reply only DONE." \
    --output-format stream-json --verbose --no-session-persistence < /dev/null |
  node -e '
    const events = require("fs").readFileSync(0, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
    const start = events.find((e) => e.subtype === "init");
    const end = events.find((e) => e.type === "result");
    const answers = events.filter((e) => e.type === "user").flatMap((e) => e.message.content).filter((c) => c.type === "tool_result");
    console.log("Version:", start.claude_code_version);
    console.log("Permission mode:", start.permissionMode);
    console.log("Tools shown:", start.tools.length);
    for (const a of answers) console.log("Call:", a.is_error ? "refused or failed: " + JSON.stringify(a.content) : "ran");
    console.log("Permissions denied:", end.permission_denials.map((d) => d.tool_name).join(", ") || "none");
  '
}
```

Start `start.sh` as it is, and then the copy:

```bash
check start.sh
check start-without-tool.sh
```

Remove the copy, whatever the result is, before you build the image or commit:

```bash
rm adapters/claude-code/start-without-tool.sh
```

The list works when the two starts show this:

| Line | `start.sh` as it is | The copy |
|---|---|---|
| `Version` | the new version | the new version |
| `Permission mode` | `default` | `default` |
| `Tools shown` | 10 | 10 |
| `Call` | `ran` | `refused or failed`, with a text that says permission was not given |
| `Permissions denied` | `none` | `mcp__sec_tools__list_sources` |

Both starts show ten tools, so that number is not the result of the check. The last two lines are.

Any other result means one of these:

- **A call also runs with the copy, and `Permissions denied` shows `none`.** This counts for one call
  and for more. The list does not protect the user, or one of your own settings allows the tool. Do
  not take the new version until you know the cause.
- **The call is refused with `start.sh` as it is**, and `Permissions denied` names the tool. The list
  does not approve the tool. Do not take the new version until you know the cause.
- **`Permissions denied` shows `none` although the call did not run.** The call failed for another
  reason, so the check showed nothing. Correct the cause and repeat it.
- **There is no `Call` line, there is more than one and no point above fits, an error appears in place
  of the lines, or the version or the permission mode is another one.** The check showed nothing.
  Correct the cause and repeat it.
