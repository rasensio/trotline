# Requirements: originals, missing fields and unreadable records

Source: `roadmap-item.md` (PRD requirements NOR-006, NOR-007 and NOR-008, `docs/product/prd.md`, section 7, Stage 1).

An analyst has to be able to tell "nothing happened" from "we could not see". This change does three things:

1. Every event gets an ID, and looking up that ID returns the original record.
2. A value that the log did not supply is shown as `not provided by source`.
3. Records that could not be read are counted, and the count is shown with the answer.

"The mapping document" below is `docs/ocsf-aws-mapping.md`. "The log tools" are `evidence_search`, `evidence_aggregate`, `list_findings`, `dns_search`, `network_search` and `s3_access_search`.

## What happens today

Read in this branch at `80a21ba`, which is level with `main`:

- **Malformed lines are skipped without a word**, as the item says (`tools/src/backends/aws-records.ts:98`). So are lines and findings that are JSON but not an object (`:100`, `:118`). `README.md:167` tells users so.
- **A missing source address becomes empty text**, as the item says (`tools/src/backends/event-values.ts`, `sourceAddressOf`). S3 access and flow logs show `-` when the log wrote that (`:72`).
- **Other gaps look like real values too.** A missing caller is `unknown` (`event-values.ts:46`), a missing score is `0` (`:125`), and a missing event category is `Management` (`tools/src/backends/aws-shape.ts:60`).
- **The conversion already lists missing fields** for each event, but no tool shows the list.
- **No event has an ID of its own.** Answers include the parsed original in `raw`, but nothing can be looked up later.
- **A record without a usable time is returned only when no time filter is set.** Nothing says that a time filter left it out.
- **`coverage` exists in the CloudTrail answers for incomplete evidence** (`tools/src/tools.ts:23`), but the local backend never supplies it.
- **No AWS normalizer reports `unclassified`.** The interface allows it.

Counted in the two sample bundles on 2026-12-28: every record can be read and has a usable time, and no two lines of a file are the same. In `sample-incident`, 135 of the 167 S3 records have no address and no user agent, and 17 have no requester.

## User stories

- As an incident analyst, I want to open the original record behind any event, so that I can check the agent's claims against the source.
- As an incident analyst, I want a missing detail to be called missing, so that I do not mistake it for a real value.
- As a security lead, I want to know how many records could not be read, so that I can judge how far to trust "nothing found".

## Acceptance criteria

### Originals

- AC-1: WHEN `evidence_search`, `list_findings`, `dns_search`, `network_search` or `s3_access_search` returns an event, THE SYSTEM SHALL include an `id` of at most 40 characters that no other record in the bundle has, also when two records have the same content. This includes records without a usable time.
- AC-2: WHEN the same evidence is loaded again, also from another folder, after a restart, or after other records were added to its files, THE SYSTEM SHALL give each record the same ID.
- AC-3: WHEN the analyst looks up an ID with the new read-only tool `get_original`, THE SYSTEM SHALL return the unmodified source record. For a log line, that is its exact text, without the line break and surrounding white space. For an item of `findings.json`, it is the item with every name and value unchanged. Tests cover CloudTrail, GuardDuty, DNS, flow log and S3 access records, and a line that parsing and rewriting would change.
- AC-4: IF no record has the ID, THEN THE SYSTEM SHALL say that it was not found, and SHALL NOT return an empty record. The ID is only compared with known IDs, and never used as a path or a pattern.

### Missing fields

- AC-5: IF the source did not supply a value for a field in the table below, THEN THE SYSTEM SHALL return `not provided by source` in that field. Absent, `null`, empty text and, in S3 access and flow logs, `-` all count as not supplied. Tests cover every field in the table.

  | Answer | Fields |
  |---|---|
  | `evidence_search` | `eventTime`, `eventSource`, `eventName`, `awsRegion`, `sourceIPAddress`, `userAgent`, `eventCategory`, `readOnly`, `principal`, `recipientAccountId` |
  | `list_findings` | `id` of the finding, `type`, `severity`, `title`, `description`, `region`, `resource`, `createdAt` |
  | `dns_search` | `queryTimestamp`, `queryName`, `queryType`, `rcode`, `srcAddr`, `region` |
  | `network_search` | `start`, `end`, `interfaceId`, `srcAddr`, `dstAddr`, `srcPort`, `dstPort`, `protocol`, `packets`, `bytes`, `action`, `logStatus` |
  | `s3_access_search` | `time`, `bucket`, `remoteIp`, `requester`, `operation`, `httpStatus`, `userAgent` |

