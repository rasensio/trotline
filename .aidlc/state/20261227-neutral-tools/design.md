# Design: neutral tool names, filters and cross-class search

Built against `requirements.md` (AC-1 to AC-19 and AC-21 to AC-28). Section 7 was added on 2026-12-29 for amendment 1, which replaced AC-20 by AC-28. Sections 1 to 6 are built.

The change has five parts:

1. **A frozen copy of today's answers comes first**, so that every later step is compared with the time before the change.
2. **The tools refuse arguments that they do not know.** Today they drop them without a word.
3. **One table per source says how its records are searched.** `evidence_search` and `evidence_aggregate` run over all of them.
4. **Findings get a level, and the inventory gets neutral types**, each from one small table.
5. **Names and wording change** in the tools, the prompt, the tour and the documents, and tests keep the old ones out.

No service, store, package or connection is added and no boundary moves, so there is no diagram.

## Existing code this builds on

Read at `4af896f`.

| Need | Existing code | What happens to it |
|---|---|---|
| Register a tool | `registerTool()` inside `registerTools()`, `tools/src/tools.ts` | Extended: it makes the schema strict |
| Filters and groups | `matches()`, `searchEvents()` and `aggregateEvents()`, `tools/src/backends/local-bundle.ts` | Changed: they run over several sources |
| What filters read | `CloudTrailValues`, `S3Values`, `DnsValues`, `FlowValues`, `tools/src/backends/filter-values.ts` | Extended with the class, and with the values that a class lacks today |
| Class of a record | `class_uid`, set by the normalizers in `tools/src/aws/` | Read at loading. The normalizers do not change |
| Reading or changing | `readOnlyOf()`, `tools/src/backends/event-values.ts` | Extended to data access |
| Returned fields and their gaps | the field tables and `withGaps()`, `tools/src/backends/gaps.ts` | Reused: a field gets its new name in the table, so `notProvided` follows |
| Writing an answer | `tools/src/backends/aws-shape.ts` | Extended with the shapes for the shared list |
| OCSF level of a finding | `severityOf()`, `tools/src/aws/guardduty.ts` | Kept. It is already right for each limit in AC-19 |
| Score of a finding | `recordedScoreOf()`, `event-values.ts` | Kept, and returned as `vendorScore` |
| Resource snapshot | `itemsOf()` and `queryState()`, `local-bundle.ts` | `queryState()` takes a type and looks up the kind |
| Status of a scope | `statusOf(source, scope)`, `tools/src/scope-policy.ts` | Kept. It already takes the source |
| Order of files | `load()`, `local-bundle.ts`, sorts CloudTrail by the text of the time | Sorts by the moment |
| Stored answers | `evaluation/reference-queries.ts` and `reference-results.ts` | Queries are translated, and new ones added |

No existing code merges sources, names a level in words, or keeps answers from before a change. Those parts are new.

## 1. Answers from before the change (AC-21, AC-23)

`npm run reference:update` rewrites the stored results, so they cannot prove that nothing changed. The first task therefore freezes two files, made from the stored results and the tour at `4af896f`:

- `evaluation/before-neutral-names/answers.json`: for each of the 211 queries its old tool, old arguments, and the parts to compare: the IDs of the records in order, `count`, `total`, and the groups. About 160 KB.
- `evaluation/before-neutral-names/tour.txt`: what the tour prints with `--no-pause`.

A new test, `evaluation/__tests__/before-neutral-names.test.ts`, has one function `translate(tool, arguments)`. It runs each translated query and compares. In the first task `translate` changes nothing, so the test also proves that the frozen file is right. Each later task adds the names that it changes. No command writes these files again, and `evaluation/README.md` says so.

For `evidence_search` and `evidence_aggregate`, `translate` adds the four classes of CloudTrail. `minSeverity` 8 becomes `High`, and 5 becomes `Medium`.

The tour is run from the compiled code. The test compares all lines except those that show a query (`  > `). The severity column may differ: it shows the level and the score, such as `High (8)`.

## 2. Unknown arguments are refused (AC-1, AC-3)

Checked with the installed SDK (1.32.2) and zod (4.6.7): with the plain shapes used today, a call with `{ "principal": "x" }` to a tool without that filter **succeeds, and returns everything**. With `z.strictObject(...)` it fails with `Unrecognized key: "principal"`. A tool that does not exist gives `Tool ... not found`.

