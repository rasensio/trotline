# Design: describe bundles with a manifest and accept OCSF files

Built against `requirements.md` (AC-1 to AC-26). Source read at `3db82cb`.

The change has five parts:

1. **A frozen copy of today's answers comes first**, for all three bundles, so that every later step is compared with the time before the change.
2. **One new file reads the manifest** and checks every path. The backend gets a list of files with their source and scope, whether they come from the manifest or from the fixed names.
3. **Loading stops being tied to AWS.** The part that reads records moves out of `aws-records.ts`, and each source says which kinds of event it holds.
4. **`ocsf` is a source like the others**, which holds all kinds. Its events pass a type check in place of a normalizer for a product.
5. **`list_sources`, the start script and the documents** say what the manifest changes.

No service, store, package or connection is added and no boundary moves, so there is no diagram. There is no sign-in, credential or infrastructure, so no security confirmation is needed. The manifest is a new input from outside: section 1 treats it as untrusted.

## Existing code this builds on

| Need | Existing code | What happens to it |
|---|---|---|
| Fixed file names, one entry for each source | `SOURCES`, `tools/src/backends/local-bundle.ts` | Moves to `backends/sources.ts` and gets the kinds of event of each source |
| Reading lines in parts, IDs, counts, gaps | `loadLines()`, `loadList()`, `loadRecords()`, `StoredRecord`, `tools/src/backends/aws-records.ts` | Moves to `backends/records.ts`. The five AWS definitions stay |
| A scope from the caller, used when the record names none | `SourceContext`, `normalizeRecord()`, `tools/src/normalizer.ts` | Used as it is. The loader passes the scope of the file in place of `unknown` |
| Present, absent or not readable | `presenceOf()`, `local-bundle.ts` | Reused for the files of the manifest |
| Reasons that are safe to show | `EvidenceError`, `FileError`, `reasonOf()`, `load-errors.ts` | Reused |
| Which source has which filters | `SEARCHED`, `selectClasses()`, `searched-sources.ts` | The filters are listed by kind of event, not by source |
| What filters compare | `CloudTrailValues`, `S3Values`, `DnsValues`, `FlowValues`, `FindingValues`, `filter-values.ts` | Reused for OCSF events, so all filters work the same |
| Gaps | `readField()`, `withGaps()`, `gaps.ts`; `notShownBy()`, `not-shown.ts` | Reused with tables of OCSF paths |
| The list of source names | `SCOPED_SOURCES`, `tools/src/types.ts` | Gets `ocsf`. The manifest and `SEC_ACCEPT_UNKNOWN_SCOPE` both read it |
| Wrong settings stop the start | `buildBackendFromEnv()`, `config.ts`; `main()`, `index.ts` | Used as it is: an error of the backend's constructor takes the same way |
| Start without a client, to show a wrong setting | `adapters/claude-code/start.sh` | Also runs when the bundle has a manifest |
| What the server may import | `APPROVED`, `tools/src/__tests__/read-only-code.ts` | Gets `statSync`, `readlinkSync` and the path helpers that section 1 needs. All only read |

No existing code reads a file list, checks that a path stays in a folder, or takes OCSF events from a file. Those parts are new.

## 1. The manifest (AC-1, AC-2, AC-4, AC-5, AC-6, AC-7)

`tools/src/bundle-manifest.ts` is **new** and names no vendor.

```json
{
  "version": 1,
  "files": [
    { "path": "aws/trail.jsonl", "source": "cloudTrail", "scope": { "type": "account", "id": "111122223333" } },
    { "path": "sso/events.jsonl", "source": "ocsf", "scope": { "type": "tenant", "id": "example-org" } },
    { "path": "aws/s3.jsonl", "source": "s3Access", "scope": "unknown" }
  ]
}
```

```ts
export const MANIFEST_FILE = "bundle-manifest.json";

export interface ManifestFile { path: string; source: ScopedSource; scope: EvidenceScope }

/** Undefined when the folder has no manifest. Throws an EvidenceError when it is wrong. */
export function readManifest(bundleRoot: string): ManifestFile[] | undefined;

/** Where a listed file really is, or would be. Throws when that is outside the folder. */
export function placeInside(bundleRoot: string, path: string): string;
```

The constructor of `LocalBundleBackend` calls `readManifest()`. So no caller can use the fixed names by mistake while a manifest is there.

