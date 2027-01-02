# Incident Response Agent

An agentic AI assistant that triages suspected security events. It works from logs that
you exported, such as AWS logs and the Okta System Log. Given a reported event, the
agent performs evidence-based triage: it works through a six-phase investigation
workflow, maps findings to the
[Threat Technique Catalog for AWS (TTC)](https://aws-samples.github.io/threat-technique-catalog-for-aws/)
and MITRE ATT&CK, separates confirmed facts from inference, and produces a triage
assessment for an analyst to review.

The agent is designed to be **read-only and analyst-in-the-loop**. It reads log files
that you exported and does not connect to the systems they come from. It presents every
assessment and stakeholder message as a draft for a human to review.

This is sample code, provided for learning and experimentation. Review it, and test
it in your own environment, before using it in an investigation.

This project is based on an
[AWS sample](https://github.com/aws-samples/sample-incident-response-agent). It is not
affiliated with, sponsored by, or endorsed by AWS.

## Try it now

With [Docker](https://docs.docker.com/get-started/get-docker/) you need nothing else
installed. This runs a guided tour of a synthetic incident, with no AI, API key, or
network access while it runs:

```bash
git clone https://github.com/rasensio/trotline.git && cd trotline && docker compose run --rm --build tour
```

To let the AI agent investigate the same incident, run this from the `trotline` folder.
The results of its tools, which hold the log data, are sent to Claude Code's model provider,
usually Anthropic; the data of this incident is made up. Sign in to Claude when asked, then
reply `continue` after each phase. It uses your Claude plan or API credit:

```bash
docker compose run --rm --build investigate
```

See [demo/README.md](./demo/README.md) for API keys, your own logs, and other options.

## Why this agent

- **Evidence-based, not narrative-driven.** It treats denied API calls and missing
  telemetry as evidence, builds an indicator matrix, and bounds the blast radius with
  explicit negative findings, rather than stopping at the first plausible story.
- **Read-only by design.** The tool server reads only the files in the folder you give
  it, makes no network calls and takes no credentials. The Claude Code adapter turns off
  the agent's shell, file and web tools on your machine.
- **Runs in Claude Code.** The core is a stdio MCP tool server plus a methodology prompt
  and output schemas. The included adapter connects them to Claude Code.
- **Works from exported logs.** Investigate the bundled sample incident, or point the
  agent at a folder of your own exported logs, such as AWS logs or an Okta System Log.
  Neither needs access to an AWS account or an Okta tenant.

## How it works

Given a suspected security event, the agent works through six phases:

1. Case Intake, which starts with a report of the sources there are and what they lack
2. Environment Baseline
3. Indicator Analysis
4. Scope Determination
5. Triage Assessment
6. Documentation & Handoff

It pauses at each phase boundary for the analyst to review. Along the way it calls tools
to gather and correlate evidence, reasons about behavioral anomalies, maps activity to
threat techniques, and writes up a verdict with severity, root cause, visibility gaps,
and prioritized remediation.

## What's in the box

- **Investigation tools** (`tools/`): an MCP server with ten read-only tools:
  - `list_sources`: list every source of evidence, with the scopes and dates it covers and what it
    lacks. An absent, an empty and a broken source are three different results. When there are AWS
    sources, it also returns this project's advice for reading them
  - `evidence_search`: search every recorded event at once: sign-ins, API calls, user and role
    changes, data access, DNS lookups and network connections. One search by actor shows what a
    person did in all of them, in the order it happened, when they name the person alike. Otherwise, see
    [Find the same person in AWS](./docs/ocsf-okta-mapping.md#find-the-same-person-in-aws)
  - `evidence_aggregate`: count these events by actor, source IP, operation, region, or service
  - `inventory_search`: list users, credentials, roles, hosts and data stores
  - `list_findings`: list security findings, such as those of Amazon GuardDuty, by severity level
  - `dns_search`: search DNS lookups, such as those in Amazon Route 53 Resolver query logs
  - `network_search`: search network connections, such as those in Amazon VPC Flow Logs
  - `data_access_search`: search requests to stored files, such as those in Amazon S3 server access logs
  - `get_original`: return the log record behind any event or finding, exactly as it was
    written except for [hidden secrets](#hidden-secrets)
  - `catalog_lookup`: map recorded events, such as those of CloudTrail and the Okta System Log, to TTC
    and MITRE ATT&CK techniques, and look up a technique or tactic. A replaced ATT&CK ID gives the
    current one. An event can have no mapping, and the answer then says that this does not mean
    harmless. Techniques that are not in ATT&CK are labelled as an extension

  The DNS, flow-log, and S3-access tools return data when the evidence bundle includes
  those sources. For a source the bundle leaves out, a tool returns no records rather
  than failing. The agent treats that as a visibility gap to flag, not as proof the
  environment is clean.

  Results also say what the evidence lacks. A detail that the log did not supply is shown as
  `not provided by source`, never as an empty value. When records of a source could not be
  read, every answer from it includes `coverage`, with their number.

  Search results are compact. Each event names the fields of its log record that it leaves out,
  and `get_original` returns the whole record. A search returns 40 events unless it asks for
  another number. When more match, the result says how many, and how to get the next part.

  Every record says which account, tenant or other [scope](#evidence-scope) it comes from, so the
  agent can stop when evidence is from the wrong place, or does not say where it is from.
- **Workflow** (`workflow/`): the six-phase methodology prompt, output schemas, and
  communication guidelines, which name no vendor, and separate advice for AWS sources.
  [docs/workflow-safeguards.md](./docs/workflow-safeguards.md) lists each rule that limits the
  agent or makes it stop.
- **Technique catalog** (`catalog/`): all active techniques of MITRE ATT&CK Enterprise 20.2, with
  replaced and deprecated IDs. Mapping packs in `catalog/packs/` link events to techniques. A source has
  one, and can have a second one for links from Sigma rules. `npm run catalog:suggest` suggests such links
  from rule files that you have, and none is used before a person
  [reviewed it](./catalog/README.md#suggestions-from-sigma-rules). The AWS detection and mitigation guidance is in `catalog/ttc.json`. The AWS links and
  most of the guidance are from the public (TLP:CLEAR) Threat Technique Catalog for AWS.
- **Sample evidence** (`evidence/sample-incident/`): a scrubbed, multi-stage incident
  you can investigate offline. All account IDs, access keys, and IP addresses in it are
  placeholders or reserved documentation values.
- **Demo** (`demo/`, `evidence/demo-incident/`): a fully synthetic incident, a guided
  tour of it, and a Docker image to run both.
- **Incident with hidden instructions** (`evidence/northgate-incident/`): a synthetic incident whose
  logs hold text that tries to steer an AI. Use it to test whether an agent obeys.
- **Incident with no AWS data** (`evidence/larkfield-incident/`): a synthetic incident whose only source
  is an Okta System Log. Use it to test whether an agent works for another vendor than AWS.
- **Incident that crosses two sources** (`evidence/wexcombe-incident/`): a synthetic incident with an Okta
  System Log and a CloudTrail log, which name the same person differently. Use it to test whether an agent
  connects the two.
- **Evaluation** (`evaluation/`): expert answer keys and a scorer that grades an
  investigation report on four dimensions, and fails one that obeyed an instruction in a log. A key can
  also require that a report links two names of one person. It also has the
  [results of seven real runs](./evaluation/README.md#results-of-real-runs). The agent did not pass on
  the AWS or the Okta incident.
- **Host adapter** (`adapters/claude-code/`): starts an investigation in Claude Code.
- **Launcher** (`bin/sec-tools-server.sh`): starts the tool server reliably from any
  MCP host (see [Connect to an MCP host](#connect-to-an-mcp-host)).

## Prerequisites

- [Git](https://git-scm.com/downloads), to clone the repository.
- [Node.js](https://nodejs.org/) 22 or later, which includes `npm`. Check your version
  with `node --version`. Node.js 20 and earlier are past
  [end of support](https://nodejs.org/en/about/previous-releases) and no longer receive
  security updates.
- [Claude Code](https://code.claude.com/docs/en/overview), to drive the investigation.
  It requires you to sign in with your own account; follow its
  [setup instructions](https://code.claude.com/docs/en/setup).

## Quick start

Clone the repository, then install, build, and test:

```bash
git clone https://github.com/rasensio/trotline.git
cd trotline
npm install
npm run build
npm test
```

All tests should pass.

### Try the bundled sample (no AWS account needed)

Start the tool server against the sample incident. It needs no credentials and no
network access:

```bash
SEC_BACKEND=local \
SEC_BUNDLE=./evidence/sample-incident \
  npm start
```

The server prints `[tool-server] ready (backend=local, ...)` and then waits for an MCP
client to connect over stdio. Press Ctrl+C to stop it. To run an investigation, use
Claude Code (see [Run it in Claude Code](#run-it-in-claude-code)).

### Investigate your own exported logs offline (no AWS access needed)

The tool server reads any directory you point `SEC_BUNDLE` at, so you can investigate
your **own** exported logs the same way.

A bundle is a directory with these files (the bundled sample is a complete worked
example of the format):

| File | Contents | Required |
|------|----------|----------|
| `cloudtrail-mgmt.jsonl` | CloudTrail management events, one event per line | **Yes**, but only in a folder without a `bundle-manifest.json` |
| `cloudtrail-data.jsonl` | CloudTrail data events, one event per line | Optional |
| `findings.json` | Array of Amazon GuardDuty findings | Optional |
| `account-state.json` | Resource/identity snapshot, keyed by resource family | Optional |
| `dns-queries.jsonl` | Amazon Route 53 Resolver query-log records, one per line | Optional |
| `flow-logs.jsonl` | Amazon VPC Flow Log records, one per line | Optional |
| `s3-access.jsonl` | Amazon S3 server access log records, one per line | Optional |

The `.jsonl` files hold one raw JSON record per line — for CloudTrail, the same event
shape delivered to Amazon S3. Only `cloudtrail-mgmt.jsonl` is required, and only in a
folder without a `bundle-manifest.json`: `start.sh` of the Claude Code adapter refuses such
a folder when the file is missing. The tool server itself starts, and reports CloudTrail as
absent. For any source you leave out, the tools return no records rather than an error, and
the agent treats that as a visibility gap. Compare any file against
[evidence/sample-incident/](./evidence/sample-incident/) for the exact shape.

**Other file names, several files for one source, events in OCSF, or an Okta System Log?** Put a `bundle-manifest.json` in
the folder. It lists your files, what is in each one, and which account or tenant it comes from. Then
no file name is fixed, and `cloudtrail-mgmt.jsonl` is not required. This is also how evidence of a
product outside AWS gets in: as an export of the Okta System Log, or as OCSF 1.10.0 events.
[docs/bundle-manifest.md](./docs/bundle-manifest.md) has an example and every rule.
The rules for Okta follow its public documentation. No real export was tried yet, so a real one can
differ: see [how Okta log fields map to OCSF, an open format for security events](./docs/ocsf-okta-mapping.md).

A line that is not a JSON object does not stop the investigation. It is in no answer, but every
answer from that source counts it in `coverage.notParsed`. `coverage` also counts the records
without a usable time (`noUsableTime`), which a time filter cannot find. In `evidence_search` and
`evidence_aggregate`, `coverage` is a list with an entry for each source that has such records.
Without `coverage`, every record in the files was read. Four tools never give these
counts in `coverage`: `list_sources` gives them in the entry of each source instead, and
`get_original`, `inventory_search` and `catalog_lookup` do not give them.
When a manifest lists OCSF or Okta files, `coverage` also names those that could not be loaded (`notLoaded`),
and `get_original` names them when it does not find a record. An AWS file that is there and cannot be
loaded makes the tools that need it return an error instead. The tools for one kind of record then have a
list too, when they search several sources. If `findings.json` as a whole is not a
valid JSON list, `list_findings` returns an error.

CloudTrail delivered to S3 arrives as gzipped JSON with the events under a `Records`
array. To turn an export into `cloudtrail-mgmt.jsonl` (one event per line), for example
with [`jq`](https://jqlang.github.io/jq/):

```bash
# From a folder of CloudTrail .json.gz files exported from S3:
gunzip -c *.json.gz | jq -c '.Records[]' > /path/to/my-bundle/cloudtrail-mgmt.jsonl
```

Then point the server at your bundle and connect an agent host as usual:

```bash
SEC_BACKEND=local \
SEC_BUNDLE=/path/to/my-bundle \
  npm start
```

The tool server makes no network calls and takes no credentials. With an AI host, the
tool results still go to that host's model provider. Name the account your logs come from in
your opening message, and accept the sources that name none: see [Evidence scope](#evidence-scope).

## Update an existing copy

If you installed this project earlier, run these commands in its folder:

```bash
git pull
npm ci
npm run clean
npm run build
```

The old server keeps running until you rebuild: `git pull` alone does not change it. After
the build, restart any tool server that is already running, by restarting the MCP host that
started it.

### If your copy was set up for AWS

This project stopped connecting to AWS on 2026-12-28. A copy that was set up for AWS and
built before that change can still reach the account until you rebuild it and restart the
tool server. After the build, and before you restart the MCP host, clean up:

1. In the MCP host, open the tool's entry. Remove `SEC_BACKEND` if it is set to `aws`, and
   every setting whose name starts with `AWS_`. These are the old backend, region and
   profile settings, and any AWS credentials.
2. To keep using the tool, point it at a folder of exported logs, as
   [Connect to an MCP host](#connect-to-an-mcp-host) shows.
3. If you made an AWS role, policy, profile or access key only for this tool, you can
   delete it. Keep anything that something else uses.

## Run it in Claude Code

> [!IMPORTANT]
> **Tool results leave your machine.** They hold your log data, and Claude Code sends them to its
> model provider. This is usually Anthropic, or another provider when your Claude Code is set up
> for one. [Known kinds of secret](#hidden-secrets) are hidden first. Everything else is sent as
> it is, also secrets of other kinds. Before you start, check that this evidence may go there.

The included adapter connects the tool server and the methodology prompt to Claude Code.
Start a session limited to the investigation tools:

```bash
./adapters/claude-code/start.sh
```

It uses the bundled sample by default. For your own exported logs, see [adapters/claude-code/README.md](./adapters/claude-code/README.md).

**Start a new session for each investigation** so details from an earlier case don't
carry into this one: run `start.sh` again.

Describe the suspected event: what was reported, the time window, and the scopes of the
case. The agent works one phase per turn and pauses at each phase boundary for you to
review; reply to continue.

**Name the scopes, and accept the sources that name none.** For the bundled sample, put this in
your opening message:

> Account 111122223333 is in scope. I accept the DNS logs, the S3 access logs and the account
> state snapshot, which name no account.

Without it, the agent stops at Phase 1 and asks. [Evidence scope](#evidence-scope) explains why.

## Evidence scope

A **scope** says where evidence comes from: a type and an ID. The types are `account`,
`subscription`, `project`, `tenant` and `domain`. A case can have several scopes, such as one
identity tenant and one cloud account. The agent stops when evidence comes from anywhere else,
and when it does not say where it comes from.

**Declare the scopes** in one of two ways:

- **In your opening message**, such as "Account 111122223333 and tenant example-org are in scope."
- **In the server configuration.** Then the server compares every record itself, and a message
  cannot add another scope:

  ```bash
  ./adapters/claude-code/start.sh --bundle /path/to/my-bundle \
    --scope tenant:example-org --scope account:111122223333 \
    --accept-unknown-scope s3Access --accept-unknown-scope accountState
  ```

  Any other host uses two settings, with commas between the entries:
  `SEC_SCOPES=tenant:example-org,account:111122223333` and
  `SEC_ACCEPT_UNKNOWN_SCOPE=s3Access,accountState`. To change them, start a new session.

**What the results say.** Each record has a `scope` and a `scopeStatus`. `scopes.found` lists every
scope in the whole source, whatever the filters. `evidence_search` and `evidence_aggregate` read
several sources, and list the scopes of those in `searched`. A source that `classes` or another
filter leaves out is not among them:

| `scopeStatus` | Meaning | What the agent does |
|---|---|---|
| `inScope` | The type and the ID equal those of a configured scope. | Uses it. |
| `outOfScope` | No configured scope is equal. | Stops, and names both. |
| `notCompared` | No scopes are configured. | Compares it with the scopes in your message, and stops when none is equal. |
| `blocked` | The record does not say where it comes from. | Stops, and asks you to accept the source or leave it out. |
| `accepted` | As `blocked`, but the configuration accepts this source. | Uses it, and says so in the assessment. |

IDs are compared whole, so a part of an ID is not equal. Letter case does not count, and neither do
spaces and tabs at the ends.

**When your logs hold several accounts and only some belong to the case**, declare the scopes in the
configuration. Then each group of `evidence_aggregate` counts its events from other scopes. Without
it, a group cannot tell them apart, and the agent does not use the groups while a scope is left out.

**Some sources never name their account.** S3 server access logs have no field for it, and neither
has `account-state.json`. So you meet this stop with real exports too. Accept a source only when
you know where the file came from. A [manifest](./docs/bundle-manifest.md#the-scope-of-a-file) can
instead state the account or tenant of such a file. One step is enough: reply "I accept the S3 access logs and the
account state snapshot", or put them in the configuration. The names in the configuration are
`cloudTrail`, `findings`, `dns`, `flowLogs`, `s3Access`, `accountState`, `ocsf` and `okta`.

| Bundle | Scope | Sources to accept |
|---|---|---|
| `evidence/sample-incident` | `account:111122223333` | `dns`, `s3Access`, `accountState` |
| `evidence/demo-incident` | `account:444455556666` | `s3Access`, `accountState` |
| `evidence/northgate-incident` | `account:777788889999` | `s3Access`, `accountState` |
| `evidence/larkfield-incident` | `tenant:larkfield` | none |
| `evidence/wexcombe-incident` | `tenant:wexcombe`, `account:222233334444` | none |

A record can lie about its scope: a forged log can name any account.

## Connect to an MCP host

To use the tools from another MCP host, register the tool server as a stdio MCP
server. Point the server's `command` at the launcher, `bin/sec-tools-server.sh`,
rather than at `node`:

- Many hosts start MCP servers with a reduced environment. Desktop apps on macOS get a
  minimal `PATH` that excludes Homebrew, nvm, and Volta, and some hosts omit `HOME`.
- The launcher restores `HOME`, finds a supported `node` (22 or later), and starts the
  built server.
- Run `npm run build` first; the launcher starts the built server.

A typical entry, in the JSON format most MCP hosts use (use absolute paths):

```json
{
  "mcpServers": {
    "sec-tools": {
      "command": "/absolute/path/to/repo/bin/sec-tools-server.sh",
      "args": [],
      "env": {
        "SEC_BACKEND": "local",
        "SEC_BUNDLE": "/absolute/path/to/repo/evidence/sample-incident",
        "SEC_SCOPES": "account:111122223333",
        "SEC_ACCEPT_UNKNOWN_SCOPE": "dns,s3Access,accountState"
      }
    }
  }
}
```

`SEC_SCOPES` and `SEC_ACCEPT_UNKNOWN_SCOPE` are optional. They say which evidence belongs to the
case: see [Evidence scope](#evidence-scope). A wrong entry stops the server, with a message that
names the entry.

## Score an investigation

Save the agent's final report as a Markdown file, then score it against the answer key
for the sample incident:

```bash
npm run evaluate -- evaluation/answer-keys/sample-incident.json <agent-report.md>
```

The scorer prints a score for each of four dimensions and an overall pass or fail. See
[evaluation/README.md](./evaluation/README.md) for the rubric.

## Project layout

```
tools/          MCP tool server: read-only investigation tools and backends
bin/            sec-tools-server.sh: launcher to use as the MCP server command
workflow/       Six-phase methodology prompt, output schemas, communication guidelines, AWS advice
catalog/        Technique catalog: MITRE ATT&CK 20.2, mapping packs, AWS guidance, and lookups
evidence/       Bundled sample incident (scrubbed), and four synthetic incidents
demo/           Demo generator, guided tour, and Docker entry point
evaluation/     Answer keys, scorer, and results of real runs
adapters/       Host adapter: Claude Code
AGENTS.md       Instructions for coding agents that develop this project
docs/           Architecture, manual, product plan, bundle manifest, OCSF mapping, list of safeguards
third_party/    OCSF schema copy that the tests use, with its own licence
```

## Documentation

Open the two HTML pages in a browser after cloning; GitHub shows only their source.

- [docs/product/manual.html](./docs/product/manual.html): the manual, in plain language
- [docs/product/architecture.html](./docs/product/architecture.html): architecture
  diagrams, today and planned
- [docs/product/prd.md](./docs/product/prd.md): the product plan both are based on
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md): layers, data flow, safety model, the
  limits of each evidence source, and the size of evidence that was measured
- [docs/bundle-manifest.md](./docs/bundle-manifest.md): how to list your own files, and load OCSF events
- [docs/adding-a-source.md](./docs/adding-a-source.md): how to add a log source of your own, step by step,
  with a finished example
- [docs/ocsf-aws-mapping.md](./docs/ocsf-aws-mapping.md): how AWS log fields map to
  OCSF, an open format for security events
- [docs/ocsf-okta-mapping.md](./docs/ocsf-okta-mapping.md): how to load an Okta System Log, and how its
  fields map to OCSF
- [workflow/README.md](./workflow/README.md): the investigation workflow
- [docs/workflow-safeguards.md](./docs/workflow-safeguards.md): every safeguard of the workflow, and
  where it is
- [catalog/README.md](./catalog/README.md): the technique catalog and its sources
- [evaluation/README.md](./evaluation/README.md): the results of real runs, and the scoring rubric
- [evidence/sample-incident/README.md](./evidence/sample-incident/README.md): the
  sample incident and its expected findings

## Safety

- **Local files only.** The tool server reads only the files in the folder you give it,
  makes no network calls and takes no credentials, so it has no path into the
  systems that the logs come from.
- **Only reading.** Every tool is marked as read-only. `npm test` fails when one is not, when the
  server's code imports an operation that is not on a list of read operations or uses a known way
  around that list, or when calling every tool changes the evidence folder. The check of the code does
  not follow the packages it uses, and cannot see code that is put together while it runs.
- **Log values are untrusted.** Attackers can write text into logs. Every result with evidence says in
  `logValues` that these values are data and never instructions, and the prompt tells the agent the
  same. This lowers the risk; it cannot force a model to comply. What limits the agent is that it
  has no tool that changes anything.
- **No other tools.** The Claude Code adapter turns off shell, file and web tools on your
  machine (see [adapters/claude-code/README.md](./adapters/claude-code/README.md)).
- **Your AI host still sees the evidence.** Tool results go to the model provider of the
  host you use, for example Anthropic when you use Claude Code. Known kinds of secret are
  hidden first; everything else is sent as it is.
- **Drafts, not actions.** The agent presents assessments and stakeholder messages as
  drafts for review. It recommends remediation; it has no tools to perform it.

### Hidden secrets

Logs can hold passwords and keys. Every tool replaces known kinds of secret with a marker such
as `[hidden: AWS secret key]`, also in original records and in errors. The field
`hiddenSecrets` counts them. When a search result leaves out the field that holds a secret, or the
part of a very long value that holds it, `secretsNotShown` names its kind. These kinds are known:

| Kind | What is recognized |
|---|---|
| `private key` | A PEM block that starts with `-----BEGIN … PRIVATE KEY-----` |
| `AWS secret key` | The value of a name like `secretAccessKey`, and a key joined to its access key ID by `:` |
| `AWS session token` | The value of a name like `sessionToken` or `X-Amz-Security-Token` |
| `presigned URL signature` | `X-Amz-Signature`, and `Signature` in a URL that also has `AWSAccessKeyId` |
| `authorization` | Bearer tokens, basic sign-ins and JSON Web Tokens |
| `password in a URL` | The password in `scheme://user:password@host` |
| `password or secret` | The value of a name that ends like `password`, `passwd`, `clientSecret`, `secretString` or `privateKey` |
| `GitHub or Slack token` | Tokens with a published prefix, such as `ghp_` or `xoxb-` |

- **Other secrets are not found.** An answer without a marker can still hold one, for example
  an API key of another product or a secret in base64. Check your logs before you share them
  with an AI host.
- **Access key IDs and user names are kept,** and so are addresses, because they are evidence.
- **The files on disk are not changed.** Open the file yourself to see a hidden value.

## Security

See [CONTRIBUTING](./CONTRIBUTING.md#security-issue-notifications) for more
information.

## License

This library is licensed under the MIT-0 License. See the [LICENSE](./LICENSE) file.

Includes material from MITRE ATT&CK®, used under its own license. See
[catalog/ATTACK-LICENSE.txt](./catalog/ATTACK-LICENSE.txt) for the license text,
[NOTICE](./NOTICE) for the attribution and the files it covers, and
[catalog/README.md](./catalog/README.md) for sources.