So `registerTool()` wraps each shape in `z.strictObject`. This is one place, so it holds for all nine tools. The schema that clients see gets `additionalProperties: false`.

## 3. One search across classes (AC-5 to AC-13)

### Classes and filters

`tools/src/event-classes.ts` is **new**, names no vendor and imports nothing:

```ts
export const EVENT_CLASSES = [
  "sign-in", "api-activity", "user-change", "role-change", "data-access", "dns-lookup", "network-connection",
] as const;
export type EventClass = (typeof EVENT_CLASSES)[number];
```

`classes` is `z.array(z.enum(EVENT_CLASSES)).min(1).optional()`. An unknown class is refused with the list of known ones (AC-7), and so is an empty list.

`EventQuery` becomes: `since`, `until`, `classes`, `operation`, `service`, `actor`, `sourceIP`, `region`, `mutatingOnly`, `errorsOnly`, `contains`, `limit`. `AggregationMode` becomes `operation`, `actor`, `sourceIP`, `region`, `service`.

### One table entry per source

`tools/src/backends/searched-sources.ts` is **new**. It takes over `matches()`:

```ts
/** What a class can be missing: a filter, or the field to group by. */
type Limited = "actor" | "operation" | "service" | "region" | "mutatingOnly" | "errorsOnly";

interface SearchedSource<V> {
  classes: readonly EventClass[];
  /** Which of these its classes have. The others leave the source out. */
  has: ReadonlySet<Limited>;
  classOf(values: V): EventClass;
  matches(record: StoredRecord<V>, query: EventQuery, window: TimeWindow): boolean;
  /** Undefined when the class does not have the field. */
  groupOf(values: V, mode: AggregationMode): Shown | undefined;
  toEvent(record: LoadedRecord): ActivityEvent;
}
```

| Source | Classes | `has` |
|---|---|---|
| `cloudTrail` | the first four | all |
| `s3Access` | `data-access` | `actor`, `operation`, `mutatingOnly`, `errorsOnly` |
| `dns` | `dns-lookup` | `region` |
| `flowLogs` | `network-connection` | none |

This is the table of AC-10. What each filter compares:

| Filter | CloudTrail | Data access | DNS lookups | Network connections |
|---|---|---|---|---|
| `actor` (part of the text, any letter case) | as `principal` today | requester | | |
| `operation` (exact) | as `eventName` today | operation, such as `REST.GET.OBJECT` | | |
| `sourceIP` (exact) | as today | remote address | address or instance, as in `dns_search` | either end, as in `network_search` |
| `region` (exact) | as today | | region | |
| `mutatingOnly` | as today | see below | | |
| `errorsOnly` | as today | as in `data_access_search` | | |
| `contains` | as today | actor, operation, user agent, address, bucket, key | name, address, instance | both addresses and the target port |

- `not provided by source` finds the records without the value in each class that has the filter.
- **`mutatingOnly` for data access (AC-11):** `readOnlyOf()` gives `true` for OCSF Read (1) and List (8), `false` for Write (5) and Delete (7), and `null` for Unknown (0) and Other (99). `null` is kept for both values, as today.
- `mutatingOnly: false` limits the answer, so it counts as used. `errorsOnly: false` and empty text do nothing today, so they do not.

`CloudTrailValues` gets `class`, read from `class_uid`: 3002, 3007, 3008 and 6003. `S3Values` gets the requester, the user agent, `readOnly` and its groups. `DnsValues` gets the region and its groups, and `FlowValues` its group. Texts go through `once()`, so repeated ones are kept in memory once.

### Which sources are searched

```ts
interface ClassSelection {
  /** In a fixed order: cloudTrail, s3Access, dns, flowLogs. */
  sources: EvidenceSource[];
  /** Classes that were asked for and left out, with what they do not have. */
  notSearched: { class: EventClass; lacks: string[] }[];
}

interface EvidenceBackend {
  /** Reads no evidence. */
  selectClasses(query: EventQuery, mode?: AggregationMode): ClassSelection;
  searchEvents(query: EventQuery): Promise<ActivityEvent[]>;
  aggregateEvents(
    mode: AggregationMode,
    query: EventQuery,
    statusOf: (source: EvidenceSource, scope: EvidenceScope) => ScopeStatus,
  ): Promise<AggregationBucket[]>;
  // the others: see sections 4 and 5
}
```

