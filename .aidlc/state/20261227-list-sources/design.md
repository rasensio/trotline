# Design: list the available evidence and its gaps

Built against `requirements.md` (AC-1 to AC-22). Source read at `55e1f0e`.

The change has four parts:

1. **Gaps are counted while a file is loaded**, because opening 500,000 records again would take seconds.
2. **The backend describes each source**: what it found, what it could not read, and what it does not know.
3. **The tool `list_sources` turns each description into an entry**, and alone decides between "available" and "empty".
4. **Prompts, documents and the benchmark** name the tool.

No service, store, package or connection is added and no boundary moves, so there is no diagram. There is no new sign-in, credential or infrastructure, so no security confirmation is needed.

## Existing code this builds on

| Need | Existing code | What happens to it |
|---|---|---|
| Register a tool | `registerTool()` in `tools/src/tools.ts` | Used as it is. It makes the schema strict, and hides secrets |
| The six sources and their order | `SCOPED_SOURCES`, `tools/src/types.ts` | Used as it is |
| Scopes with their status | `scopesField()`, `tools/src/tools.ts` | Split in two, so that one source can have its own list. Its answers stay the same |
| Records, unusable counts, scopes | `load()`, `tools/src/backends/local-bundle.ts`; `loadRecords()`, `tools/src/backends/aws-records.ts` | Extended |
| Which values an event lacks | `readField()` and the field tables, `tools/src/backends/gaps.ts` | Reused, so the counts follow the same rule as `notProvided` and `notReadable` |
| Snapshot | `loadState()`, `itemsOf()` and `KIND_OF`, `local-bundle.ts` | Extended |
| Whether a file is there | `existsSync()` in `loadLines()`, `loadList()` and `loadState()` | Kept for the other tools. It cannot tell a missing file from one that cannot be opened, so `list_sources` has a check of its own |

No existing code gives a time range, keeps "absent" apart from "empty", or can say "not known". Those parts are new.

Checked with a temporary test in this session, which was then removed:

- The times, numbers, scopes and missing fields of the logs and the findings in the requirements are right for both bundles.
- A tool with an empty strict schema answers when `arguments` is `{}` or left out, and refuses any argument by name.

## 1. Counting gaps at loading (AC-6, AC-19)

`AwsSource` gets the table of fields whose gaps count:

| Source | Table in `gaps.ts` | Names as in |
|---|---|---|
| `cloudTrail` | `CLOUDTRAIL_FIELDS` | `evidence_search` |
| `s3Access` | `DATA_ACCESS_FIELDS` | `evidence_search` |
| `dns` | `DNS_LOOKUP_FIELDS` | `evidence_search` |
| `flowLogs` | `CONNECTION_FIELDS` | `evidence_search` |
| `findings` | `FINDING_FIELDS` | `list_findings` |

`loadRecords()` calls `readField()` for each field of each record that it keeps, and adds to a counter. `LoadedFile` gets the result:

```ts
/** How many events lack a field. Only fields that at least one event lacks, in the order of the table. */
export interface MissingField { field: string; notProvided: number; notReadable: number }

interface LoadedFile<V> { /* as today */ missingFields: MissingField[] }
```

The counter holds numbers only, so memory does not grow with the events. `load()` in `local-bundle.ts` adds up the files of a source. A test compares the counts with the lists of every event that `evidence_search` and `list_findings` return, for both bundles, `broken-bundle` and `incomplete-bundle`.

## 2. What a backend says about a source (AC-4, AC-5, AC-9 to AC-14)

In `tools/src/types.ts`:

```ts
/** The backend cannot say. Never zero, and never an empty list. */
export const NOT_KNOWN = "not known";
export type Known<T> = T | typeof NOT_KNOWN;

export interface EventsDescribed {
  kind: "events";
  events: Known<number>;
  /** Milliseconds since 1970. Null when no event has a usable time. */
  timeRange: Known<{ from: number; to: number } | null>;
  unusable: Known<{ notParsed: number; unknownKind: number; noUsableTime: number }>;
  missingFields: Known<MissingField[]>;
}

export interface SnapshotDescribed {
  kind: "snapshot";
  records: Known<number>;
  /** Only the types that the snapshot has, also those with an empty list. */
  types: Known<{ type: ResourceType; records: number }[]>;
  /** Records under names that are none of the known types. No tool returns them. */
  unknownKind: Known<number>;
}

export type SourceDescription = { absentFiles?: string[] } & (
  | { state: "absent" }
  | { state: "failed"; reason: string }
  | { state: "read"; scopes: Known<ScopeCount[]>; content: EventsDescribed | SnapshotDescribed }
);

interface EvidenceBackend {
  /**
   * What the backend has of a source. A source that it does not have is `absent`. One that cannot
   * be loaded is `failed`: `reason` is fixed text, without a folder and without a quote.
   */
  describeSource(source: ScopedSource): Promise<SourceDescription>;
}
```

A backend never says "empty". The tool works it out (section 3), so a backend that does not know its size cannot be reported as empty by mistake (AC-13).

### In the local bundle

**Whether a file is there** is decided once, when the source is loaded, and kept with the records. Answers come from memory, so a file that is deleted later must not turn a source into "absent".

| `lstatSync(path)` | `existsSync(path)` | Result |
|---|---|---|
| fails with `ENOENT` | not asked | absent |
| fails in another way, such as `EACCES` for the folder | not asked | there, and cannot be opened |
| works | false, such as a link to nothing | there, and cannot be opened |
| works | true | there, and is loaded |

The other tools still treat the second and third case as no records (AC-21). Only `describeSource` reports them as failed.

**States of a source with files:**

| Files | State |
|---|---|
| all absent | `absent`, with all names in `absentFiles` |
| any cannot be opened or loaded | `failed` |
| at least one loaded, others absent | `read`, with the others in `absentFiles` |
| all loaded | `read`, without `absentFiles` |

**The reason** never passes on a message of Node.js, which holds the full path. Two small error classes in `tools/src/backends/load-errors.ts` (**new**) do this:

- `EvidenceError` is for the texts that this code writes itself, such as `findings.json is not a valid JSON list.` They name the file without its folder and quote nothing, so they can be the reason.
- `FileError` wraps any error of one file and knows its name. Its message is that of the original error, so the other tools answer as today. Its reason is the text of an `EvidenceError`, or else `<file> could not be opened or read (<code>).` The code is given only when it has the form of one, such as `EACCES`.

An error that is neither gives `The source could not be loaded.`

**The time range** is one pass over `record.time`, which is the time that the filters use: the start for a network connection. It is a loop, because `Math.min(...times)` fails with this many values.

**Scopes** come from `this.scopes(source)`, so they are the ones that the other tools count. Records of an unknown kind have a scope too, so the scopes can add up to more than the events.

### The snapshot (AC-7)

- A type is there when `account-state.json` has its key with a value other than null. An empty list means that the type was exported and has no records. So `sample-incident` lacks `credential`, `role` and `host`.
- The snapshot has **failed** when the file is not a JSON object, when a known key holds neither a list nor an object, or when an item in it is not an object. The reason names the key from `KIND_OF`, and never one from the file.
- Items under other keys are counted in `unknownKind`. Without this count, a snapshot with only such keys would look empty.

`inventory_search` does not change, also for a file that `list_sources` reports as failed.

## 3. The tool (AC-1 to AC-3, AC-15 to AC-18)

`tools/src/list-sources.ts` is **new**. It has the description of the tool, and `entryOf()`, which turns a description into an entry. `tools.ts` registers the tool with an empty schema and `READ_ONLY_TOOL`.

