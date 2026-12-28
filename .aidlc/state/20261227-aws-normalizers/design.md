# Design: AWS evidence on OCSF, with matching results

Source: `requirements.md`. AWS support means exported files only (`roadmap-item.md`, `## Decisions`).

"The mapping document" is `docs/ocsf-aws-mapping.md`. "The differences table" is its table under "Where results would differ from today". An "event" is an OCSF event.

## Summary

Five normalizers turn the exported records into events. The backend keeps the events, and filters, groups and sorts by their values. Only the records it is about to return are written back in today's AWS shape, by one file that Stage 2 deletes.

A record without a usable time cannot become an event, but today's tools return it. The backend converts it a second time with a stand-in time, only to read its other fields, and marks it as having no time.

## Existing code this builds on

| What exists | How it is used |
|---|---|
| `tools/src/normalizer.ts`: `Normalizer`, `normalizeRecord` | Used unchanged. This is its first use in the server. |
| `tools/src/ocsf/types.ts`, `version.ts` | Used unchanged. |
| `tools/src/backends/local-bundle.ts` | The five conversion functions, `principalOf`, `accountOf`, `toIso`, `s3TimeToIso`, `readJsonl` and `readJsonlRaw` go. The class, `queryState` and the file names stay. |
| `tools/src/tools.ts`, `list_findings` | Its filters, sort and cut move to the backend, because they have to read events. Name, description, filters and answer stay. |
| `tools/src/types.ts`, `EvidenceBackend.listFindings` | Its signature changes. The result types, such as `CloudTrailEvent`, stay. |
| `tools/src/time-window.ts`, `inWindow` | Also accepts a number, or `undefined` for no time. Texts behave as before. |
| `tools/src/__tests__/okta/normalizer.ts` | The model for reading untrusted values: small type checks, own properties only, no casts. It is test code, so nothing is imported from it. |
| `ocsf-mapping.test.ts`, `ocsf/validate.ts`, `ocsf-isolation.test.ts` | Used by the new tests. The first one's stand-in backend gets the new `listFindings` signature. |

## Components

### 1. The normalizers: `tools/src/aws/` (new)

AC-1 to AC-6.

| File | Exports |
|---|---|
| `fields.ts` | Shared readers: own property by path, text, whole number, IP address, JSON object from a line, the words `not provided by source` |
| `cloudtrail.ts` | `cloudTrail: Normalizer` |
| `iam-calls.ts` | The 48 IAM calls of the mapping document, each with its class and `activity_id` |
| `guardduty.ts` | `guardDuty: Normalizer` |
| `dns.ts` | `resolverDns: Normalizer` |
| `flow-logs.ts` | `vpcFlowLogs: Normalizer` |
| `s3-access.ts` | `s3Access: Normalizer` |

Each is declared as `Normalizer`, so the compiler refuses an extra member. The four log normalizers take a line of text. GuardDuty takes one parsed item of the list.

**Rules for all five:**

- **Text.** A number or `true`/`false` where text is expected becomes text, as `String()` does today. This matters for exports that write ports or HTTP statuses as numbers. `null`, empty text, a list and an object count as missing. In flow logs and S3 logs, `-` does too.
- **Time.** A time is usable exactly when today's time filter can read it. A stricter rule would drop records that a time filter finds today. Flow logs use seconds since 1970; any other text is read as a date.
- **`metadata.original_time`** holds the time as the record wrote it. OCSF defines the field for this.
- **`raw_data`** holds the original text. For a finding, it is the item written as JSON.
- **Scope** is `{ type: "account", id }` when the record names its account, and otherwise the one from the context.
- **Outcomes** are `converted` or `unparsed`. No other outcome occurs, because each file holds one kind of record. The reasons are the fixed texts `the record is not valid JSON`, `the record is not a JSON object` and `the record has no usable time`.
- **`missing`** lists the fields below when the record lacks them. A field that a log format never has, such as the account in S3 logs or a severity outside GuardDuty, is not listed for each record. The mapping document says it once.