`searchEvents` and `aggregateEvents` use `selectClasses` themselves, so the answer and what it says about itself cannot differ. A source is loaded only when it is searched.

**Grouping by a field that a class does not have** leaves the class out too, and `lacks` names the field. A group `not provided by source` for all DNS lookups would say that the log has a gap, but a DNS log never names an actor.

### The answer

```json
{
  "backend": "local-bundle:evidence/demo-incident",
  "scopes": { "...": "as today, over all searched sources" },
  "searched": [{ "source": "cloudTrail", "records": 545 }, { "source": "s3Access", "records": 373 }],
  "notSearched": [
    { "class": "dns-lookup", "lacks": ["actor"] },
    { "class": "network-connection", "lacks": ["actor"] }
  ],
  "coverage": [{ "source": "s3Access", "complete": false, "notParsed": 1, "unknownKind": 0, "noUsableTime": 0, "note": "..." }],
  "count": 116,
  "events": []
}
```

- **`searched`** names every searched source, also one without a record (AC-12). `scopes.found` cannot show that, because it lists scopes that exist. `records` is the sum of the scope counts of the source, so nothing new is counted.
- **`notSearched`** is left out when it is empty.
- **`coverage`** is a list in these two tools, with one entry for each source that has unusable records, and is left out when none has. A sum would hide which log has the gap. The tools for one source keep the form of today.
- `scopesField()` already takes several sources, and always lists the largest entry of each status in each source.

Each event starts with `scope`, `scopeStatus`, `class`, `source` and `original`. Its status comes from its own source, so S3 records stay blocked (AC-12). Then:

| Class | Fields |
|---|---|
| The four of CloudTrail | `eventTime`, `service`, `operation`, `region`, `sourceIP`, `userAgent`, `eventCategory`, `readOnly`, `errorCode`, `actor`, `accessKeyId`, `recipientAccountId` |
| `data-access` | `eventTime`, `operation`, `sourceIP`, `actor`, `bucket`, `key`, `httpStatus`, `errorCode`, `bytesSent`, `userAgent` |
| `dns-lookup` | `eventTime`, `region`, `sourceIP`, `queryName`, `queryType`, `rcode`, `srcInstance` |
| `network-connection` | `eventTime`, `sourceIP`, `end`, `interfaceId`, `dstAddr`, `srcPort`, `dstPort`, `protocol`, `packets`, `bytes`, `action`, `logStatus` |

All end with `notProvided`, `notReadable` and `raw`, as today. A value that the class's own tool returns under another name, such as `remoteIp`, appears once, under the shared name (AC-8). So one event never holds the same value twice, and what the agent reads is what it can filter by. The tools for one class keep their field names, because AC-4 covers `evidence_search` only.

The field tables of these shapes in `gaps.ts` are made from the entries that exist, such as `actor: S3_FIELDS.requester`. So the rules for gaps are not written twice.

### Order (AC-9)

1. The records that match are collected source by source, in the fixed order.
2. They are sorted by `time`, in milliseconds since 1970. The sort is stable, so events of the same moment keep the order of the sources, and then of the files.
3. The result is cut to `limit`.

**Events without a usable time come first.** An event without a time stands there today too, and at the end a `limit` would cut these off unseen. The description says so.

Each source is nearly in order already, and the sort of Node.js is fast for that.

CloudTrail is sorted by moment at loading too, because the order of groups with equal counts depends on it. This changes only bundles in which times have an offset or cannot be read, and gets a row in the mapping document.

`dns_search`, `network_search` and `data_access_search` keep the order of the file, as today.

### Groups (AC-13)

`AggregationBucket` gets `sources?: Partial<Record<EvidenceSource, number>>`, present when a group has events of more than one source. Grouped by actor, `vendor.support` shows `"count": 116, "sources": { "cloudTrail": 76, "s3Access": 40 }`.

- Grouped by `sourceIP`, a network connection counts for the address that it comes from. The filter `sourceIP` finds either end, so it can find more connections than the group counts. The description says so.
- `outOfScope` and `blocked` use the status of each event in its own source. The small cache of statuses is kept for each source, because the text `unknown` is the same in all of them.
- `note` about groups that mix scopes compares the known scopes of all searched sources with `scopeKey`, so one account in two logs counts once.
- Both descriptions say that two logs can record the same action, that both records are returned, and that `sources` splits the count.

## 4. Neutral resource types (AC-14, AC-15)

