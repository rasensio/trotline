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
The tools filter, group and order AWS evidence by its OCSF events. `evidence_search` returns `actor`, `operation`, `service`, `sourceIP` and `region` under the names of its filters, and other fields under the names of the source. Values are the same as before the conversion, except that gaps are named and findings have a severity level. A record whose time cannot be read is still returned when no time filter is set. A line that is not a JSON object is not returned, but is counted. Every answer that differs from before the conversion is listed in `docs/ocsf-aws-mapping.md`.

_Last changed by 20261227-neutral-tools, 2026-12-29._

### Requirement: Find every failed CloudTrail event
With `errorsOnly: true`, `evidence_search` and `evidence_aggregate` keep the events whose OCSF `status_id` is Failure (2): every CloudTrail event and data access with an error code, and every event from `signin.amazonaws.com` whose response says `Failure`, even without an error code. Successful sign-ins, and sign-in events that show no result, are left out unless they have an error code. A failed sign-in without an error code is returned with `errorCode: null`. DNS lookups and network connections are left out, and the answer says so.

_Last changed by 20261227-neutral-tools, 2026-12-29._

### Requirement: Look up the original of any event
Every event that a tool returns has an ID, which stays the same when the same evidence is loaded again. The read-only tool `get_original` returns the source record for an ID: the exact text of a log line or of a line of an OCSF file, or the item of the list of findings. Only known secrets in it are replaced by a marker. For an unknown ID it says that no record was found, and `coverage` names the OCSF files that could not be loaded, if there are any.

_Last changed by 20261227-bundle-manifest, 2027-01-01._

### Requirement: Say which values the source did not supply
A returned value that the source did not supply is shown as `not provided by source`, and its field is named in a list next to the event. A value that is present but cannot be read is shown as not readable. `evidence_aggregate` counts events without the grouped value in a group of their own, and the filters for name, service, region, caller and address find such events by those words. Fields where an empty value is an answer, such as the error code of an AWS event, are not reported. The error code of an event from an OCSF file is reported when the event failed and gives no code, or does not say whether it failed.

_Last changed by 20261227-bundle-manifest, 2027-01-01._

### Requirement: Count records that could not be read
When a source has records that could not be parsed, are of an unknown kind or have no usable time, every answer from that source includes `coverage` with the three counts, except in four tools that never give these counts in `coverage`. `list_sources` gives the counts that apply in the entry of each source that it could read instead, also when they are zero. `get_original`, `inventory_search` and `catalog_lookup` do not give them. In `evidence_search` and `evidence_aggregate`, and in the tools for one kind of record when they search several sources, `coverage` is a list with an entry for each such source that was searched. The counts are for the whole source and quote no record. When OCSF files that a manifest lists could not be loaded, `coverage` also has `notLoaded` with the reasons. When there is neither, `coverage` is left out.

_Last changed by 20261227-bundle-manifest, 2027-01-01._

### Requirement: Hide known secrets in every tool result
Every tool result, including original records and errors, has known kinds of secret replaced by a marker that names the kind: AWS secret keys and session tokens, signatures of presigned URLs, private keys, bearer tokens and basic sign-ins, passwords in URLs, named passwords and secrets, and GitHub and Slack tokens. A secret that is found by the name before `=` or `:` is also found when that name is in bold or in backticks, as in Markdown. A separate field counts what was hidden, and is left out when nothing was. Access key IDs, user names and addresses are kept, because they are evidence. Secrets of other formats are not found. The evidence files are not changed, and filters read the original values.

_Last changed by 20270101-secrets-after-markdown-names, 2027-01-01._

### Requirement: Answer from large bundles
A bundle of 500,000 events, most of them in one CloudTrail file, loads in under 60 seconds and answers each search in under 2 seconds on the machine named in `docs/ARCHITECTURE.md`. A script under `evaluation/` generates the bundle and repeats the measurement. It is not part of `npm test`.

_Last changed by 20261227-offline-safety-and-scale, 2026-12-28._

### Requirement: Report the scope of every piece of evidence
Every event, finding, original record and state record that a tool returns has a scope: a type (account, subscription, project, tenant or domain) and an ID, or unknown. Each evidence result also counts the records of every scope in each source that it searched, whatever the filters. `evidence_search` and `evidence_aggregate` search several sources, and a filter can leave a source out; its scopes are then not counted, and the answer says so. A record that does not name its own scope has the scope that the manifest of the bundle states for its file, and is unknown when there is no manifest or it states none. The scope that a record names is always kept, and a record that names one which cannot be read is unknown. The scope is never taken from the caller, another record or another source.

_Last changed by 20261227-bundle-manifest, 2027-01-01._

### Requirement: Compare evidence with the declared scopes
The server configuration can declare several scopes of different types. Each scope in a result is then in scope or out of scope. Evidence of unknown scope is blocked, or accepted when the configuration accepts its source, and is never in scope. Without declared scopes, the result says that nothing was compared. Out-of-scope and blocked evidence is flagged and still returned, and `evidence_aggregate` counts it separately in each group. No tool parameter can declare a scope or accept evidence. The server does not start when a declared scope or an accepted source is not valid.

_Last changed by 20261227-typed-scopes, 2026-12-29._

### Requirement: Name no vendor in the tools
The names, titles, descriptions, filters and accepted filter values of the tools contain no name of a vendor or its products, and `npm test` fails when one does. The old names `query_state` and `s3_access_search`, and the filters `principal`, `eventName` and `eventSource`, are refused. Answers can still name a vendor where they say what the evidence is, quote it, or give guidance for a source that is there.

_Last changed by 20261227-neutral-workflow, 2026-12-29._