| Source | Fields listed when absent |
|---|---|
| CloudTrail | `activity_id` (no `readOnly`), `api.operation`, `api.service.name`, `cloud.region`, `cloud.account.uid`, `src_endpoint.ip` (neither an address nor a service name), the caller's `uid`, and the caller's `name` when the ARN is absent too. `status_id` for a sign-in event that shows neither result. `user.name` (3007) and `iam_role.name` (3008) for an unknown target. |
| GuardDuty | `finding_info.uid`, `finding_info.types`, `finding_info.created_time`, `severity_id`, `cloud.region`, `cloud.account.uid`, `resources[].name` |
| DNS | `query.hostname`, `rcode_id`, `src_endpoint.ip`, `cloud.region`, `cloud.account.uid` |
| Flow logs | `src_endpoint.ip`, `dst_endpoint.ip`, `dst_endpoint.port`, `action_id`, `device.interface_uid`, `cloud.account.uid` |
| S3 access | `src_endpoint.ip`, `actor.user.uid` with `actor.user.name`, `databucket.name`, `api.operation`, `http_response.code` |

**The words `not provided by source`.** A log can contain these words itself, for example in a domain name that an attacker chose. So the backend never compares text to find a gap. It looks in `missing`.

#### What the mapping document leaves open

The document gets each of these rules in the same change (AC-3, AC-6, AC-16).

| Point | Rule |
|---|---|
| CloudTrail record marked `readOnly: true` | Always API Activity, with List or Read, also for an IAM change or a sign-in. The document already says "Such a call is always API Activity", but its class rule says that only the source and name count. This becomes the first line of that rule. |
| Verbs in API Activity, `readOnly: false` | `Create…` is Create (1), `Update…` and `Modify…` are Update (3), `Delete…` is Delete (4). All others are Other (99): `Put…` can create or replace. |
| `activity_id` 99 | `activity_name` holds the event name or the S3 operation, as OCSF demands. |
| Caller without an ARN | `name` holds `userName`, or else the fixed words, also when only a role, principal ID or type is known. Those stay in their own fields. |
| IAM call that names no user | The caller, for the calls that AWS documents so. But when the call failed and has no request parameters, the user is `not provided by source`. The samples hold six refused calls to other services without parameters, so their absence does not prove that no user was named. |
| Address that is no IP address | CloudTrail: `svc_name`. Other logs: `name`, and it is not listed as missing. |
| GuardDuty level | Low (2) from 1.0, Medium (3) from 4.0, High (4) from 7.0, Critical (5) from 9.0, as AWS documents. No score, or below 1: Unknown (0). |
| GuardDuty time and activity | Updated after creation: Update (2), with the update time. Otherwise Create (1), with the creation time. Only an update time: Unknown (0), with that time. |
| GuardDuty resource name | `Instance`: `InstanceId`. `S3Bucket`: one item for each bucket `Name`. `AccessKey`: `AccessKeyId`. For any other type, or when that value is absent: one item with the fixed words, listed as missing. |
| GuardDuty `unmapped` | `Severity` (the score) and `Resource` (all details). |
| GuardDuty records in lower case | Today `id`, `type`, `createdAt` and so on are read before `Id`, `Type` and `CreatedAt`. That stays. |
| DNS result | A table from the names in the log, such as `NXDOMAIN`, to the OCSF numbers and names. An unknown code is Other (99) with its own text. |
| Flow action other than `ACCEPT` or `REJECT` | Missing: Unknown (0). Any other text: Other (99) with that text. |
| Protocol that is no number | `connection_info.protocol_name` |
| S3 operations | `REST.GET.BUCKET` and `REST.GET.BUCKETVERSIONS` are List (8). Then by method: `GET` and `HEAD` are Read (1), `PUT`, `POST` and `COPY` are Write (5), `DELETE` is Delete (7). `BATCH.DELETE.…` and `REST.POST.MULTI_OBJECT_DELETE` are Delete. `REST.COPY.…_GET`, the source of a copy, is Read (code-review F2, F13). All others are Other (99). |
| Fields without a row | They stay in `raw_data` only. `eventCategory` goes to `unmapped`. |

The meaning of every number was checked in the OCSF source at the pinned commit `2d20903`, and the GuardDuty levels in the AWS user guide, both on 2026-12-28.

### 2. The loader: `tools/src/backends/aws-records.ts` (new)

AC-5, AC-7, AC-9, AC-12.