`types.ts` gets `RESOURCE_TYPES = ["user", "credential", "role", "host", "data-store"]`, in place of `RESOURCE_KINDS`. The kinds move to the local backend, which is the only code that knows the keys of `account-state.json`:

```ts
const KIND_OF: Record<ResourceType, string> = {
  user: "iam-users", credential: "iam-access-keys", role: "iam-roles", host: "ec2-instances", "data-store": "s3-buckets",
};
```

`inventory_search` has the filters `type`, `selector` and `region`. The answer has `type` in place of the outer `kind`. Each record has `type`, and keeps `kind` with the name that the source uses. A test compares `KIND_OF` with the table in `docs/ocsf-aws-mapping.md`.

## 5. Severity (AC-16 to AC-19)

`tools/src/severity.ts` is **new**, and names no vendor:

```ts
/** The official OCSF names, by severity_id. */
export const SEVERITY_NAMES = { 0: "Unknown", 1: "Informational", 2: "Low", 3: "Medium", 4: "High", 5: "Critical", 6: "Fatal" } as const;
/** What minSeverity accepts, lowest first. */
export const SEVERITY_FILTER = ["Informational", "Low", "Medium", "High", "Critical", "Fatal"] as const;
```

A test compares the names with those in `third_party/ocsf/schema.json`. No normalizer gives Other (99). It would be shown as `Unknown`, because it has no place in the order.

| Finding | `severity` | `vendorScore` |
|---|---|---|
| Score 8 | `High` | `8` |
| No score | `Unknown` | `not provided by source`, and named in `notProvided` |
| A score that cannot be read | `Unknown` | `not readable`, and named in `notReadable` |
| Score 0.5 | `Unknown` | `0.5` |

- `FindingValues` gets `level`. The order is by `level` and then by `score`, both highest first. For GuardDuty the level never falls when the score rises, so this is the order of today.
- `minSeverity` keeps findings whose level is at least the one given. The answer has `unknownSeverityLeftOut` with the number of findings that match all other filters and have the level Unknown. It is left out at zero.
- `listFindings()` returns that number beside `total` and `findings`.
- "What `severity_id` says" in the mapping document gets the table of AC-19. A test reads the ranges from it and compares them with `severityOf()` at each limit.

## 6. Names and wording (AC-1, AC-2, AC-22, AC-28)

**Descriptions** say what a tool finds, such as "Search requests to stored files and objects". Three places need care:

- The example of a hidden secret becomes `[hidden: private key]`. The markers in answers do not change.
- The examples for `service` and for `event` in `catalog_lookup` name AWS services today. `service` says "as the results show it", and `event` gets the example `signin:ConsoleLogin`.
- `resourceType` keeps only `Instance` and `AccessKey` as examples, and says that the text is that of the source.

**The test of AC-2**, `tools/src/__tests__/neutral-tools.test.ts`, reads `listTools()` from a client. It looks at names, titles, descriptions, filter names, filter descriptions and every `enum` value, at any depth.

- Long names, such as CloudTrail and GuardDuty, are found anywhere, also when written with a blank or hyphen between their parts.
- Short names, and those that are part of common words, such as AWS, S3, IAM and Entra ("central"), are found as whole words. `awsRegion` and `s3_access` are first split into words.
- The test plants a name in a copy of the list, once in each of the six places, and expects to find it.

**The test of the names in AC-28** reads the system prompt, the preamble and the generated prompt. Every tool that they name must be registered. Each old tool, filter, field and kind is on a list of names that must not appear. `principal` is also a usual English word, so only its use as code (`` `principal` ``) and as a grouping mode is refused.

The prompt gets the new names, and one new sentence: a search by actor covers sign-ins, API calls and data access at once. Section 7 says what else changes in it.

**The tour** gives `classes` for its searches of CloudTrail. Otherwise the 40 file reads would be added to the "actions after the break-in", and the tour would report another number.

**The mapping document** gets one filter table for all seven classes, rows for the new fields, the two tables of AC-14 and AC-19, and a table "Answers that changed to neutral names" under "Where results would differ from today". `ocsf-mapping.test.ts` already fails on a missing or stale row.

## 7. What the prompt says about the two event tools (AC-28)

Read at `99d5cab`. Only prompt files and one test file change. The server, its answers and the descriptions of its tools stay as they are: the descriptions already state all five points of AC-28 (`CLASSES`, `COVERAGE_OF_EACH` and `SCOPES_OF_EACH` in `tools/src/tools.ts`), and the prompt now agrees with them.