```json
{
  "backend": "local-bundle:evidence/sample-incident",
  "scopes": { "note": "No scopes are declared in the server configuration, ..." },
  "sources": [
    {
      "source": "s3Access",
      "state": "available",
      "events": 167,
      "timeRange": { "from": "2026-08-28T15:08:39.000Z", "to": "2026-08-28T15:30:14.000Z" },
      "notParsed": 0, "unknownKind": 0, "noUsableTime": 0,
      "missingFields": [
        { "field": "sourceIP", "notProvided": 135, "notReadable": 0 },
        { "field": "actor", "notProvided": 17, "notReadable": 0 },
        { "field": "userAgent", "notProvided": 135, "notReadable": 0 }
      ],
      "scopes": { "found": [{ "scope": "unknown", "scopeStatus": "blocked", "records": 167 }] }
    },
    {
      "source": "accountState",
      "state": "available",
      "records": 10,
      "timeRange": "does not apply",
      "unknownKind": 0,
      "types": [{ "type": "user", "records": 4 }, { "type": "data-store", "records": 6 }],
      "missingTypes": ["credential", "role", "host"],
      "scopes": { "found": [{ "scope": "unknown", "scopeStatus": "blocked", "records": 10 }] }
    }
  ]
}
```

The real answer has all six, in the order of `SCOPED_SOURCES`. With declared scopes, `scopes` at the top holds `declared` in place of `note`.

| State | When | What the entry has |
|---|---|---|
| `available` | `read`, and not empty | everything above |
| `empty` | `read`, and the number and all counts of unusable records are known and zero | the same, with zeros |
| `absent` | the backend says so | `absentFiles`, when it names any. No number |
| `failed` | the backend says so, or `describeSource` throws | `reason`, and `absentFiles` when there are any. No number |

The words that stand in place of a value:

| Field | No events | Nothing to report | Not known |
|---|---|---|---|
| `events`, `records`, the counts | `0` | | `not known` |
| `timeRange` | `no events` | `no usable time` | `not known` |
| `missingFields` | `no events` | `none` | `not known` |
| `missingTypes`, `types` | | `none` | `not known` |
| `scopes` | `{ "found": [] }` | | `not known` |

- **One source cannot hide the others.** Each call of `describeSource` is caught on its own. When it throws, the reason is `The source could not be described.`, because the message can hold anything.
- **A source that the backend cannot search is absent (AC-14).** `searchDnsQueries`, `searchFlowLogs` and `searchS3AccessLogs` are optional. When one is missing, the tool reports `absent` without asking, which agrees with `available: false` in the tool for that log.
- **Scopes (AC-3, AC-17):** `scopesField()` is split into the part about the declared scopes and `foundScopes(policy, entries, most)`. The other tools pass 20 as today, and `list_sources` passes 10 for each source. At most three statuses can occur in one source, and the largest scope of each comes first, so none is lost. The limits for long IDs stay, for each source. Estimated from these limits, six sources with 30 planted scopes give about 20,000 characters. The test measures it.

### The description (AC-16)

It is built from these sentences, and names no vendor:

> List every source of evidence with what it covers and what it lacks: each log, the findings and the snapshot of resources. Takes no argument. Read-only. `state` is `available`; `empty` (the files are there and hold no record); `absent` (the evidence does not have this source); or `failed` (it is there and could not be loaded, and `reason` says why). An absent, empty or failed source and a missing field are gaps, never proof that nothing happened. `absentFiles` names files that are not there, also when the source has others. `events` counts the records that the other tools can return. `notParsed` and `unknownKind` count records that are in no answer, and `noUsableTime` those that no time filter finds. `timeRange` goes from the earliest to the latest usable time. It does not prove that the source is complete between them. `missingFields` names each field that events lack, with the number of events where the source did not supply it and where it cannot be read. `missingTypes` names the types of resource that the snapshot does not have. `not known` means that the source cannot say, and is not zero. This tool does not judge whether the evidence is enough: the analyst decides that.

The shared texts about scopes and hidden secrets follow. The other nine descriptions do not change.

## 4. Data flow

```
file -> loadRecords(): records, unusable counts, scopes, missing fields  (once, kept in memory)
     -> describeSource(): adds presence, time range, reason
     -> entryOf(): adds state, status of each scope, words for what is absent or not known
     -> json(): hides secrets -> client
```

The first call loads every source. Later calls only read numbers from memory, and pass over the times.

## 5. Prompts, documents and stored results (AC-20, AC-21)