```ts
/** One record of the evidence, ready to filter. */
export interface LoadedRecord {
  /** Every time in it, and its `raw_data`, is a stand-in when `time` is undefined (code-review F3): read `time`, `timeText` and `raw`. */
  event: OcsfEvent;
  missing: ReadonlySet<string>;
  /** Milliseconds since 1970; undefined when the record has no usable time. */
  time: number | undefined;
  /** The time as the record wrote it, "" when it has none. */
  timeText: string;
  /** The parsed original. */
  raw: Record<string, unknown>;
}

export interface AwsSource {
  normalizer: Normalizer;
  /** A copy of the record with a stand-in time. */
  withStandInTime(raw: Record<string, unknown>): Record<string, unknown>;
  timeTextOf(raw: Record<string, unknown>): string;
}

/** Reads a file with one record per line. A missing file gives an empty list. */
export function loadLines(path: string, source: AwsSource): LoadedRecord[];
/** Reads findings.json. */
export function loadList(path: string, source: AwsSource): LoadedRecord[];
```

For each line that is not blank:

1. Trim it, as today. Trimming also removes a byte order mark, which JSON does not accept.
2. Call `normalizeRecord` with the scope `"unknown"`. The backend does not know which account an S3 log belongs to, and does not guess.
3. `converted`: keep the event.
4. `unparsed`, and the line is not a JSON object: skip it.
5. `unparsed`, and it is an object: call `normalizeRecord` again on the copy with a stand-in time, and keep the result without a time.
6. If that fails too, the normalizer has a fault. Stop with an error that names the file and the line number, and quotes nothing. Skipping it would hide evidence.

`findings.json` follows the same steps for each item. If the file is not valid JSON or not a list, the tool fails, as today. The message becomes fixed text, because the parser's own message quotes the file.

### 3. Values of an event: `tools/src/backends/event-values.ts` (new)

AC-8. Small functions that read one value from a `LoadedRecord`, for the filters, the grouping and the translation back. For example, `callerOf` returns the principal, in the order of the mapping document, and `readOnlyOf` looks at the class and the activity.

| Filter, group or order | Read from the event |
|---|---|
| `since`, `until` | `time` |
| Order of CloudTrail events | `metadata.original_time`, compared as text, as today |
| `eventName`, `eventSource`, `region` | `api.operation`, `api.service.name`, `cloud.region`; `""` when missing |
| `principal` | The caller's `uid`, `name`, role ARN, role name, `uid_alt`, `type`; else `unknown` |
| `sourceIP` in CloudTrail | `src_endpoint.ip`, then `svc_name`; `""` when missing |
| `mutatingOnly` | `class_uid` and `activity_id`; Unknown (0) matches both values |
| `errorsOnly` in CloudTrail | `status_code` is present, so failed sign-ins without an error code stay out |
| `errorsOnly` in S3 | `status_id` is Failure (2) |
| `account` | `cloud.account.uid`, else the caller's `account.uid` |
| Findings: `region`, `type`, `resourceType`, `contains` | `cloud.region`, `finding_info.types[0]`, `resources[0].type`, `finding_info.title` and `desc` |
| Findings: `minSeverity` and order | `unmapped.Severity`, `0` when missing |
| DNS: `contains`, `sourceIP` | `query.hostname`, `src_endpoint.ip`, `src_endpoint.instance_uid` |
| Flow logs: `action`, `contains`, `sourceIP` | `action_id`, both addresses, `dst_endpoint.port`, which is the text `null` when missing |
| S3: `contains`, `sourceIP` | `databucket.name`, `databucket.file.path`, `api.operation`, `src_endpoint.ip` |

`contains` joins the values in today's order, with a space between them.

**Since implementation:** wherever this table names an address, the filter also reads the `name` of that endpoint, which holds text that is not an address (code-review F14, F19). The current paths are in the filter tables of the mapping document.

**Values that come from the original record instead (AC-8):**

| Value | Used for | Why the event cannot give it |
|---|---|---|
| Whether a missing value was written as `-` or left out, in S3 and flow logs | `sourceIP` and `contains`; the returned text | The mapping never stores `-`. Today `-` finds these records, and both forms are returned as written. |
| The time text of a record without a usable time | Order of CloudTrail events; the returned time | Such a record has no event of its own. |
| `createdAt` of a finding | Returned only | The event holds milliseconds, not the text. |
| `end` of a flow record, when it is unreadable | Returned only | The event leaves it out. |
| `bytesSent`, when the S3 record has no HTTP status | Returned only | OCSF requires a status in `http_response`. |
| `raw` | Returned only | It is the original. |

