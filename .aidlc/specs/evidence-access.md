# evidence-access

What the system does today for `evidence-access`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Read exported files only
The tool server reads evidence only from a folder of exported files, selected with `SEC_BUNDLE` and optionally `SEC_BACKEND=local`. It has no live backend, makes no network calls and uses no credentials. `npm test` fails when a run of the server that calls every tool tries to open a network connection, and, naming the file, when a source file imports an `@aws-sdk` package.

_Last changed by 20261227-offline-safety-and-scale, 2026-12-28._

### Requirement: Refuse live AWS with an explanation
With `SEC_BACKEND=aws`, the server exits with an error before accepting a connection, even when a bundle is also set. The message says that live AWS access was removed and that exported files still work. The Claude Code start script rejects `--aws`, `--region` and `--profile`.

_Last changed by 20261227-remove-live-aws, 2026-12-28._

### Requirement: Start from a reduced host environment
`bin/sec-tools-server.sh` finds a supported Node.js and starts the server when the host gives it a minimal `PATH` and no `HOME`. When `HOME` is missing or is not a folder, it looks up the home folder of the account named in `USER`. It treats `USER` only as a name and never executes its content. When no home folder is found, it prints a warning and still starts the server. It reads no AWS configuration and does not look for the `aws` command.

_Last changed by 20261228-launcher-eval, 2026-12-28._

### Requirement: Answer from OCSF events in the AWS shape
The tools filter, group and order AWS evidence by its OCSF events, and return it with the AWS field names. Values are the same as before the conversion, except that gaps are named. A record whose time cannot be read is still returned when no time filter is set. A line that is not a JSON object is not returned, but is counted. Every answer that differs from before the conversion is listed in `docs/ocsf-aws-mapping.md`.

_Last changed by 20261227-evidence-honesty, 2026-12-28._

### Requirement: Find every failed CloudTrail event
With `errorsOnly: true`, `evidence_search` and `evidence_aggregate` keep the events whose OCSF `status_id` is Failure (2): every event with an error code, and every event from `signin.amazonaws.com` whose response says `Failure`, even without an error code. Successful sign-ins, and sign-in events that show no result, are left out unless they have an error code. A failed sign-in without an error code is returned with `errorCode: null`.

_Last changed by 20261228-failed-sign-ins-in-errors-only, 2026-12-28._

### Requirement: Look up the original of any event
Every event that a tool returns has an ID, which stays the same when the same evidence is loaded again. The read-only tool `get_original` returns the source record for an ID: the exact text of a log line, or the item of `findings.json`. Only known secrets in it are replaced by a marker. For an unknown ID it says that no record was found.

_Last changed by 20261227-offline-safety-and-scale, 2026-12-28._

### Requirement: Say which values the source did not supply
A returned value that the source did not supply is shown as `not provided by source`, and its field is named in a list next to the event. A value that is present but cannot be read is shown as not readable. `evidence_aggregate` counts events without the grouped value in a group of their own, and the filters for name, service, region, caller and address find such events by those words. Fields where an empty value is an answer, such as an error code, are not reported.

_Last changed by 20261227-evidence-honesty, 2026-12-28._

### Requirement: Count records that could not be read
When a source has records that could not be parsed, are of an unknown kind or have no usable time, every answer from that source includes `coverage` with the three counts. The counts are for the whole source and quote no record. When there are none, `coverage` is left out.

_Last changed by 20261227-evidence-honesty, 2026-12-28._

### Requirement: Hide known secrets in every tool result
Every tool result, including original records and errors, has known kinds of secret replaced by a marker that names the kind: AWS secret keys and session tokens, signatures of presigned URLs, private keys, bearer tokens and basic sign-ins, passwords in URLs, named passwords and secrets, and GitHub and Slack tokens. A separate field counts what was hidden, and is left out when nothing was. Access key IDs, user names and addresses are kept, because they are evidence. Secrets of other formats are not found. The evidence files are not changed, and filters read the original values.

_Last changed by 20261227-offline-safety-and-scale, 2026-12-28._

### Requirement: Answer from large bundles
A bundle of 500,000 events, most of them in one CloudTrail file, loads in under 60 seconds and answers each search in under 2 seconds on the machine named in `docs/ARCHITECTURE.md`. A script under `evaluation/` generates the bundle and repeats the measurement. It is not part of `npm test`.

_Last changed by 20261227-offline-safety-and-scale, 2026-12-28._

### Requirement: Report the scope of every piece of evidence
Every event, finding, original record and state record that a tool returns has a scope: a type (account, subscription, project, tenant or domain) and an ID, or unknown. Each evidence result also counts the records of every scope in the whole source, whatever the filters. A record that does not name its own scope is unknown: the scope is never taken from the caller, another record or another source.

_Last changed by 20261227-typed-scopes, 2026-12-29._

### Requirement: Compare evidence with the declared scopes
The server configuration can declare several scopes of different types. Each scope in a result is then in scope or out of scope. Evidence of unknown scope is blocked, or accepted when the configuration accepts its source, and is never in scope. Without declared scopes, the result says that nothing was compared. Out-of-scope and blocked evidence is flagged and still returned, and `evidence_aggregate` counts it separately in each group. No tool parameter can declare a scope or accept evidence. The server does not start when a declared scope or an accepted source is not valid.

_Last changed by 20261227-typed-scopes, 2026-12-29._