### What is checked, in this order

1. `lstat` finds the manifest. Only `ENOENT` means that there is none. Anything else that goes wrong stops the start.
2. It is a regular file inside the folder, and at most 1 MiB. The size is read before the content.
3. It is a JSON object, and no name is written twice in one object (`repeatedIn()` in `not-shown.ts`, which gets exported). `JSON.parse` would keep only the last one.
4. `version` is the number `1`. This comes before the other fields, so that a later format gets the right message.
5. There are no other fields than those above, at any level, and none is missing.
6. `files` has 1 to 500 entries.
7. `path` is text of 1 to 255 characters with `/` between folders. It does not start with `/`, and has no `..`, no backslash, no control character, and no empty or `.` part. So each file has one spelling.
8. `source` is one of `SCOPED_SOURCES`, in exactly that spelling.
9. `scope` is `"unknown"`, or a type of `SCOPE_TYPES` and an ID of 1 to 256 characters without blanks at its ends.
10. The path stays inside the folder: see below.
11. No two entries are the same file. Files that are there are compared by device and inode, which also finds a link to a listed file, and another letter case on a disk that ignores case. Others are compared by path.

A message has the form `bundle-manifest.json, files[2] ("sso/events.jsonl"): the source must be one of …`. The path is quoted as JSON, and only when it passed check 7. No message holds the folder.

### Staying inside the folder

`placeInside()` resolves the path with `realpathSync` and compares it with the resolved folder and a separator. For a file that is not there, it resolves the nearest folder that exists, and follows a link to nothing with `readlinkSync`, at most 40 times. So a link that leads outside is refused also when its target is missing, and a link to a missing file inside is an absent file.

It runs twice: for every entry at the start, and again just before a file is opened, which uses the resolved path. A link that changed in between makes the source fail, and is not read. A person who can change the folder between these two steps can also change the evidence, so nothing more is done about it.

When the place cannot be resolved for another reason, such as a folder without permission, nothing can be read from it. The start goes on, and the source is `failed`.

Before opening a listed file, `statSync` checks that it is a regular file. A named pipe would block the server.

### Files that are missing or not listed

- A listed file that is not there is in `absentFiles` of its source, with its path from the manifest (AC-6).
- With a manifest, each fixed name that is there and is not one of the listed files is in `notListedFiles` of the source that it belongs to, also when that source is `absent` (AC-7).

## 2. Files, scopes and IDs (AC-2, AC-8 to AC-11, AC-18)

The backend works from one list for each source, whatever it comes from:

```ts
interface BundleFile { name: string; scope: EvidenceScope; fromManifest: boolean }
```

Without a manifest it holds the fixed names with the scope `unknown`, so nothing changes. `name` is the path in the manifest. It is part of the ID of a record and is returned as `file`. For a fixed name it is the same text as today, so IDs stay the same. Two files with one name in different folders get different IDs, which the name without the folder would not give.

- **Scope.** The loader gives the scope of the file to `normalizeRecord()`, which already prefers the one of the record. `StoredRecord.open()` gives the same scope again. Records of the snapshot get the scope of their file in `queryState()` and `scopes()`.
- **No other effect.** The policy in `scope-policy.ts` does not know about the manifest. A scope from it is compared like any other.
- **Several files of one source.** `load()` already joins files. When a source has more than one file, its records are put in order of time, as for `cloudTrail` today. The snapshot can have several files too: its records are listed together, and `missingTypes` names the types that none of them has.
- **`list_sources`** gets `scopeFromManifest` in an entry: the files for which the manifest states a known scope. It is left out when there are none.

## 3. Sources and kinds of event (AC-13, AC-23, AC-24)

Today a source has one kind of event, so the filters are listed by source. An OCSF file has all kinds. `searched-sources.ts` therefore gets one table by **kind**:

| Kind | Classes of event | Filters that it lacks | Values that filters read | Own tool |
|---|---|---|---|---|
| `calls` | sign-in, api-activity, user-change, role-change | None | `CloudTrailValues` | None |
| `dataAccess` | data-access | `service`, `region` | `S3Values` | `data_access_search` |
| `dnsLookups` | dns-lookup | `actor`, `operation`, `service`, `mutatingOnly`, `errorsOnly` | `DnsValues` | `dns_search` |
| `connections` | network-connection | As `dnsLookups`, and `region` | `FlowValues` | `network_search` |
| `findings` | None: they are not in `evidence_search` | Does not apply | `FindingValues` | `list_findings` |