No other value is read from the original.

**Since implementation:** two more are, the readable `end` of a flow record that is not in seconds, and an S3 `http_status` that is not a plain number. See entry 10 in `unattended-stops.md`. The current list is in the mapping document, "Values that come from the original record".

### 4. The way back: `tools/src/backends/aws-shape.ts` (new, removed in Stage 2)

AC-11, AC-12, AC-14. One function per source turns a `LoadedRecord` into today's type: `toCloudTrailEvent`, `toFinding`, `toDnsQuery`, `toFlowLog`, `toS3AccessLog`. Fields keep today's order, because the stored results compare the full text. They run after filtering and cutting, so only returned records are translated.

Values come from the event, except for the table above. `NoError` becomes `NOERROR` again, Allowed becomes `ACCEPT`, and numbers become text where they are text today. Texts that the event kept as Other (99) are returned as they are. A header comment says that Stage 2 removes the file.

### 5. The backend and `list_findings`

AC-7, AC-8, AC-14.

```ts
export interface FindingQuery {
  region?: string; type?: string; minSeverity?: number;
  resourceType?: string; contains?: string; limit?: number;
}
/** `total` counts the findings of the region, before the other filters. */
listFindings(query?: FindingQuery): Promise<{ total: number; findings: SecurityFinding[] }>;
```

`tools.ts` passes its arguments on and builds the same answer. Each file is still read once per server run.

## Data flow

A line of a file goes to `normalizeRecord`, which returns an event, or says why not. The loader keeps events with their originals in memory. A query filters, groups and sorts them by event values, and cuts to `limit`. The way back turns what is left into the AWS shape for the answer. Nothing is written, sent or logged. No service, store or boundary changes, so there is no change diagram.

## What will still differ from today

Neither sample nor the fixture for records with gaps contains any of these. Each becomes a row in the differences table (AC-9, AC-16).

| Input | Today | After |
|---|---|---|
| A line, or an item in `findings.json`, that is JSON but not an object | `null` makes the search fail; others become a record of empty values | Skipped |
| `null` or empty text for a number or a time in flow logs, and for a number in S3 logs | Shown as `0`, or as 1970-01-01 | Shown as missing: `null`, or an empty time that no time filter finds |
| A list or an object where a value is expected, a number in a CloudTrail text field, a port above 65535, a count that is not a whole number | Passed on as it is, or as `[object Object]` | Missing, or the number as text |
| Empty text for part of a CloudTrail caller or for an error code | Returned as empty | Missing, so the next caller value is used, and `errorCode` is `null` |
| A finding whose score is not a number | Severity `null` | Severity `0` |
| An S3 time with an unknown month | Read as January | Unreadable: returned as written |
| A CloudTrail time that is not text, or a flow time beyond the range of dates | The whole search fails | The record is returned without a usable time |

**Since implementation:** the list is longer. See entry 11 in `unattended-stops.md`. The current list is in the mapping document, "Answers that did change".

Every existing row of the differences table is marked "no difference". A fourth column, "Since the conversion", says so for each row.

## Tests

All in `tools/src/__tests__/`.