- **Prompts:** the preamble gets the name in its list. `workflow/system-prompt.md` gets an entry in its list of tools, and the name in the sentence of the guardrails that repeats this list. The rule in that sentence, to use only the listed tools, stays the same, and so does every step. Without the name, the sentence would forbid a tool that the list offers. See entry 9 in `unattended-stops.md`.
- **Documents:** those that AC-20 names. `docs/product/architecture.html` also counts nine tools twice, and gets ten.
- **Mapping document:** `ocsf-mapping.test.ts` needs a row for each returned field. This is why `missingFields` and `types` are lists with fixed names, and not objects with a name for each field.
- **Stored results:** two files are added, one for each bundle, because a test wants a query for every tool. The stored files of today do not change.
- **Tests that name or count all tools** get the new one: `neutral-tools`, `neutral-prompts`, `strict-arguments`, `original-records`, `scope-answers`, `hide-answers`, `offline`, `evidence-honesty-docs` and `reference-results`. The pattern for tool names in `neutral-prompts` does not know names that end in `_sources`, and gets that ending.
- **`hide-answers`** has a test where the backend fails, and each tool must pass on the error with its secrets hidden. `list_sources` gives failed entries instead, so it has its own check there: the answer holds nothing of the message.

## 6. Benchmark (AC-19)

`evaluation/large-bundle.ts` gets `list_sources` as one more search, with the sum of `events` over all sources as its count. The limits of 60 and 2 seconds are already checked there. The result goes into `docs/ARCHITECTURE.md`.

## Decisions

| Decision | Why | Rejected |
|---|---|---|
| Count gaps at loading | The answer needs every event, and the event of a record is not kept. | Count at the first call: it converts all records again, which takes seconds. |
| The backend describes, the tool names the state | One rule for "empty" holds for every backend, also a live one. | Let each backend say "empty": a source of unknown size could be called empty. |
| `describeSource` is required, not optional | A backend that forgets it does not compile. | Optional, as `coverage` is: the tool would have to guess what its absence means. |
| `lstatSync` for presence, only for the new tool | A file that cannot be opened is never called absent, and no other answer changes. | Change `loadLines()`: the other tools would then fail where they answer today, against AC-21. |
| Reasons come from an allowlist | A new kind of error cannot bring a path into an answer. | Cut the folder out of the message: this misses other forms of the path. |
| Lists with fixed names for missing fields and types | Every returned field can be documented and tested. | An object with a name for each field. |

None binds the whole project, so none goes to a decision register.

## Non-functional requirements

- **Security:** scope IDs are the only text from the evidence in an entry. They are limited in number and length, and pass through `json()`. Reasons and file names are texts of this code.
- **Performance:** loading reads about ten more fields for each record, five of which it reads already for groups. The benchmark measures it.
- **Accessibility:** two HTML documents change in their text and in one text label of a drawing.

## Risks

| Risk | What limits it |
|---|---|
| An absent source looks empty | Tests of the three states for a log, the findings and the snapshot, a broken link, a folder in place of a file, and a file without permission to read. The last one is skipped when the tests run as root |
| Loading becomes too slow | The benchmark fails above 60 seconds |
| Counts drift from the lists of the search tools | Both use `readField()` and the same tables, and a test compares them for every event |
| A description of the nine tools changes by accident | The list of tools, as a client gets it, is compared with that of `55e1f0e` during implementation |
| The spec in `.aidlc/specs/agent-instructions.md` still says nine tools | The spec delta in `requirements.md` does not cover it. The deployment phase must report it when it folds the delta |

## Acceptance criteria

| Criteria | Section |
|---|---|
| AC-1, AC-2, AC-3, AC-8, AC-15, AC-16, AC-17, AC-18 | 3 |
| AC-4, AC-5, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14 | 2 and 3 |
| AC-6 | 1 and 3 |
| AC-7 | 2, "The snapshot" |
| AC-19 | 1 and 6 |
| AC-20, AC-21 | 5 |
| AC-22 | No file under `evidence/` and no package changes |

## Open decisions

Nothing open
