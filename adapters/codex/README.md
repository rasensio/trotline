# Codex Adapter

Run Incident Response Agent's AWS security investigation in the
[OpenAI Codex CLI](https://github.com/openai/codex). Codex drives the same read-only
MCP tool server (`tools/`) and six-phase methodology (`workflow/`) as the other
adapters. Both parts load through a Codex profile, a settings file that applies only when
you ask for it by name:

- **Instructions:** [`prompt.md`](./prompt.md) in this folder. The profile loads it in
  place of Codex's built-in instructions, and skips the root `AGENTS.md`, which is for
  developing this project.
- **Tools:** the `sec_tools` MCP server.

## Prerequisites

- Node.js 22 or later
- Codex CLI, installed and signed in. Follow the
  [official install instructions](https://github.com/openai/codex#quickstart), for
  example `npm install -g @openai/codex` or `brew install --cask codex`, then run
  `codex` and sign in. This guide was tested with Codex CLI 0.179.0.
- For live investigation only: read-only AWS credentials (see
  [docs/AUTHENTICATION.md](../../docs/AUTHENTICATION.md))

## Set up

1. **Build the tool server.** From the repo root:

   ```bash
   npm install
   npm run build
   ```

2. **Create the profile.** From the repo root, copy [`config.toml`](./config.toml) to
   `~/.codex/investigator.config.toml`:

   ```bash
   cp adapters/codex/config.toml ~/.codex/investigator.config.toml
   ```

   In the copy, replace every `/ABSOLUTE/PATH/TO/REPO` with the absolute path to your
   clone (run `pwd` from the repo root to get it). Then choose where the evidence comes
   from:

   - **Option 1, offline:** investigates the bundled sample incident. No AWS needed.
     This is the default. Start here.
   - **Option 2, live:** investigates a real AWS account through an AWS profile.
     Comment out the Option 1 blocks and uncomment the Option 2 blocks.
     Credentials are resolved from the AWS credential chain and are never written
     into the config. The agent can do whatever the credentials allow, so we
     recommend a least-privilege read-only role. Codex passes only a fixed set of
     environment variables to MCP servers. A named profile works as-is; if you use
     credentials exported as environment variables, uncomment the `env_vars` line in
     that block so Codex forwards them. See
     [docs/AUTHENTICATION.md](../../docs/AUTHENTICATION.md) and
     [docs/IAM-POLICY.md](../../docs/IAM-POLICY.md).

   **If you set this up before the profile existed,** remove the old
   `[mcp_servers.sec_tools]` and `[mcp_servers.sec_tools.env]` blocks from
   `~/.codex/config.toml`. Without the profile, Codex no longer loads the investigator
   instructions.

3. **Start Codex with the profile, in a read-only sandbox.**

   ```bash
   codex --profile investigator --sandbox read-only --cd /path/to/your/clone/workflow
   ```

   Keep `workflow` at the end of the path: the instructions refer to the output schemas
   relative to that folder.

   Unlike the Kiro Crew adapter, Codex can run shell commands. The instructions tell it
   not to change anything, and `--sandbox read-only` enforces that for the commands it
   runs: it can read files (such as the output schemas) but can't write them. The sandbox
   covers shell commands, not MCP tools; the investigation tools are read-only on their
   own, and AWS access is limited by your IAM policy.

4. **Check that the tools are connected.** Type `/mcp` in Codex. You should see
   `sec_tools` with eight tools: `evidence_search`, `evidence_aggregate`,
   `list_findings`, `query_state`, `dns_search`, `network_search`,
   `s3_access_search`, and `catalog_lookup`.

5. **Check that the investigator instructions were loaded.** After you describe the event
   (see the next section), the first reply must contain a header that starts with
   `=== PHASE 1:`. The tool list does not prove this: an old `sec_tools` block in
   `~/.codex/config.toml` provides the tools without the profile.

   If the tools or the header are missing, stop. Codex gives no error when it can't find a
   profile, and starts with the development instructions instead. Check that the command
   includes `--profile investigator`, and that the file is named exactly
   `~/.codex/investigator.config.toml`.

## Run an investigation

Start a new session with the command above for each investigation. Describe the
suspected event: what was reported, the time window, and the account in scope. Name the
account the tool server is connected to (`111122223333` for the bundled sample, or your
live profile's account); otherwise the agent stops at Phase 1 and asks about scope. Codex
works through the six phases, calls the `mcp__sec_tools__*` tools for
evidence, and stops at the end of each phase for you to review before it continues.

To try it on the bundled sample (Option 1), see the scenario description in
[evidence/sample-incident/README.md](../../evidence/sample-incident/README.md)
for a starting report.

For live investigations, give a narrow time window (for example a one- to two-hour
span). That keeps the CloudTrail load small and the run fast.

## How approvals work

All eight tools are read-only and say so to Codex (they set the MCP `readOnlyHint`
annotation). With `default_tools_approval_mode = "writes"`, Codex runs them without
asking and would still ask before running any tool that is not read-only. This
controls prompting only. Read-only access to AWS is enforced by IAM, not by this
setting.

## Notes

- **Without the profile, you get a development session.** Codex then reads the root
  `AGENTS.md`, which is for working on the code. It also has no investigation tools,
  unless an old `sec_tools` block is still in `~/.codex/config.toml`.
- **Your personal instructions still apply.** Codex loads `~/.codex/AGENTS.md` in every
  session, including investigations.

## For maintainers: keeping prompt.md in sync

`prompt.md` is generated from `workflow/system-prompt.md` plus the Codex-specific
preamble in [`agents-preamble.md`](./agents-preamble.md). After
changing either file, regenerate it and commit the result:

```bash
./adapters/codex/compose-agents.sh
```

Do not edit `prompt.md` by hand; the compose step overwrites it. `npm test` fails when it is
out of date.