### `workflow/system-prompt.md`

| Place | Today | New |
|---|---|---|
| "Tools", `evidence_search` | "search CloudTrail events (management and data events) by time window, ..." | Searches every class of event at once, and names the seven classes. `classes` joins the list of filters. The sentence about one search by `actor` stays. |
| "Tools", `evidence_aggregate` | "count events grouped by ..." | The same, and: it covers the same classes and has the same filters. |
| "Tools", after the paragraph on the tools for one log | nothing | The new list below |
| `coverage` in a result | one form for all tools | Added: in the two event tools it is a list with an entry for each searched source that has such records. |
| No `coverage` | "every record in the evidence files of that source was read" | Added: in the two event tools, the same holds for each source in `searched` without an entry. |
| "Evidence scope", first paragraph | "Every evidence result lists, in `scopes.found`, each scope in the whole source, whatever your filters" | Added: the two event tools list only the scopes of the sources in `searched`, because `classes` or another filter can leave a source out. |
| Phase 1, check of every source | "call each evidence tool, with `limit` 1 where it has one" | Added: and call `evidence_search` without any filter, so that it leaves no source out. |

The new list:

> `evidence_search` and `evidence_aggregate` search several logs at once:
>
> - `classes` limits them to some classes of event. Without it they cover every class, so a count is not a count of API calls alone.
> - `searched` names each source that the answer covers. `notSearched` names each class that you asked for and that was left out, because it lacks a filter you used or the field to group by. The answer says nothing about that class.
> - Two logs can record the same action. Then a search returns both records, and a group counts both. `sources` in a group splits its count by source. Do not report them as two actions.

The implementation may polish this wording, but keeps each statement. Every phrase in `scope-prompt.test.ts` stays word for word, so no stop or rule is lost.

### `adapters/claude-code/prompt-preamble.md`

"Use `mcp__sec_tools__evidence_aggregate` to size CloudTrail queries first" becomes: use it to size `mcp__sec_tools__evidence_search` queries first, with the same filters; `notSearched` names the classes that its count leaves out. This matters because grouping by `actor` leaves out DNS lookups and network connections, which a search without filters returns.

The preamble does not repeat the other points. The generated prompt holds both files, so the agent would read them twice.

`compose-prompt.sh` then writes `prompt.md`. It does not change.

### Sentences about CloudTrail that stay

AC-28 allows no other wording change. These sentences are about CloudTrail as a log, and do not say what one of the two tools searches:

- "CloudTrail search is the primary evidence source and must be attempted", in "Core assumptions". It is a rule.
- "search CloudTrail across the relevant regions" and "Correlate CloudTrail with the other log sources", in Phase 4.
- "Correlate these sources with CloudTrail", in "Tools", and the mentions in `catalog_lookup` and in the example of two sources that disagree.

They stay true, because a search without `classes` includes CloudTrail. `20261227-neutral-workflow` removes vendor wording from the workflow.

### Tests, in `neutral-prompts.test.ts`

- **Each point is there.** A table has one phrase for each changed place above, with the heading that it stands under. Each phrase must be in the system prompt and in the generated prompt, and the test fails when it is taken out, as in `scope-prompt.test.ts`. The phrase for the preamble is looked for in the preamble and the generated prompt.
- **The classes are the real ones.** The seven classes in the entry of `evidence_search` are compared with the values that the schema of `classes` accepts, so a new class cannot be forgotten.
- **No CloudTrail search.** The text is split into sentences and list items. It fails when a sentence that names one of the two tools, with or without `mcp__sec_tools__`, also names CloudTrail, and when the list entry of one of them does so anywhere. No sentence is exempt: an earlier test skipped the items that held the right rule, and so missed a wrong sentence in them (`lessons.md`, 20261228-agent-reads-failed-sign-ins).
- **The check finds what it is for.** The two old sentences, put back, are found in each file.
- Tests that named AC-20 name AC-28.

The tests read the wording and do not show that a model follows it. So the testing phase repeats the Claude Code session with a question that needs a count without `actor`, which was not tried before, and records what happened.

## Data flow