These are the filters of today. `backends/sources.ts` is **new** and is the one place where a source is registered:

```ts
interface SourceEntry {
  /** Empty for a source that only a manifest can name. */
  fixedFiles: string[];
  load: typeof loadLines | typeof loadList;
  format: SourceFormat;
}

interface SourceFormat {
  normalizer: Normalizer;
  /** Runs before the normalizer. It can throw an EvidenceError, which refuses the file. */
  check?(raw: Fields): "usable" | "notParsed";
  kinds: readonly Kind[];
  /** The kind, with the values that its filters read. */
  valuesOf(record: LoadedRecord, once: Once): KindValues;
  gapFieldsOf(record: LoadedRecord): Record<string, ReturnedField>;
  withStandInTime(raw: Fields): Fields;
  timeTextOf(raw: Fields): string;
  /** Writes a record as the answer of a tool shows it. */
  shapes: Partial<Shapes>;
}
```

`KindValues` is a union with the kind as its mark, so the compiler checks which values a filter gets. The type of `SOURCES` needs an entry for every name in `SCOPED_SOURCES` but the snapshot. A later source adds its files, its name and its entry, and no tool changes.

**Which sources a tool searches.** A new method of the backend says it, and reads no evidence:

```ts
/** The sources that can hold this kind, in a fixed order. */
sourcesOf(kind: Exclude<Kind, "calls">): EvidenceSource[];
```

A source with fixed names is always among them. One without is there only when the manifest lists a file of it. `selectClasses()` follows the same rule, and names a class that is left out once, also when two sources hold it. So without a manifest every answer is as before, except for the new entry in `list_sources`.

**Answers from several sources.** When `list_findings`, `dns_search`, `network_search` or `data_access_search` covers more than one source:

- each record has its `source`, and the status of its scope is that of its own source;
- `searched` names the sources with their number of records, and `coverage` is a list, both as in `evidence_search`;
- logs are in order of time, and findings in order of level and score.

With one source these answers keep their form of today. The cursor covers all sources that the tool searched. The order of sources for events of the same moment is as today, with `ocsf` last.

## 4. OCSF files (AC-12 to AC-19, AC-25)

Two files are **new** and name no vendor.

### `tools/src/ocsf/events.ts`: from a line to an event

It implements `Normalizer`, and `check()` for the version:

| In the line | Result |
|---|---|
| Not a JSON object | `notParsed`, as for every source |
| `metadata.version` is absent, null or empty, or `metadata` is not an object | `notParsed` |
| `metadata.version` is `1.10.0` | Used |
| It is anything else, also a number | The whole file is refused |
| `class_uid` is not one of the eight numbers | `unknownKind` |
| `time` is not a whole number that a date can hold | `noUsableTime`. The existing way with a stand-in time gives its other fields |

The version is checked before the class, so an event of an unknown class can refuse the file too.

The message is `"sso/events.jsonl": an event has OCSF version 1.1.0. Only version 1.10.0 can be loaded.` The version is shown only when all of it has the form `1.2.3`, with at most three digits in each part, and optionally `-dev` or `-rc.1`. Otherwise the message says: `an event has an OCSF version that cannot be read`.

**Wrong types (AC-17).** The normalizer copies only the fields that the tools read, and only when each has the right type. So the code after it never meets a list where it expects a text. `readField()` looks at the original line: a field that is there but was not copied is `not readable`, and one that is not there is `not provided by source`. This is the rule of the other sources. The number 0 (Unknown) in `activity_id` and `action_id` counts as not provided. `ReturnedField` gets an optional `isGap` for this.

**Scope of a record (AC-9).** The first of these that the event has:

1. `cloud.account.uid`: a `project` when `cloud.account.type_id` is 11, a `subscription` when it is 13, and an `account` otherwise.
2. `cloud.project_uid`: a `project`.
3. `metadata.tenant_uid`: a `tenant`.

When the first place that is there cannot be read, such as a list, the scope is `unknown`, and not that of the manifest. A number counts as an ID here. Otherwise an account written as a number would get the scope of the manifest, and could look like part of the case.

The server does not check events against the schema. A test does this for the events in the test bundle, with the validator that only tests load.

### `tools/src/backends/ocsf-shape.ts`: from an event to an answer