- AC-6: WHEN an event has such a field, THE SYSTEM SHALL also name the field in a list next to the event. The list is left out when nothing is missing. IF a log holds the words `not provided by source` as a real value, THEN THE SYSTEM SHALL NOT list that field.
- AC-7: IF a field in the table has a value that the tool cannot read, such as port `70000`, THEN THE SYSTEM SHALL say that the value is not readable, and not that it was not provided. A time that cannot be read is still returned as written.
- AC-8: WHEN `evidence_aggregate` groups events that lack the grouped value, THE SYSTEM SHALL count them in one group with the key `not provided by source`, marked as a gap. Events in which the log holds those words as a real value are not counted in it.
- AC-9: WHEN a filter `eventName`, `eventSource`, `region`, `principal` or `sourceIP` is exactly `not provided by source`, THE SYSTEM SHALL find the events that lack that value. Otherwise an analyst who copies the key of a group would be told that nothing was found.

### Records that could not be read

- AC-10: WHEN a log tool answers from a source that has such records, THE SYSTEM SHALL include `coverage`, marked as not complete, with these counts for that source: records that could not be parsed, records of an unknown kind, and records without a usable time. This includes an answer that found nothing.
- AC-11: `coverage` says that the counts are for the whole source, whatever the filters, and that a time filter cannot find a record without a usable time. It never quotes a record.
- AC-12: A fixture under `tools/src/__tests__/fixtures/` has broken lines in each of the four kinds of log, and items in `findings.json` that are not objects. Tests compare the counts of each of the five sources with the number of broken records in the fixture. Blank lines are not counted.
- AC-13: IF a normalizer reports a record as `unclassified`, THEN THE SYSTEM SHALL count it as a record of an unknown kind and still answer from the other records. A test uses a stand-in normalizer, because no AWS normalizer reports this.
- AC-14: WHEN every record of a source could be read and has a usable time, THE SYSTEM SHALL leave `coverage` out, as it does today for complete evidence. The tool descriptions and the investigator prompt say what its absence means.

### Unchanged behaviour

- AC-15: Both sample bundles load, and no file under `evidence/` changes.
- AC-16: WHEN the stored reference queries run, THE SYSTEM SHALL give the stored answers of `80a21ba`, apart from the added `id`, the added list of missing fields, and `not provided by source` in place of an empty value or `-`. An automated test or a recorded comparison shows that counts, order, filter matches and group totals are the same.
- AC-17: WHEN a filter has any value other than the words in AC-9, THE SYSTEM SHALL find the same records in the same order as before. This includes `unknown` for a missing caller, `-` for a missing address in S3 access and flow logs, `minSeverity`, and `contains`, which still does not search the words `not provided by source`.
- AC-18: A record without a usable time is still returned when no time filter is set, and `raw` still holds the parsed original.
- AC-19: A `findings.json` that is not a valid JSON list, and a fault of a normalizer, still stop the search with a fixed message.
- AC-20: `evaluation/samples/sample-incident-good.md` still passes the scorer, and `evaluation/samples/sample-incident-weak.md` still fails it.
- AC-21: Every tool is marked read-only. The server makes no network call and needs no new package.

### Documents

- AC-22: The mapping document lists every answer that differs, with the reason, and has a row for each new returned field and for the filter of `get_original`.
- AC-23: `README.md`, `docs/ARCHITECTURE.md`, `workflow/` and the Claude Code adapter describe the ninth tool, the words for a gap and the counts. `README.md` no longer says only that malformed lines are skipped. The generated prompt is up to date.
- AC-24: The stored reference results are updated with `npm run reference:update`, and include queries for `get_original`. The deployment record lists each kind of difference with the number of files it touches.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-4 |
| AC-2 | AC-5 to AC-9 |
| AC-3 | AC-10 to AC-14 |
| AC-4 | AC-15 to AC-18, AC-22, AC-24 |

AC-19 to AC-21 and AC-23 keep existing limits and documents true.

## Fields that can be empty without a gap

These are not in the table of AC-5, and keep today's value, because an empty value there is an answer:

- `errorCode`: the call had no error.
- `accessKeyId`: many calls use no access key.
- `srcInstance`: a DNS query need not come from an instance.
- `key` in S3 access logs: a request about a whole bucket has no key.
- `bytesSent` in S3 access logs: S3 writes `-` when it sent no bytes.

## Decisions

