# Requirements: AWS evidence on OCSF, with matching results

Source: `roadmap-item.md` (PRD requirements NOR-002, NOR-005, NOR-009 and NOR-010, `docs/product/prd.md`, section 7, Stage 1).

This change converts the exported AWS logs to **OCSF** (Open Cybersecurity Schema Framework, a vendor-neutral format for security events). A **normalizer** converts the records of one log source. The offline backend will search, group and sort the converted events, then answer in today's AWS shape. The analyst should notice nothing.

"The mapping document" below is `docs/ocsf-aws-mapping.md`. "The differences table" is its table under "Where results would differ from today".

## What happens today

Read in this branch at `10855d0`, which is level with `main`:

- **The backend converts records into AWS-only types**, as the item says. `tools/src/backends/local-bundle.ts` has five functions for this: `normalize` (`:73`), `normalizeFinding` (`:310`), `normalizeDns` (`:326`), `normalizeFlow` (`:345`) and `normalizeS3Access` (`:376`). Filtering, grouping and ordering use those types.
- **Findings are filtered, sorted and cut elsewhere**, in `tools/src/tools.ts` (`list_findings`).
- **The normalizer interface exists but the server does not use it** (`tools/src/normalizer.ts`). No AWS normalizer exists.
- **Lines that are not valid JSON are skipped without a count** (`readJsonl`, `readJsonlRaw`).
- **A line that is valid JSON but not an object is not skipped.** From reading the code, not from running it: `null` makes the search fail, and a number becomes a record full of empty values.
- **Two sets of tests protect today's answers:** the stored reference results for both sample bundles, and `tools/src/__tests__/incomplete-records.test.ts` for records with gaps.

Counted in both sample bundles on 2026-12-28:

| | `sample-incident` | `demo-incident` |
|---|---|---|
| CloudTrail events | 114 | 545 |
| Findings | 16 | 3 |
| DNS records | 129 | 312 |
| Flow records | 193 | 288 |
| S3 access records | 167 | 373 |

- Every log line is a valid JSON object with a readable time, so every record can become an event.
- Every CloudTrail event has a caller, name, service, region, source address, account and `readOnly` value. 135 of the 167 S3 records in `sample-incident` have no address.
- The 16 failed console sign-ins in `demo-incident` have no error code.

## User stories

- As an incident analyst on AWS, I want the same answers from my existing exports, so that I can keep working while the tool learns to read other sources.
- As a maintainer, I want all AWS evidence to pass through the normalizers, so that later work builds on one event format.
- As a reviewer, I want every changed answer listed with its reason, so that I can tell an intended change from a mistake.

## Acceptance criteria

### Conversion

- AC-1: Normalizers under `tools/src/` implement the `Normalizer` interface, without a type cast or an AWS-only member, for CloudTrail, GuardDuty findings, Route 53 Resolver DNS query logs, VPC Flow Logs and S3 server access logs.
- AC-2: WHEN the tests convert every record in `evidence/sample-incident/` and `evidence/demo-incident/`, THE SYSTEM SHALL produce exactly one event for each, and each event SHALL pass the validator for the pinned OCSF schema. The tests compare the number of events with the number of records in each file, so that a skipped record fails.
- AC-3: WHEN a record is converted, THE SYSTEM SHALL give the event the class, activity, status and field values that the mapping document states. Tests compare expected values for each of the eight OCSF classes, including a change to a role, which neither sample holds, and a failed console sign-in, which is a failure in OCSF.
- AC-4: IF a record lacks a value that the mapping document covers, THEN THE SYSTEM SHALL fill or leave out the field as that document says, produce a valid event, and list an expected field in `missing`. Tests cover the records with gaps in the `incomplete-bundle` fixture that have a usable time.
- AC-5: IF a record has no usable time or is not a JSON object, THEN THE SYSTEM SHALL report it as `unparsed`, with a reason that does not quote the record.
- AC-6: IF a CloudTrail record is an IAM change or a sign-in marked `readOnly: true`, THEN THE SYSTEM SHALL produce a valid event whose class and activity do not contradict each other. The mapping document states the rule, which it leaves open today.

### Use by the backend

- AC-7: `tools/src/backends/local-bundle.ts` converts all five sources through `normalizeRecord` and these normalizers. Its five conversion functions listed above are gone.
- AC-8: WHEN a tool filters, groups or orders converted records, THE SYSTEM SHALL use the values in the OCSF event. The design lists each value that has to come from the original record instead, because the event cannot hold it exactly, and gives the reason.
- AC-9: IF a line is valid JSON but not an object, THEN THE SYSTEM SHALL skip it, as it skips a line that is not valid JSON, and still answer from the other records. This changes today's answer, so the differences table lists it.

### Unchanged behaviour