One table of fields for each kind, in the form of `gaps.ts`, with the returned names of today:

| Returned field | OCSF path. The first that is there counts |
|---|---|
| `eventTime`, `queryTimestamp`, `start`, `time` | `time`, written as ISO 8601 |
| `operation` | `api.operation`, `metadata.event_code` |
| `service` | `api.service.name`, and for a sign-in also `service.name` |
| `actor`, `requester` | Of `user` for a sign-in, else of `actor.user`: `name`, `email_addr`, `uid`, `uid_alt`. Then `actor.iam_role.name` and `.uid` |
| `sourceIP`, `srcAddr`, `remoteIp` | `src_endpoint.ip`, `.svc_name`, `.name`, `.hostname` |
| `region` | `cloud.region` |
| `userAgent` | `http_request.user_agent` |
| `eventCategory` | `category_name` |
| `readOnly` | `activity_id`. True for Read and List of an API call, and for Read, Query and List of data. Not readable for Other |
| `accessKeyId` | `credential_uid` of the same user |
| `recipientAccountId` | `cloud.account.uid` |
| `errorCode` | `status_code` of an event that failed, else null |
| `signInResult` | `status_id`, for class 3002 except a logoff |
| `bucket`, `key` | `databucket.name`; `databucket.file.path`, `databucket.file.name` |
| `httpStatus`, `bytesSent` | `http_response.code`, `http_response.body_length` |
| `queryName`, `queryType`, `srcInstance` | `query.hostname`, `query.type`, `src_endpoint.instance_uid` |
| `rcode` | `rcode_id` with the names that the DNS answers use today, else `rcode` |
| `dstAddr`, `srcPort`, `dstPort` | `dst_endpoint.ip`, `.svc_name`, `.name`, `.hostname`; `src_endpoint.port`; `dst_endpoint.port` |
| `end`, `logStatus` | `end_time`, `status_code` |
| `interfaceId` | `device.interface_uid`, `src_endpoint.interface_uid` |
| `protocol` | `connection_info.protocol_num`, `.protocol_name` |
| `packets`, `bytes` | `traffic.packets`, `traffic.bytes` |
| `action` | `action_id`: 1 is `ACCEPT` and 2 is `REJECT`, so the filter works. Else the text in `action` |
| `id`, `type`, `title`, `description` | `finding_info.uid`, the first of `.types`, `.title`, `.desc` |
| `severity`, `vendorScore` | `severity_id`, `risk_score` |
| `resource` | `type` of the first of `resources` |
| `createdAt` | `finding_info.created_time`, `time` |

- **Failed** (`errorsOnly`) means `status_id` 2, or no status and an `http_response.code` of 400 or more.
- **`actor` as a filter** compares every name and ID in the row above, not only the one shown. So one search finds a person by name or by ID. `notShown` names the field that holds the others.
- `notShownBy()` gets a list of the top-level names that OCSF defines for the eight classes.

A test checks every path in this table against the schema copy, for each class that uses it. In this session a script checked most of them, and all exist.

### A refused file does not stop the other sources

Today a source that cannot be loaded makes every tool that needs it fail. `ocsf` is in every search, so one refused file would leave the analyst with nothing. For a source that only a manifest can name:

- the file gives no record, and the other files and sources still answer;
- `list_sources` says `failed` with the reason (AC-14);
- `coverage` in every answer that searched the source has `notLoaded` with the reason, and `complete` is false. So an empty answer never looks like a quiet log.

The descriptions of the tools and the prompt explain `notLoaded`. The same way is used when such a file cannot be opened. AWS sources fail as they do today.

## 5. Start script and documents (AC-3, AC-19 to AC-22)

- **`start.sh`** accepts a bundle with `bundle-manifest.json`, also when that is a link, or with `cloudtrail-mgmt.jsonl`. With neither, it names both. The check that starts the server once without a client also runs when there is a manifest, so its message appears before Claude Code starts. The server loads evidence only when a tool asks for it, so this check stays fast.
- **`docs/bundle-manifest.md`** is **new**: the fields, the source names and their formats, an example, what is refused, what is reported as a gap, and the table of OCSF paths above. A test takes the example out of the document and loads it. Another compares the source names with `SCOPED_SOURCES`, and the paths with the tables in the code.
- **`README.md`**, `docs/ARCHITECTURE.md`, `workflow/README.md` and `workflow/system-prompt.md` name the manifest and the source `ocsf`. The prompt explains `notLoaded`, `notListedFiles`, `scopeFromManifest` and the list form of `coverage`, and is generated again.
- **The guidance for AWS** in `guidance.ts` names its sources one by one, so `ocsf` does not call it up.
- **Test bundle:** `tools/src/__tests__/fixtures/mixed-bundle/` with a CloudTrail file and an OCSF file in subfolders. All identifiers are fictional.