| File | Checks |
|---|---|
| `aws-cloudtrail.test.ts`, `aws-guardduty.test.ts`, `aws-dns.test.ts`, `aws-flow-logs.test.ts`, `aws-s3-access.test.ts` | Expected events written by hand from the mapping document, with the OCSF name beside each number: all eight classes, a role change, a failed console sign-in, a read-only IAM change and sign-in, every row of "What the mapping document leaves open", and the `missing` list of each record with gaps. All 48 IAM calls are compared with the tables in the document. (AC-3, AC-4, AC-6) |
| `aws-normalizers.test.ts` | Every record of both samples gives one valid event, compared with the number of lines in each file. For each source, every field in turn is set to `null`, empty text, `-`, a number, a list and an object: the event stays valid and the normalizer never fails. Unusable records get fixed reasons. No cast, `any` or compiler override in `tools/src/aws/`. (AC-1, AC-2, AC-5) |
| `aws-answers.test.ts` | Through an MCP client, on files made in a temporary folder: each row of "What will still differ"; a byte order mark; numbers written as numbers; a missing key next to `-`; the fixed words as real text in a record; order of events with different time spellings; an unreadable `findings.json` whose error quotes nothing. (AC-8, AC-9, AC-12) |
| `ocsf-mapping.test.ts` | Each row of the differences table says what holds since the conversion. (AC-16) |
| `ocsf-isolation.test.ts` | The files reached from the server include the normalizers, and still no validator or schema. (AC-15) |
| Existing tests | Unchanged stored results, `incomplete-records.test.ts` and scorer samples. (AC-10 to AC-14) |

## Design decisions

1. **Filters read events, not the AWS shape.** Translating every record back first would leave the filters unchanged, but they would still work for AWS only, and Stage 2 would have to rewrite them.
2. **A record without a time is converted with a stand-in time.** The same filters then work for every record. Rejected: keeping a second conversion for these records, which AC-7 removes, and dropping them, which AC-12 forbids.
3. **CloudTrail events are sorted by the original time text.** Sorting by milliseconds would be better for mixed spellings, but it changes the order of such records today.
4. **A call marked read-only is API Activity.** The class and activity then agree, and `mutatingOnly` gives today's answer from the event alone. Rejected: keeping User Management with a change activity, which would need the original record for the filter. See entry 6 in `unattended-stops.md`.
5. **Broken values are treated as missing, and the differences are listed.** Repeating today's `0` for an absent port would put an invented value back. See entry 7 in `unattended-stops.md`.
6. **`list_findings` filters in the backend.** Events do not have to leave the backend before Stage 2.

None is project-wide in the sense of the decision register: no dependency, service or stated constraint changes, and all of it can be undone.

## Non-functional requirements

- **Security:** records stay data. Values are read as own properties, so a key such as `constructor` reaches nothing built in. Reasons and errors are fixed text. No access, credential or network use is added, so implementation needs no security confirmation. Originals can hold secrets and are returned as today; hiding them is a later item.
- **Performance:** each file is read and converted once per run. A line is parsed twice, once by the normalizer and once for `raw`. `raw_data` refers to text already in memory. Events add memory to the originals; the scale item measures this.
- **Compatibility:** language features and `node:net` only, on Node 22 and later.
- **Accessibility:** no user interface.
- **Tests that can fail:** the testing phase breaks, one at a time, each row of the filter table, each row of the originals table, each fallback in `event-values.ts` and `aws-shape.ts`, and each rule of the normalizers. The list is made from the code, not from the tests (`.aidlc/guidance/lessons.md`, 20261228-incomplete-record-answers).

## Risks

| Risk | What limits it |
|---|---|
| The way back hides a wrong event | Events are compared with hand-written values. The originals table is short, and each use of `raw` in the new files must match a row. |
| A valid event says the wrong thing | Each number is tested with its OCSF name, taken from the pinned source. |
| A time without a zone is read in the time zone of the computer | Same as today. AWS writes UTC in all five logs. The mapping document says so. |
| An unusual export gives another answer | The list above was made by going through every fallback, filter and sort in today's code. The test that sets each field to unusual values covers the rest of the conversion. |

## Documents

- `docs/ocsf-aws-mapping.md`: says that records are converted; gets the rules and rows above. "Some values also look different, in every answer" becomes a note on what the events hold, because the answers keep the AWS shape. (AC-16)
- `docs/ARCHITECTURE.md`: the server uses the normalizers and still answers in the AWS shape; Stage 2 removes `aws-shape.ts`. (AC-17)

## Requirements coverage

| Criteria | Where |
|---|---|
| AC-1 to AC-4, AC-6 | Component 1 |
| AC-5 | Components 1 and 2 |
| AC-7 | Components 2 and 5 |
| AC-8 | Components 3 and 5 |
| AC-9 | Component 2 |
| AC-10 to AC-14 | Components 4 and 5, existing tests |
| AC-15 | No new package or import outside `tools/src/`; isolation test |
| AC-16, AC-17 | Documents |

Nothing open.
