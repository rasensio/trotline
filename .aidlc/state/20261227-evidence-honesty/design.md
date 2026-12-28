# Design: originals, missing fields and unreadable records

Source: `requirements.md`. "The mapping document" is `docs/ocsf-aws-mapping.md`.

## Overview

The change stays inside the local backend and the tool layer. The normalizers in `tools/src/aws/` keep their output.

1. **Loading** keeps the exact text of every record, gives it an ID, and counts what it could not use.
2. **Writing the answer** checks each returned field against the original record, and names the gaps.
3. **Tools** add `coverage`, and the new `get_original`.

An event in an answer then looks like this (shortened):

```json
{
  "original": { "id": "3f9c0e5b7a1d48c2b6e4f0a19d7c5e82" },
  "time": "2026-08-28T16:11:22Z",
  "remoteIp": "not provided by source",
  "notProvided": ["remoteIp"],
  "raw": { "remote_ip": "-" }
}
```

No service, store, data flow or trust boundary is added, so there is no architecture diagram.

## Existing code this extends

Read in this branch on 2026-12-28.

| Need | What exists | Change |
|---|---|---|
| Keep originals, count records | `tools/src/backends/aws-records.ts`: `loadLines`, `loadList`, `LoadedRecord` | Extended |
| Return named gaps | `tools/src/backends/aws-shape.ts`: `toCloudTrailEvent` and four others | Extended |
| Read values for filters | `tools/src/backends/event-values.ts` | Text that filters search stays the same |
| Filter, group, look up | `tools/src/backends/local-bundle.ts` | Extended |
| Report incomplete evidence | `coverageField` in `tools/src/tools.ts:23`, `EvidenceCoverage` in `tools/src/types.ts` | Extended to every log tool |
| The words for a gap | `NOT_PROVIDED` in `tools/src/aws/fields.ts` | Reused |
| Outcomes of a conversion | `normalizeRecord` in `tools/src/normalizer.ts` | Reused, unchanged |
| Detect changed answers | `evaluation/reference-queries.ts`, `tools/src/__tests__/ocsf-mapping.test.ts` | New queries and rows |

Nothing today gives a record an ID or finds a record by one. Those parts are new.

**The `missing` list of the conversion is not enough for AC-5.** It leaves out fields such as `userAgent`, `queryType` and `packets`, and it lists port `70000` as missing. So the answer checks the original record instead. `missing` keeps its meaning for later OCSF answers.

## Components

### 1. Loading: `aws-records.ts` (AC-1, AC-2, AC-3, AC-12, AC-13, AC-19)

```ts
interface LoadedRecord {
  // existing fields, and:
  id: string;
  /** Exactly as the source wrote it. */
  original: string;
  /** Name of the file, without its folder. */
  file: string;
}

interface UnusableCounts { notParsed: number; unknownKind: number; noUsableTime: number }
interface LoadedFile { records: LoadedRecord[]; counts: UnusableCounts }

loadLines(path: string, source: AwsSource): LoadedFile
loadList(path: string, source: AwsSource): LoadedFile
```

What happens to each record:

| Record | Counted as | Returned |
|---|---|---|
| Blank line | Not counted | No |
| Not JSON, or JSON but not an object | `notParsed` | No |
| The normalizer says `unclassified` | `unknownKind` | No |
| No usable time | `noUsableTime` | Yes, when no time filter is set |
| Converted | Not counted | Yes |
| Anything else, also `no-event` | Stops the search with today's fixed message | No |

No AWS normalizer reports `no-event`, so its handling does not change.

**Original text.** For a log line it is the line after `trim()`, which is the text that is parsed today. For `findings.json` a small scanner, `itemTexts`, cuts the text of each item out of the list. It runs only after `JSON.parse` has accepted the file, so it only has to follow strings and brackets. If it finds a different number of items than the parser, the search stops with a fixed message. Parsing and rewriting an item would change large numbers and drop repeated names.

**ID.** The first 32 hexadecimal characters of SHA-256 over three parts, separated by a line break:

1. the file name, without its folder;
2. how many records with the same text came before it in that file;
3. the original text.

The text can be last because the first two parts hold no line break. `node:crypto` is part of Node, so there is no new package.

### 2. Gaps: new file `tools/src/backends/gaps.ts` (AC-5, AC-6, AC-7)

```ts
type Gap = "notProvided" | "notReadable";

interface ReturnedField {
  /** Where the source can hold the value. */
  from: string[][];
  /** The value, or undefined when the tool cannot read it. */
  read(record: LoadedRecord): string | number | boolean | undefined;
  /** Only for times, which are returned as written even when they cannot be read. */
  isReadable?(record: LoadedRecord): boolean;
}

gapOf(record: LoadedRecord, field: ReturnedField, dashIsGap: boolean): Gap | undefined
withGaps(record, fields: Record<string, ReturnedField>, dashIsGap): { values, notProvided?, notReadable? }
```

There is one table of fields for each of the five answers, with exactly the fields of AC-5. The rule for a field, first match first:

1. Every place in `from` is absent, `null`, empty text, or `-` in S3 access and flow logs: **`not provided by source`**, and the field is in `notProvided`.
2. `read` gives nothing: **`not readable`**, and the field is in `notReadable`.
3. It is a time that cannot be read: **the text as written**, and the field is in `notReadable`.
4. Otherwise: the value as today.

Both lists use the field names of the answer, sit next to the fields of the event, and are left out when empty. They come from the original record and never from the words, so a planted value is not listed.

Details that follow from the rule:

- `principal` has six places. It is a gap only when none of them has a value.
- `severity`, `title` and the other finding fields have two places: `severity` and `Severity`.
- If something other than an object stands where an object is expected, such as `"userIdentity": "x"`, the value is not readable.
- `httpStatus` returns text, so any text there can be read.
- A list or an object as a time has no text to return, so the field says `not readable`. `raw` still shows it.
- The DNS root name `.` is returned as `.`. Today it is returned as empty text, although the source supplied it.
- An empty `createdAt` no longer hides a `CreatedAt` that has a value.

The constants `NOT_PROVIDED` and `NOT_READABLE` move to a new file, `tools/src/gap-words.ts`, because `types.ts` needs them and must not depend on AWS code. `aws/fields.ts` exports `NOT_PROVIDED` from there. In `types.ts`, number and true/false fields of AC-5 also allow these two texts.

### 3. Filters and groups: `local-bundle.ts` (AC-8, AC-9, AC-17, AC-18)

- **Existing filter code stays.** Filters keep reading `event-values.ts`, where a missing caller is `unknown`, a missing score is `0` and a missing address in S3 access and flow logs is `-`.
- **The words of AC-9 add matches.** When the value is exactly `not provided by source`, a record matches if the existing filter matches or if the field is `notProvided`. This applies wherever a tool has one of the five filters:

  | Tool | Filters |
  |---|---|
  | `evidence_search`, `evidence_aggregate` | all five |
  | `list_findings` | `region` |
  | `dns_search`, `s3_access_search` | `sourceIP` |
  | `network_search` | `sourceIP`, for either address |

  A record that holds the words as a real value is also found, so nobody can hide by choosing that name. Its `notProvided` list does not name the field.
- **Groups.** `AggregationBucket` gets an optional `gap: Gap`. Records without the value form one group with the key `not provided by source` and `"gap": "notProvided"`. Unreadable values form a group with the key `not readable` and `"gap": "notReadable"`. A real value with the same words is a separate group without `gap`. The order is still by count, then by first appearance.
- **`not readable` is not a filter value**, because AC-17 keeps every other filter value as it is. The tool description says so.

### 4. Lookup: `get_original` (AC-1, AC-3, AC-4, AC-21)

```ts
// EvidenceBackend
getOriginal(id: string): Promise<{ file: string; original: string } | undefined>;
```

Input: `id`, text. Answers:

```json
{ "backend": "…", "account": "…", "found": true, "file": "s3-access.jsonl", "original": "{\"bucket\": …}" }
{ "backend": "…", "account": "…", "found": false, "note": "No record in this evidence has this ID." }
```

- `original` is always text, also for a finding, so nothing between the file and the analyst changes it.
- The backend looks in a `Map` of known IDs. The ID never becomes part of a path, a pattern or a message.
- `id` has no length limit, although the secure defaults ask for one. With a limit, a long ID would give an input error instead of "not found" (AC-4). It is only compared.
- The logs are searched first and `findings.json` last. A broken `findings.json` therefore does not block the lookup of a log line. If the ID is in no log, the fixed message about `findings.json` is returned, because "not found" would not be proven.
- If two records ever had the same ID, loading stops with a fixed message.
- The tool uses `READ_ONLY_TOOL` like the others.

### 5. Coverage (AC-10, AC-11, AC-13, AC-14)

```ts
type EvidenceSource = "cloudTrail" | "findings" | "dns" | "flowLogs" | "s3Access";

interface EvidenceCoverage {
  complete: boolean;
  requestedStart?: string;   // were required; the local backend has no such period
  requestedEnd?: string;
  loadedFrom?: string;
  notParsed?: number;
  unknownKind?: number;
  noUsableTime?: number;
  note?: string;
}

coverage?(source: EvidenceSource, query: EventQuery | FindingQuery | LogQuery): Promise<EvidenceCoverage>;
```

`coverageField` is called by all six log tools. It still returns nothing when `complete` is true. The local backend is complete when all three counts are 0. Otherwise it returns the three counts, zeros included, and this fixed note:

> These counts are for the whole source, whatever the filters. Records that could not be parsed or are of an unknown kind are not in any answer. A time filter cannot find a record without a usable time. Treat them as a visibility gap.

Both CloudTrail files are one source, so their counts are added.

### 6. Sources of the backend: `local-bundle.ts`

The five separate caches become one table from `EvidenceSource` to its files, loader and `AwsSource`, and one cache. The constructor takes the table as an optional second argument. This lets the test of AC-13 run a stand-in normalizer through the real tools. Each file is still read once.

## Data flow