1. A tool call is checked against the strict schema. An unknown name ends here.
2. `selectClasses` works out the sources and the classes left out.
3. The backend loads those sources, once per server, and filters the kept values of each record.
4. Matches are sorted by moment and cut to `limit`. Only the returned ones are opened again and written with their field table.
5. `tools.ts` adds the scope status of each event from its own source, and the blocks `scopes`, `searched`, `notSearched` and `coverage`.
6. `json()` hides known secrets in the whole answer.

## Non-functional requirements

- **Security (AC-25):** no safeguard changes. Every answer still leaves through `json()`, and only `tools.ts` gives a scope its status. No parameter declares a scope or accepts evidence. Strict schemas and fixed lists of values make the input narrower. Actor names and other log text are compared as text, and never used as a pattern or a path. An error about an unknown argument repeats only what the caller sent.
- **No security confirmation is needed:** there is no sign-in, credential, external service or infrastructure in this change.
- **Performance (AC-27):** a search by actor reads at most 500,000 kept values and opens only the returned records. The benchmark gets searches over all classes, and one by actor.
- **Answer size (AC-26):** `answer-size.test.ts` asks for all records of a bundle at once, with `limit` 1000. The demo bundle has 1,518 events in the seven classes, so the test asks for each class and puts the parts together. The limit of 10 for `evidence_search` is lowered if the longest answer does not fit.
- **Accessibility:** no user interface changes. In `manual.html` only text changes, and its structure stays.
- **Compatibility (AC-24):** nothing under `evidence/` changes, and neither do the source names in the settings.

## Decisions

| Decision | Why | Rejected |
|---|---|---|
| Freeze today's answers in a file that no command rewrites | The stored results are rewritten in this change, so they cannot be the proof | Comparing with an older commit in the test: it needs the git history, which a download or a shallow copy lacks |
| Strict arguments for all nine tools | A dropped filter looks like a complete answer in every tool, and there is one place to do it | Only the two tools of AC-3: `errorsOnly` in `dns_search` would still be dropped |
| One entry per source with its own `matches` | Each log keeps the exact comparison of its own tool | Filtering OCSF events directly: they are not kept in memory, and making 500,000 again takes too long |
| Shared fields replace the names of the class's own tool | Each value appears once, and can be used as a filter | Both names: longer answers. A nested `details`: a second place to look |
| `coverage` is a list where several sources are searched | The gap has to be named with its log | One sum |
| A class without the field to group by is left out and named | A gap says that the source failed to supply a value | A group `not provided by source` |
| Events without a usable time come first | A `limit` cannot cut them off unseen | Last |
| `inventory_search` takes `type`, and records keep `kind` | `kind` is then only ever the word of the source | `kind` for both: one name with two meanings |
| The details of the two event tools stand in the system prompt only | It is the one source of the agent's behaviour, and the generated prompt holds it whole | Also in the preamble: the agent reads them twice, and they can drift apart |
| The test refuses any sentence that names an event tool and CloudTrail together | Simple, and nothing is exempt | A list of known wrong sentences: it passes on every other one |

None of these is project-wide: there is no new package or service and no one-way door. They are recorded in the knowledge graph.

## Risks

| Risk | Mitigation |
|---|---|
| Neutral wording makes the agent choose worse. The PRD accepts this. | Descriptions say in plain words what each tool finds, and name the classes. Stage 4 measures it. |
| DNS and network records flood a search without filters. | `classes`, named in the description. Most investigation filters leave these classes out, and the answer says so. |
| Most searches now show blocked S3 records, and the agent stops more often. | The prompt already asks once for each source. `classes` leaves a source out, and the description says so. |
| A renamed field is missed in one of many tests or documents. | The compiler finds it in code, `ocsf-mapping.test.ts` in the mapping document, and the tests of AC-2 and AC-28 in the tools and prompts. |
| The agent takes a count over all logs for a count of API calls, or reads the scopes from a search that left a source out. | The prompt says both (section 7), a test keeps the sentences, and the testing phase tries such a count in a real session. |
| The rename hides a change in results. | The frozen answers are compared after every task. |

## Where each criterion is met

| Criteria | Section |
|---|---|
| AC-1, AC-3 | 2, 6 |
| AC-2, AC-22 | 6 |
| AC-28 | 6 for the names, 7 for the description of the two event tools |
| AC-4 to AC-13 | 3 |
| AC-14, AC-15 | 4 |
| AC-16 to AC-19 | 5 |
| AC-21, AC-23 | 1, 6 |
| AC-24 to AC-27 | Non-functional requirements |

## Open decisions

Nothing open
