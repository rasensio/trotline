# Trotline demo

A fictional company, Riverbend Supply, gets an alert: a server it does not recognize is
contacting a cryptocurrency site. The evidence is two days of synthetic logs with the
incident hidden in normal activity. Every name, account, key, and address is made up.

## 1. Guided tour (no AI)

You need only [Docker](https://docs.docker.com/get-started/get-docker/). From the
repository root:

```bash
docker compose run --rm --build tour
```

Press Enter to move through the six phases. It takes no key and has no network access.
The questions and explanations are scripted; the data comes live from the real tool
server. It shows the tools and the method, **not** the AI's own reasoning.

Without Docker (Node.js 22 or later): `npm install && npm run build && node demo/tour.mjs`

## 2. AI investigation

This runs the real agent on the same evidence. You need a Claude account or an
Anthropic API key, and it uses your plan or API credit.

```bash
docker compose run --rm --build investigate
```

Claude Code asks you to sign in the first time. To use a key instead, set
`ANTHROPIC_API_KEY` in your shell first; Compose passes it through. Never put a key in a
file in this repository.

The investigation starts on its own. Its opening message puts account `444455556666` in scope, and
accepts the S3 access logs (`s3Access`) and the account state snapshot (`accountState`), which name
no account. It stops after each phase. Reply `continue` to go
on. The tool results are sent to Anthropic, which is fine for this synthetic data; think
about it before you use real logs.

Your sign-in and transcripts stay in a Docker volume. To delete them:

```bash
docker compose --profile ai down --volumes
```

## 3. Your own logs

Mount a folder in the [bundle format](../README.md#investigate-your-own-exported-logs-offline-no-aws-access-needed),
then describe your case. Name its account, and accept the sources that name none:

```bash
docker compose run --rm --build -v /path/to/bundle:/data:ro -e SEC_BUNDLE=/data investigate
```

Or let the server check the account. Add these before `investigate`, with your own values:
`-e SEC_SCOPES=account:111122223333 -e SEC_ACCEPT_UNKNOWN_SCOPE=s3Access,accountState`. See
[Evidence scope](../README.md#evidence-scope).

## 4. Tool server for another MCP host

After building with step 1, use this as the host's server command:

```bash
docker run --rm -i --network none trotline-demo server
```

## Check the answer

**Spoilers:** the expected result is in
[demo-incident.json](../evaluation/answer-keys/demo-incident.json). Save the agent's
final report as a file and score it:

```bash
npm run evaluate -- evaluation/answer-keys/demo-incident.json report.md
```

## Change the data

`node demo/generate.mjs` rebuilds `evidence/demo-incident/`. The same seed always gives
the same files, and a test fails if the committed files differ from the generator.