- **The lookup is a tool of its own**, `get_original`. See question 1 in `requirements-questions.md`.
- **Both the words and a list.** The item asks for the words. The mapping document, "Which gaps are listed", says that the words alone prove nothing, because an attacker can choose a user name. See entry 3 in `unattended-stops.md`.
- **`coverage` appears only when something is wrong.** That is the existing rule (`tools/src/tools.ts:19`), and it keeps answers small.
- **A record without a usable time is counted and still returned.** Leaving it out would hide evidence. See entry 4 in `unattended-stops.md`.
- **The original stays in `raw` for now.** The Stage 2 item `20261227-compact-results` removes it from default answers and can use this lookup.

## Non-functional requirements

- **Security:** log content is untrusted data. It is never followed as instructions, and no count, reason or error quotes it. `get_original` can return a secret that is in a log, as `raw` does today. The next item, `20261227-offline-safety-and-scale`, hides secrets in both. The review phase checks this change for security before release.
- **Size:** larger answers are the item's main risk. AC-1 limits the ID, and AC-6 and AC-14 leave out what is empty. The test results record how much the stored answers grow, and whether the `limit` values in `adapters/claude-code/prompt-preamble.md` still keep answers under about 50,000 characters. If not, those values are lowered.
- **Performance:** each file is still read once per server run. Memory use and the target of 500,000 events belong to the next item.
- **Tests that can fail:** the testing phase breaks each behaviour on purpose, in a temporary copy, and checks that a test fails.
- **Compatibility:** build and tests pass on Linux with Node 22 and on macOS.
- **Accessibility:** no user interface changes.

## Out of scope

- The `list_sources` tool, and telling an absent file from an empty one (Stage 2).
- Hiding secrets in original records (`20261227-offline-safety-and-scale`).
- Leaving `raw` out of default answers, and saying that a `limit` cut an answer (`20261227-compact-results`).
- Showing the content of a line that could not be read.
- IDs and gaps for `query_state` and `catalog_lookup`, which return no events.
- Which events `errorsOnly` finds (`20261228-failed-sign-ins-in-errors-only`).

## Risks

- **A gap is shown where the log did supply something, or the other way round.** AC-5 is tested for every field, and AC-7 separates the two cases.
- **Changed stored answers hide a mistake.** Almost every stored file changes, so a person cannot read them all. AC-16 compares them without the intended differences.
- **Another branch changes the same files.** `20261228-failed-sign-ins-in-errors-only` is in progress and also updates the stored results and the mapping document. Whichever merges second regenerates the results and repeats the comparison of AC-16.
- **The agent ignores the counts.** AC-23 puts them in the investigator prompt. Whether a model follows it is measured in a later stage.

## Open decision

One decision needs a person before the merge: approval of the changed stored answers. See question 2 in `requirements-questions.md` and entry 5 in `unattended-stops.md`.

## Spec delta

### ADDED evidence-access: Look up the original of any event

Every event that a tool returns has an ID, which stays the same when the same evidence is loaded again. The read-only tool `get_original` returns the unmodified source record for an ID: the exact text of a log line, or the item of `findings.json`. For an unknown ID it says that no record was found.

### ADDED evidence-access: Say which values the source did not supply

A returned value that the source did not supply is shown as `not provided by source`, and its field is named in a list next to the event. A value that is present but cannot be read is shown as not readable. `evidence_aggregate` counts events without the grouped value in a group of their own, and the filters for name, service, region, caller and address find such events by those words. Fields where an empty value is an answer, such as an error code, are not reported.

### ADDED evidence-access: Count records that could not be read

When a source has records that could not be parsed, are of an unknown kind or have no usable time, every answer from that source includes `coverage` with the three counts. The counts are for the whole source and quote no record. When there are none, `coverage` is left out.

### MODIFIED evidence-access: Answer from OCSF events in the AWS shape
Base: e024e2e5

The tools filter, group and order AWS evidence by its OCSF events, and return it with the AWS field names. Values are the same as before the conversion, except that gaps are named. A record whose time cannot be read is still returned when no time filter is set. A line that is not a JSON object is not returned, but is counted. Every answer that differs from before the conversion is listed in `docs/ocsf-aws-mapping.md`.

### MODIFIED agent-instructions: Claude Code is the only supported host
Base: cfadd7ab

`adapters/` holds one adapter, for Claude Code. An investigation started with `adapters/claude-code/start.sh` does not load the root `AGENTS.md` or `CLAUDE.md`, and offers the nine `sec_tools` tools and no others.

### MODIFIED reference-results: Detect changes in tool answers
Base: f4377b03

The repository stores the output of all nine tools for both AWS evidence bundles, covering every grouping mode and every input parameter. `npm test` compares current output with the stored results, offline, and fails naming the bundle, tool and arguments of each query that differs. It also fails when a stored result is missing or has no matching query.