## Data flow

1. Start: `buildBackendFromEnv()` makes the backend, which reads and checks the manifest. A mistake ends the process with a message on stderr. No evidence is read.
2. First tool call: the files of the sources that it needs are resolved again, opened, and read in parts. Each line goes through `check()` and the normalizer with the scope of its file. The text and the filter values are kept.
3. Search: `selectClasses()` or `sourcesOf()` gives the sources. The filters of each kind run, and the matches of all sources are put in order and cut.
4. Answer: the shape of the source writes each event. `tools.ts` adds the scope status and `coverage`, hides secrets and adds the untrusted mark, as today.

## Decisions

| Decision | Why | Alternatives |
|---|---|---|
| Older and newer OCSF versions are refused | Decided in `roadmap-item.md`, `## Decisions`, and AC-14 | None |
| The backend reads the manifest in its constructor | No caller can forget it | In `config.ts`: tests and the benchmark make a backend without it |
| `name` in the ID is the path in the manifest | Two folders can hold a file with the same name | The name alone: two records could get one ID, which stops the server |
| `ocsf` appears in answers only when the manifest lists it | AC-23 | Always: `searched` would change in every stored answer |
| A refused OCSF file is reported in `coverage`, and the other sources answer | AC-14 keeps the other sources usable, and nothing is hidden | Every tool fails: safe, but the case stops until the file is removed |
| Filters are listed by kind of event | A source can hold several kinds, and the next source needs no change in the tools | A second table only for `ocsf`: the next source would need a third |
| OCSF events are copied field by field with a type check | AC-17, and the existing rule for gaps then works | A check at every reader: one that is forgotten makes a search fail |
| `actor` shows the name first | An analyst follows a person by name from one product to another | The ID first, as for AWS, where it holds the name |
| Unknown fields in the manifest are refused | AC-4. A misspelled `scope` would otherwise be lost | Ignore them |

Three of them are in the decision register: `manifest-read-by-backend`, `sources-by-kind-of-event` and `bundle-manifest-refused-file`. There is no new package or service, and the version field lets the format change later.

## Non-functional requirements

- **Security.** Section 1 covers paths, links, sizes and messages. The scope of a record always wins, and the manifest cannot declare a scope for the case. Text from the manifest reaches an answer only as a path or an ID, and leaves through the same exit that hides secrets.
- **Performance.** Without a manifest, the only new work is one `lstat`, and one comparison of the kind for each record. The benchmark is run again with 500,000 events in the fixed files, and once with an OCSF file of the same size. The second is recorded and has no limit in the requirements.
- **Memory.** An OCSF event keeps the same few values as other events. The copy is not kept.
- **Accessibility.** There is no user interface. The document uses headings, tables with header rows and plain text.
- **Dependencies.** None.

## Risks

| Risk | What is done |
|---|---|
| Moving the loader changes an answer for AWS | T1 freezes the answers of all three bundles before any change, and every task compares them |
| A path check has a hole | One function does it, with tests for absolute paths, `..`, links to files and folders, links to nothing, chains of links, a loop, and a link that changes after the start |
| An OCSF field is read from the wrong path | A test compares each path with the schema copy, and the events of the test bundle are checked with the validator |
| An OCSF file writes seconds in `time` | The events appear in 1970, and `timeRange` in `list_sources` shows it. The document says that `time` is in milliseconds |
| The word `CloudTrailValues` for values of any product misleads | The five types get the names of their kinds when they move |

## Criteria and sections

| Criteria | Section |
|---|---|
| AC-1, AC-2, AC-4 to AC-7 | 1 and 2 |
| AC-3, AC-19 to AC-22 | 5 |
| AC-8 to AC-11 | 2 and 4 |
| AC-12 to AC-18 | 3 and 4 |
| AC-23, AC-24, AC-26 | 3, and T1 |
| AC-25 | 4 |

Nothing open
