# Spec fold — 20261227-offline-safety-and-scale

Folded on 2026-12-28 from `.aidlc/state/20261227-offline-safety-and-scale/requirements.md`.

## Operations

- MODIFIED evidence-access: Read exported files only — 000990f1 → d3f24a03
- MODIFIED evidence-access: Look up the original of any event — c8ddbd47 → a0bf0992
- ADDED evidence-access: Hide known secrets in every tool result — none → 4884f3af
- ADDED evidence-access: Answer from large bundles — none → 20f253af

## Delta as written

## Spec delta

### MODIFIED evidence-access: Read exported files only
Base: 000990f1

The tool server reads evidence only from a folder of exported files, selected with `SEC_BUNDLE` and optionally `SEC_BACKEND=local`. It has no live backend, makes no network calls and uses no credentials. `npm test` fails when a run of the server that calls every tool tries to open a network connection, and, naming the file, when a source file imports an `@aws-sdk` package.

### MODIFIED evidence-access: Look up the original of any event
Base: c8ddbd47

Every event that a tool returns has an ID, which stays the same when the same evidence is loaded again. The read-only tool `get_original` returns the source record for an ID: the exact text of a log line, or the item of `findings.json`. Only known secrets in it are replaced by a marker. For an unknown ID it says that no record was found.

### ADDED evidence-access: Hide known secrets in every tool result

Every tool result, including original records and errors, has known kinds of secret replaced by a marker that names the kind: AWS secret keys and session tokens, signatures of presigned URLs, private keys, bearer tokens and basic sign-ins, passwords in URLs, named passwords and secrets, and GitHub and Slack tokens. A separate field counts what was hidden, and is left out when nothing was. Access key IDs, user names and addresses are kept, because they are evidence. Secrets of other formats are not found. The evidence files are not changed, and filters read the original values.

### ADDED evidence-access: Answer from large bundles

A bundle of 500,000 events, most of them in one CloudTrail file, loads in under 60 seconds and answers each search in under 2 seconds on the machine named in `docs/ARCHITECTURE.md`. A script under `evaluation/` generates the bundle and repeats the measurement. It is not part of `npm test`.
