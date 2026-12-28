# evidence-access

What the system does today for `evidence-access`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Read exported files only
The tool server reads evidence only from a folder of exported files, selected with `SEC_BUNDLE` and optionally `SEC_BACKEND=local`. It has no live backend, makes no network calls and uses no credentials. `npm test` fails, naming the file, when a source file imports an `@aws-sdk` package.

_Last changed by 20261227-remove-live-aws, 2026-12-28._

### Requirement: Refuse live AWS with an explanation
With `SEC_BACKEND=aws`, the server exits with an error before accepting a connection, even when a bundle is also set. The message says that live AWS access was removed and that exported files still work. The Claude Code start script rejects `--aws`, `--region` and `--profile`.

_Last changed by 20261227-remove-live-aws, 2026-12-28._

### Requirement: Start from a reduced host environment
`bin/sec-tools-server.sh` finds a supported Node.js and starts the server when the host gives it a minimal `PATH` and no `HOME`. When `HOME` is missing or is not a folder, it looks up the home folder of the account named in `USER`. It treats `USER` only as a name and never executes its content. When no home folder is found, it prints a warning and still starts the server. It reads no AWS configuration and does not look for the `aws` command.

_Last changed by 20261228-launcher-eval, 2026-12-28._

### Requirement: Answer from OCSF events in the AWS shape
The tools filter, group and order AWS evidence by its OCSF events, and return it with the same field names and values as before the conversion. A record whose time cannot be read is still returned when no time filter is set. A line that is not a JSON object is skipped. Every answer that differs from before the conversion is listed in `docs/ocsf-aws-mapping.md`.

_Last changed by 20261227-aws-normalizers, 2026-12-28._

### Requirement: Find every failed CloudTrail event
With `errorsOnly: true`, `evidence_search` and `evidence_aggregate` keep the events whose OCSF `status_id` is Failure (2): every event with an error code, and every event from `signin.amazonaws.com` whose response says `Failure`, even without an error code. Successful sign-ins, and sign-in events that show no result, are left out unless they have an error code. A failed sign-in without an error code is returned with `errorCode: null`.

_Last changed by 20261228-failed-sign-ins-in-errors-only, 2026-12-28._