- AC-10: Both sample bundles load, and no file under `evidence/` changes.
- AC-11: WHEN the stored reference queries run, THE SYSTEM SHALL give answers identical to the stored results. No file under `evaluation/reference-results/` changes, and no reference query is removed or altered.
- AC-12: WHEN a tool searches records with gaps, THE SYSTEM SHALL give the answers that `tools/src/__tests__/incomplete-records.test.ts` states today. No expected answer in that file changes. This includes returning a record with an unreadable time when no time filter is set.
- AC-13: `evaluation/samples/sample-incident-good.md` still passes the scorer, and `evaluation/samples/sample-incident-weak.md` still fails it.
- AC-14: Tool names, descriptions, filters and the fields of each answer stay as they are.
- AC-15: The running server loads neither the OCSF validator nor the schema copy, makes no network call, and needs no new package.

### Documents

- AC-16: The mapping document says that records are converted. Its differences table lists every answer that differs, with the reason, and marks each earlier row that the backend now handles without a difference.
- AC-17: `docs/ARCHITECTURE.md` says that the server uses the normalizers and still answers in the AWS shape, and that Stage 2 removes the code that translates back.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-3 to AC-9 |
| AC-2 | AC-2 |
| AC-3 | AC-10 |
| AC-4 | AC-11, AC-12, AC-14, AC-16 |
| AC-5 | AC-13 |

AC-15 keeps limits set by earlier items. AC-17 keeps `docs/ARCHITECTURE.md` true.

## Decisions

- **AWS support means exported files only** (`roadmap-item.md`, `## Decisions`).
- **The goal is no difference, not a list of accepted ones.** The item says that nothing should look different to the analyst. So `errorsOnly` still leaves out the 16 failed console sign-ins, although their events are marked as failures. Finding them would be better for the analyst, but it changes an answer and is a decision of its own. See entry 2 in `unattended-stops.md`.
- **A record with an unreadable time is still returned.** It cannot become an OCSF event, and nothing reports such records until the next item, `20261227-evidence-honesty`. Dropping it now would hide evidence without a word. See entry 3 in `unattended-stops.md`.
- **A line that is not a JSON object is skipped.** One such line can make a whole search fail today. See entry 4 in `unattended-stops.md`.

## Non-functional requirements

- **Security:** log content is untrusted data. It is never executed or followed as instructions, and no reason or error message quotes it. No credential, sign-in, permission or network use is added. Answers still hold original records, as today; hiding secrets in them is a later item.
- **Tests that can fail:** the testing phase breaks the conversion and each filter, grouping mode and sort order on purpose, in a temporary copy, and checks that a test fails.
- **Performance:** each file is still read and converted once per server run, not once per query. The target of 500,000 events belongs to a later item and is not measured here.
- **Compatibility:** build and tests pass on Linux with Node 22 and on macOS.
- **Accessibility:** no user interface changes.

## Out of scope

- Renaming tools or filters, and returning OCSF events from the tools (Stage 2).
- Live AWS access, which was removed in Stage 0.
- Stable event IDs, looking up originals, showing missing fields, and counting unreadable records for the analyst (`20261227-evidence-honesty`).
- Making `errorsOnly` find failures without an error code.
- `query_state` and `catalog_lookup`, which return no events.

## Risks

- **The code that translates back hides a wrong event.** Answers could match because they come from the original record. AC-3 checks the events themselves, and AC-8 limits what may come from the original.
- **A valid event says the wrong thing.** The validator cannot tell. AC-3 compares values with the mapping document, which was checked against the OCSF descriptions when it was written.
- **An answer changes where no test looks.** The design goes through each fallback, filter and sort in today's code, not only the differences table. Earlier reviews found that table incomplete twice.
- **Times lose their original spelling.** OCSF stores milliseconds, while answers show the text from the log. AC-11 compares the full text of each answer.

Nothing open.

## Spec delta

### MODIFIED event-format: Define events in one OCSF version
Base: 6cbd7766

The code defines types for eight OCSF 1.10.0 classes: API Activity (6003), Authentication (3002), User Management (3007), Role Management (3008), Detection Finding (2004), DNS Activity (4003), Network Activity (4001) and Datastore Activity (6005). The version is declared once in the code. The deprecated classes 3001 and 3005 are not used. The server converts AWS evidence to these types, but the tools do not return them yet.

### MODIFIED event-format: Convert source records through one normalizer interface
Base: b283dfc3

The code exports one vendor-neutral interface for turning source records into OCSF events. A record gives zero or more events, or is reported as unparsed or unclassified with a reason. The result can also carry the original record, the fields the source did not supply, and the scope of the evidence. The running server uses it for all AWS evidence. Tests also try it on synthetic Okta System Log records.

### ADDED event-format: Convert exported AWS records to OCSF

Normalizers convert CloudTrail, GuardDuty, Route 53 Resolver DNS, VPC Flow Log and S3 server access log records as `docs/ocsf-aws-mapping.md` describes. Every record in both sample bundles becomes one event that is valid against the pinned schema. A record without a usable time gives no event.

### ADDED evidence-access: Answer from OCSF events in the AWS shape

The tools filter, group and order AWS evidence by its OCSF events, and return it with the same field names and values as before the conversion. A record whose time cannot be read is still returned when no time filter is set. A line that is not a JSON object is skipped. Every answer that differs from before the conversion is listed in `docs/ocsf-aws-mapping.md`.