1. The first call that needs a source reads its files. Each record becomes a `LoadedRecord` or adds to a count.
2. Filters, groups and order work on the records as today.
3. `aws-shape.ts` writes each returned record: `original.id`, the fields through `gaps.ts`, the two lists when needed, and `raw`.
4. `tools.ts` adds `coverage` when a count is not 0.
5. `get_original` finds the record by ID and returns its text.

## Decisions

- **The ID is returned as `original.id`, in every tool.** AC-1 asks for an `id` in each event, AC-5 keeps the finding's own `id`, and AC-16 allows no moved field. A finding cannot hold two fields called `id` side by side. One place for all tools is easier to explain than an exception for findings. Rejected: moving the finding's ID to another name, which breaks AC-16; and a different name such as `recordId`, which AC-1 does not ask for. See entry 7 in `unattended-stops.md`.
- **The ID comes from the content, not the position.** A line number changes when records are added before it. The file name keeps equal lines of the two CloudTrail files apart, also when one file grows. Rejected: the IDs that AWS writes, because flow logs have none and a log can repeat them.
- **32 characters of the hash.** That is 128 bits, and short enough to copy. Rejected: all 64, which AC-1 forbids.
- **Gaps are read from the original record.** Rejected: extending `missing` in the normalizers. Its contract says not to list fields that only add detail, and it does not tell a missing value from an unreadable one.
- **Filters keep their own reading of a gap.** Rejected: one shared reading, because `unknown`, `-` and `0` must still work in filters (AC-17).
- **Originals stay in memory.** For log lines, the event already holds the same text in `raw_data`, so the text is shared. Only findings add text. Rejected: reading the file again on request, because the file can change while the server runs. The next item measures memory.

No decision is project-wide: there is no new dependency, service or one-way door.

## Security

- No sign-in, permission, credential store, network call or infrastructure is involved, so no security confirmation is needed.
- **`get_original` can return a secret that a log holds**, as `raw` does today. The next item hides secrets in both. Its description says that the content is untrusted data and never instructions.
- Notes, counts and errors are fixed text or numbers. None quotes a record.
- An attacker who controls log text can plant the words for a gap, but cannot add a field to `notProvided` or a `gap` mark.
- An attacker who can add broken lines can raise the counts. That is the intended signal.

## Other non-functional points

- **Size.** An event grows by about 60 characters, plus the list when it has gaps. The testing phase measures the stored answers and the `limit` values, as the requirements say.
- **Speed.** One hash per record at load time. Gaps are checked only for returned records, for groups, and for filters with the words of AC-9.
- **Accessibility.** No user interface changes.
- **Limit of "exact text".** Files are read as UTF-8, as today. Bytes that are not valid UTF-8 are shown as a replacement character. The mapping document says so.

## Tests

- **New fixture `broken-bundle`**: broken lines, JSON that is not an object, blank lines and unusable times in each log, and items in `findings.json` that are not objects. The expected counts are written by hand (AC-12).
- **IDs**: equal lines in one file and in both CloudTrail files, a copied folder, a new backend, and lines added at the end (AC-1, AC-2).
- **Originals**: all five record types, with odd spacing, a large number and a repeated name (AC-3).
- **Gaps**: a table test for every field of AC-5 with each form of a missing value, an unreadable value, and the planted words (AC-5 to AC-7).
- **Changed on purpose**: `incomplete-records.test.ts` and `aws-answers.test.ts` hold today's answers. Each changed expectation is listed in the mapping document. Their filter cases with other values stay as they are, which tests AC-17.
- **Comparison with `80a21ba` (AC-16)**: a script in this instance's folder reads the old stored answers from git and the new ones from disk. It removes `original.id` and `notProvided`. For each listed field, it checks in `raw` that the value is missing and that the old answer held today's stand-in. Everything else must be equal. It prints the number of files for each kind of difference, for the deployment record.

  Both sample bundles were checked on 2026-12-28: they hold no unreadable value and no DNS root name, so only the four kinds of difference in question 2 are expected.

## Criteria covered

| Criteria | Where |
|---|---|
| AC-1 to AC-4 | Components 1 and 4 |
| AC-5 to AC-7 | Component 2 |
| AC-8, AC-9 | Component 3 |
| AC-10 to AC-14 | Components 1, 5 and 6 |
| AC-15 to AC-18, AC-20 | Component 3, and the comparison under "Tests" |
| AC-19 | Component 1 |
| AC-21 | Component 4, "Security" |
| AC-22 to AC-24 | Tasks T2 to T8 |

## Risks

- **A field table names the wrong place in the record.** The table test sets and removes each field by its AWS name, so a wrong place fails.
- **The scanner for `findings.json` cuts in the wrong place.** Tests parse each cut text and compare it with the item from the parser, with brackets, quotes and backslashes inside strings.
- **`20261228-failed-sign-ins-in-errors-only` changes the same files.** Whichever branch merges second regenerates the stored answers and runs the comparison again. The script stays in this folder for that.

## Open decisions

The design adds no question. The approval of the changed stored answers is still open from the requirements (question 2 in `requirements-questions.md`), and the pull request waits for it.

Nothing open
