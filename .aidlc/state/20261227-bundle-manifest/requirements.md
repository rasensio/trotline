# Requirements: describe bundles with a manifest and accept OCSF files

Source: `roadmap-item.md` (PRD requirements SRC-003 and SRC-004, `docs/product/prd.md:235-236`).

A bundle is the folder of exported log files that an investigation reads. This change does two things:

1. A bundle can have a **manifest**: a small JSON file that says which files belong to it, which source each one is from, and which scope (account, tenant and so on) it was collected from.
2. A file can hold events that are already in OCSF, the common event format that this project uses inside. The manifest names the source of such a file as `ocsf`.

A bundle without a manifest works as it does today.

## What happens today

Read in this branch at `a8c67e3`.

- **File names are fixed.** Seven names are built in: six for the logs and findings (`tools/src/backends/local-bundle.ts:112-118`) and `account-state.json`. A file with another name is ignored, and no answer says so.
- **Only AWS formats load.** Each of the fixed names belongs to one AWS normalizer. No source takes OCSF events.
- **The start script needs CloudTrail.** `adapters/claude-code/start.sh:57-60` refuses a bundle without `cloudtrail-mgmt.jsonl`. The tool server itself does not: it checks only that the folder exists (`tools/src/config.ts:50`).
- **Nothing but the record gives a scope.** The loader passes `unknown` to every normalizer (`tools/src/backends/aws-records.ts:152`), and the snapshot is always `unknown` (`local-bundle.ts:273`, `:444`). The normalizer interface already takes a scope from its caller, and uses it only when the record names none (`tools/src/normalizer.ts`, `SourceContext`).
- **There are three bundles under `evidence/`, not two** as the item says: `northgate-incident` was added later. None has a manifest.
- **A source that cannot be loaded is already reported.** `list_sources` gives it the state `failed` with a reason, and gives an absent one the state `absent` with the file names.

## User stories

- As an incident analyst, I want one case to hold logs from several products, so that I can follow a person from one to the other.
- As an incident analyst, I want a missing, refused or forgotten file to be reported, so that I do not take a gap for a quiet log.
- As an integrator whose tool already exports OCSF, I want its files to load as they are, so that I do not have to write a translator.
- As a user with an existing AWS bundle, I want it to work as before, so that I have nothing to change.

## Acceptance criteria

The **source names** are those the server already uses in its settings and answers: `cloudTrail`, `findings`, `dns`, `flowLogs`, `s3Access` and `accountState`. `ocsf` is new.

### The manifest

- AC-1: The manifest is the file `bundle-manifest.json` at the top of the bundle folder. It states the version of its own format and lists the files. Each entry has the path of the file in the bundle, its source name and its scope. The scope is a type and an ID, or the word `unknown`; it cannot be left out.
- AC-2: WHEN a bundle has a manifest, THE SYSTEM SHALL load exactly the files that it lists, whatever their names, including files in subfolders and several files of one source.
- AC-3: A test bundle under `tools/src/__tests__/fixtures/` has a manifest and mixes an AWS log with an OCSF file. In a test, one `evidence_search` returns events of both in time order, and `list_sources` has an entry for each.
- AC-4: IF the manifest cannot be read, is not valid JSON, has an unknown format version, an unknown source name, an unknown or missing field or a wrong scope, or lists one file twice, THEN THE SYSTEM SHALL stop at the start with a message that names the entry and the problem. It never falls back to the fixed file names.
- AC-5: IF a path in the manifest is absolute, contains `..`, or leads outside the bundle folder through a symbolic link, THEN THE SYSTEM SHALL stop at the start with a message that names the entry, and read nothing from that path.
- AC-6: IF a listed file is not there, THEN THE SYSTEM SHALL still start, load the other files, and name the missing file in `absentFiles` of its source in `list_sources`.
- AC-7: IF the bundle has a manifest and also a file with one of today's fixed names that the manifest does not list, THEN THE SYSTEM SHALL not load that file, and `list_sources` SHALL name it as present and not listed.

### Scope

- AC-8: WHEN a record names no scope of its own, THE SYSTEM SHALL give it the scope that the manifest states for its file. This includes the resource snapshot and S3 access logs, which never name one.
- AC-9: WHEN a record names its own scope, THE SYSTEM SHALL keep it, also when the manifest states another one.
- AC-10: `list_sources` says for which files the manifest states the scope, so that a scope from the manifest is not mistaken for one from a record.
- AC-11: A scope in the manifest does not declare that the evidence belongs to the case. It is compared with `SEC_SCOPES` like any other, and without a declared scope it is reported as not compared.

### OCSF files