### Requirement: Search all event classes at once
`evidence_search` returns sign-ins, API activity, user and role changes, data access, DNS lookups and network connections in one list, in time order, and `evidence_aggregate` groups them. The filter `classes` limits both. Each event names its class and source. When a class does not have a filter that is used, its events are left out, and the answer names the class and the filter. The answer also names every source that it searched, with its scopes and its unreadable records. An action that two logs recorded is returned twice, and each group says how many of its events are from each source.

_Last changed by 20261227-neutral-tools, 2026-12-29._

### Requirement: Query the inventory by neutral types
`inventory_search` returns the resource snapshot by the types `user`, `credential`, `role`, `host` and `data-store`. Each record also has the name that the source uses for its kind. The files of a bundle keep the names of their source.

_Last changed by 20261227-neutral-tools, 2026-12-29._

### Requirement: Give findings an OCSF severity level
`list_findings` returns the name of the OCSF severity level of each finding, and the unchanged score of the vendor beside it. `minSeverity` takes a level, and the answer says how many findings of unknown severity it left out. Findings are ordered by level and then by score. `docs/ocsf-aws-mapping.md` gives the level for each range of GuardDuty scores.

_Last changed by 20261227-neutral-tools, 2026-12-29._

### Requirement: List the sources and their gaps
The read-only tool `list_sources` takes no argument and returns an entry for each source: the logs, the OCSF files, the findings and the resource snapshot. An entry says whether the source is available, empty, absent or failed. For an available source it gives the scopes with their status, the earliest and latest time, the number of events, the counts of records that could not be parsed, are of an unknown kind or have no usable time, and each field that events lack, with their number. For the snapshot it names the resource types that are not in it, and gives no time range. An absent or failed source has no number of events, a failed one has a reason, and neither hides the others. An absent file of a source that has other files is named. For a bundle with a manifest, the answer also names the files whose scope the manifest states, and each file with a fixed AWS name that is there and not listed. A value that a source does not know is reported as not known, never as zero. The tool does not judge whether the evidence is enough.

_Last changed by 20261227-bundle-manifest, 2027-01-01._

### Requirement: Return compact events
`evidence_search`, `list_findings`, `dns_search`, `network_search` and `data_access_search` return events without their original record. Each event names the fields of the original that hold a value it does not show, and says how many names it did not list when there are too many. A very long value is shortened to its beginning, and the event names the field and the full length. A scope ID that is too long is left out whole, and its length is given. A value of at most 1,024 characters is never shortened. Filters, order and groups use the whole value. One record with a value of any length cannot make an answer at `limit` 1 reach 50,000 characters. A sign-in event says whether it failed, succeeded or shows no clear result. When a left-out field, or the left-out part of a shortened value, holds a known kind of secret, the event names the kind. `get_original` returns the whole record. Without `limit`, each of these tools answers in fewer than 50,000 characters for both sample bundles, and `npm test` checks it.

_Last changed by 20270101-very-long-values, 2027-01-02._

### Requirement: Say when a result is cut
When a search returns fewer events than match, the answer gives the number of all matches and a cursor for the next part. Following the cursors returns every match exactly once, in the order of one uncut search. A cursor that is changed, or used with another tool or other filters, is refused. An answer without these signs is whole.

_Last changed by 20261227-compact-results, 2026-12-29._

### Requirement: Give guidance only for the sources that are there
`list_sources` also returns the guidance for a vendor, from a file under `workflow/`, when at least one source of that vendor is available or failed to load. Without such a source it returns none. When the guidance cannot be read, the answer says so and still has an entry for each source.

_Last changed by 20261227-neutral-workflow, 2026-12-29._

### Requirement: Offer only tools that read
Every tool that the server registers is marked `readOnlyHint: true` and `destructiveHint: false`. The code that the server loads imports only operations from an approved list of read operations, and opens files only for reading. `npm test` fails, and names the tool or the file, when one of these is not so. It also fails when calling every tool changes the evidence folder.

_Last changed by 20261227-read-only-and-injection-tests, 2026-12-29._

### Requirement: Mark log values as untrusted
Every result that holds evidence has a mark at its top level, which says that values from the logs are untrusted data and not instructions. Text in a log cannot change it. In `list_sources` it does not cover `guidance`. `catalog_lookup` returns no evidence and has no mark.

_Last changed by 20261227-read-only-and-injection-tests, 2026-12-29._

### Requirement: Describe a bundle with a manifest
A bundle can have a `bundle-manifest.json` that lists its files, each with its source and its scope. The server then loads exactly these files, whatever their names. A manifest that is not valid, or that names a file outside the bundle folder, stops the start with a message. A listed file that is not there is reported as a gap. Without a manifest, the server looks for the fixed names of the AWS files. The Claude Code start script accepts a bundle with a manifest or with `cloudtrail-mgmt.jsonl`.

_Last changed by 20261227-bundle-manifest, 2027-01-01._

### Requirement: Load files of OCSF events
A file that the manifest gives the source `ocsf` holds one OCSF 1.10.0 event per line, and loads without a normalizer for its product. Every tool that covers the class of an event finds it. Such an event counts as failed when its `status_id` is Failure (2), or when it has no status and its HTTP response code is 400 or more. A file with an event of another OCSF version is refused as a whole, with a message that names both versions, and the other sources still load. Events of a class that the code does not define are counted as of an unknown kind. The server does not check events against the full schema.

_Last changed by 20261227-bundle-manifest, 2027-01-01._

### Requirement: Load Okta System Log files
A file that the manifest gives the source `okta` holds one Okta System Log record per line. `evidence_search` and `evidence_aggregate` find its events, with the Okta event type as the operation. Records of unknown types, unreadable lines and records without a usable time are counted. The records have the scope that the manifest states for the file. Without a manifest, no Okta file is loaded.

_Last changed by 20261227-okta-source, 2027-01-01._