- AC-12: WHEN a file with the source name `ocsf` holds one OCSF 1.10.0 event per line, THE SYSTEM SHALL load it without a normalizer for the product that wrote it. This covers the eight classes that the code defines (6003, 3002, 3007, 3008, 2004, 4003, 4001 and 6005).
- AC-13: Each OCSF event is found by every tool that covers its class: `evidence_search` and `evidence_aggregate` for all but findings, `list_findings` for class 2004, `dns_search` for 4003, `network_search` for 4001 and `data_access_search` for 6005. Their filters work on it.
- AC-14: IF an event in the file states another OCSF version than 1.10.0, older or newer, THEN THE SYSTEM SHALL refuse the whole file with a message that names the file, the version found and version 1.10.0. `list_sources` shows the source as `failed` with this message, and still describes the other sources.
- AC-15: The version found is shown only when it has the form of a version number of normal length. Otherwise the message says that the version cannot be read, and quotes nothing from the file.
- AC-16: A line that is not a JSON object, or states no version, is counted as `notParsed`. An event of a class outside the eight is counted as `unknownKind`. One without a usable time is counted as `noUsableTime` and is still returned when no time filter is set. None of these stops the file from loading.
- AC-17: IF a field of an OCSF event is absent or has the wrong type, THEN THE SYSTEM SHALL show it as not provided or not readable, as for other sources, and not fail.
- AC-18: Everything that protects evidence today also holds for OCSF events: known secrets are hidden, the untrusted mark is there, `get_original` returns the exact line, and IDs stay the same when the bundle is loaded again and differ between files.
- AC-19: `SEC_ACCEPT_UNKNOWN_SCOPE` accepts `ocsf`.

### Start script and documents

- AC-20: WHEN `adapters/claude-code/start.sh` gets a bundle that has a manifest and no CloudTrail file, THE SYSTEM SHALL start the session.
- AC-21: IF the bundle has neither a manifest nor `cloudtrail-mgmt.jsonl`, THEN the script SHALL refuse it with a message that names both. IF the manifest is wrong, THEN the script SHALL show the message of AC-4 or AC-5 and not start Claude Code.
- AC-22: A document describes the manifest: each field, the source names, a complete example, what is refused and what is reported as a gap. It says that an OCSF file has one event per line, that only 1.10.0 is accepted, and that the server does not check events against the full schema. The README links to it. A test loads the example from the document.

### Unchanged behaviour

- AC-23: The three bundles under `evidence/` have no manifest, are not changed, and give the same answers as before from every tool, except for what `list_sources` says about the new source.
- AC-24: The server offers the same ten tools with the same arguments, all read-only, and makes no network call.
- AC-25: The running server still loads neither the schema copy nor the schema validator.
- AC-26: `npm run build` and `npm test` pass without a network connection.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-4, AC-8 to AC-11, AC-22 |
| AC-2 | AC-23 |
| AC-3 | AC-12 to AC-19 |
| AC-4 | AC-5, AC-6, AC-7 |
| AC-5 | AC-20, AC-21 |

AC-24 to AC-26 protect what works today.

## Decisions

- **Older OCSF versions are refused, not converted.** Decided in `roadmap-item.md`, `## Decisions`.

The others are explained in `unattended-stops.md`, with how to switch.

- **All three bundles under `evidence/` are covered.** Entry 2.
- **The manifest states a scope for the records that name none.** Entry 3.
- **A wrong manifest stops the start; a missing file does not.** Entry 4.
- **A file with a fixed name that the manifest leaves out is reported.** Entry 5.
- **One event of another version refuses the whole file, also when it is newer.** Entry 6.
- **The manifest is JSON and named `bundle-manifest.json`, and an OCSF file has one event per line.** Entry 7.

## Non-functional requirements

- **Security:** the manifest is input from outside. It is checked against fixed lists of fields, source names and scope types, and its size is limited. Paths are resolved before they are compared with the bundle folder. Messages never quote a log record or show the full path of a file. The review phase looks at path handling and at the scope rule.
- **Performance:** the limits for 500,000 events (load under 60 seconds, search under 2 seconds) still hold for a bundle without a manifest. An OCSF file is read in parts like other logs, so that its size is not limited by the longest text that Node.js allows.
- **Extension:** the next item adds Okta with only its own files and one registration (SRC-002). So the source names of the manifest come from one list that a new source joins, and nothing here is written for one vendor.
- **Dependencies:** no new package.

## Out of scope

- Reading compressed archives, and converting older OCSF versions.
- Okta or any other new product, which is `20261227-okta-source`.
- Finding out the format of a file from its content. The manifest states it.
- Checking OCSF events against the full schema while the server runs.
- OCSF files in other forms, such as Parquet or one JSON list.
- A tool that writes a manifest, and manifests for the bundles under `evidence/`.

## Risks

- **A bundle without a manifest could break.** AC-23 compares the answers of all three bundles with those from before.
- **A wrong scope in the manifest could make evidence of another customer look like part of the case.** The scope of a record wins (AC-9), the manifest cannot declare the case (AC-11), and `list_sources` shows where the scope came from (AC-10).
- **The tools and types were built around five AWS sources.** `EvidenceSource` is a fixed list, and the values that filters read are named after AWS logs. The design must open this without changing the arguments of the tools (AC-24).
- **An OCSF file that claims 1.10.0 can still be wrong.** The server does not check it against the schema. AC-16 and AC-17 make sure that a bad event is counted or shown as a gap.

## Open decisions

Nothing open

## Spec delta

### ADDED evidence-access: Describe a bundle with a manifest

A bundle can have a `bundle-manifest.json` that lists its files, each with its source and its scope. The server then loads exactly these files, whatever their names. A manifest that is not valid, or that names a file outside the bundle folder, stops the start with a message. A listed file that is not there is reported as a gap. Without a manifest, the server looks for the fixed names of the AWS files. The Claude Code start script accepts a bundle with a manifest or with `cloudtrail-mgmt.jsonl`.

### ADDED evidence-access: Load files of OCSF events

A file that the manifest gives the source `ocsf` holds one OCSF 1.10.0 event per line, and loads without a normalizer for its product. Every tool that covers the class of an event finds it. Such an event counts as failed when its `status_id` is Failure (2), or when it has no status and its HTTP response code is 400 or more. A file with an event of another OCSF version is refused as a whole, with a message that names both versions, and the other sources still load. Events of a class that the code does not define are counted as of an unknown kind. The server does not check events against the full schema.

### MODIFIED evidence-access: Report the scope of every piece of evidence

Base: 5bd6d658

Every event, finding, original record and state record that a tool returns has a scope: a type (account, subscription, project, tenant or domain) and an ID, or unknown. Each evidence result also counts the records of every scope in each source that it searched, whatever the filters. `evidence_search` and `evidence_aggregate` search several sources, and a filter can leave a source out; its scopes are then not counted, and the answer says so. A record that does not name its own scope has the scope that the manifest of the bundle states for its file, and is unknown when there is no manifest or it states none. The scope that a record names is always kept, and a record that names one which cannot be read is unknown. The scope is never taken from the caller, another record or another source.

### MODIFIED evidence-access: List the sources and their gaps

Base: 22c6c13e

The read-only tool `list_sources` takes no argument and returns an entry for each source: the logs, the OCSF files, the findings and the resource snapshot. An entry says whether the source is available, empty, absent or failed. For an available source it gives the scopes with their status, the earliest and latest time, the number of events, the counts of records that could not be parsed, are of an unknown kind or have no usable time, and each field that events lack, with their number. For the snapshot it names the resource types that are not in it, and gives no time range. An absent or failed source has no number of events, a failed one has a reason, and neither hides the others. An absent file of a source that has other files is named. For a bundle with a manifest, the answer also names the files whose scope the manifest states, and each file with a fixed AWS name that is there and not listed. A value that a source does not know is reported as not known, never as zero. The tool does not judge whether the evidence is enough.

### MODIFIED evidence-access: Count records that could not be read

Base: 8acf03ee

When a source has records that could not be parsed, are of an unknown kind or have no usable time, every answer from that source includes `coverage` with the three counts, except in four tools that never give these counts in `coverage`. `list_sources` gives the counts that apply in the entry of each source that it could read instead, also when they are zero. `get_original`, `inventory_search` and `catalog_lookup` do not give them. In `evidence_search` and `evidence_aggregate`, and in the tools for one kind of record when they search several sources, `coverage` is a list with an entry for each such source that was searched. The counts are for the whole source and quote no record. When OCSF files that a manifest lists could not be loaded, `coverage` also has `notLoaded` with the reasons. When there is neither, `coverage` is left out.

### MODIFIED evidence-access: Look up the original of any event

Base: a0bf0992

Every event that a tool returns has an ID, which stays the same when the same evidence is loaded again. The read-only tool `get_original` returns the source record for an ID: the exact text of a log line or of a line of an OCSF file, or the item of the list of findings. Only known secrets in it are replaced by a marker. For an unknown ID it says that no record was found, and `coverage` names the OCSF files that could not be loaded, if there are any.

### MODIFIED agent-instructions: How to tell whether a call failed

Base: 119e0469

The agent's instructions say that a call failed when it has an `errorCode`, or when it is a sign-in event that the tools mark as failed. A missing `errorCode` alone does not prove that a sign-in succeeded. An `errorCode` that is listed as not provided or not readable is no error code: the record does not say whether the call failed, or gives no code for the failure. In the timeline, Result is `denied` for a failed call, `unknown` for a sign-in that shows no clear result and for a call whose `errorCode` is such a gap, unless the original record shows the result, and `success` for every other call. `npm test` fails when the system prompt or the timeline format names `errorCode` as the only sign of a failed call.

### MODIFIED evidence-access: Say which values the source did not supply

Base: 7749524a

A returned value that the source did not supply is shown as `not provided by source`, and its field is named in a list next to the event. A value that is present but cannot be read is shown as not readable. `evidence_aggregate` counts events without the grouped value in a group of their own, and the filters for name, service, region, caller and address find such events by those words. Fields where an empty value is an answer, such as the error code of an AWS event, are not reported. The error code of an event from an OCSF file is reported when the event failed and gives no code, or does not say whether it failed.
