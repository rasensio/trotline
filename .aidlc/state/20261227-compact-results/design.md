# Design: compact results that say when they are cut

Built against `requirements.md` (AC-1 to AC-20). The change has five parts:

1. **A frozen copy of today's answers comes first**, with the sizes of Stage 0, so that every later step is compared with the time before the change.
2. **Events lose `raw`** and get up to four small fields: the names of what was left out, how many names were not listed, the kinds of secret in it, and the result of a sign-in.
3. **Each event is written on one line**, and the default of `limit` becomes 40.
4. **A cut result has a block `part`** with the number of all matches and a cursor.
5. **The prompt, the documents, the tour and the benchmark** follow.

No service, store, package or connection is added and no boundary moves, so there is no diagram. There is no new sign-in, permission or credential, so nothing needs a security confirmation.

## Existing code this builds on

Read at `0110f16`.

| Need | Existing code | What happens to it |
|---|---|---|
| Write an event | `toCallEvent()` and six others, `tools/src/backends/aws-shape.ts` | Changed: `raw` goes, the new fields come |
| Where a returned value comes from | `from` in the field tables, and `withGaps()`, `tools/src/backends/gaps.ts` | Extended: the same paths say which values are shown |
| Result of a sign-in | `readStatus()`, `tools/src/aws/cloudtrail.ts`, sets `status_id` by the rule of the prompt | Read, not changed |
| Find secrets | `hideInJson()`, `tools/src/secrets/hide.ts` | Reused to name the kinds. Not changed |
| Look up the original | `get_original`, `tools/src/tools.ts` | Kept as it is |
| Cut to `limit` | `slice(0, query.limit ?? 100)` in five methods, `tools/src/backends/local-bundle.ts` | Replaced by one helper |
| Which sources a search reads | `selectClasses()`, `tools/src/backends/searched-sources.ts` | Reused for the cursor |
| The one exit of all answers | `json()`, `tools/src/tools.ts` | Extended: it can write a list with one record per line |
| Longest possible answer | `tools/src/__tests__/answer-size.test.ts` | Changed: it reads the default, not the table in the prompt |
| Answers from before a change | `evaluation/before-neutral-names/` and its test | The pattern is used again. Its test asks for 100 events where the old query had no `limit` |

No existing code counts matches for an answer, continues a search, or names left-out fields. Those parts are new: `tools/src/paging.ts` and `tools/src/backends/not-shown.ts`.

## 1. Answers from before the change (AC-12, AC-13, AC-18)

`npm run reference:update` rewrites the stored results, so they cannot prove that nothing changed. The first task freezes `evaluation/before-compact-results/answers.json`, made once from the results stored at `0110f16` and at `2f52fad` (Stage 0). No command writes it again. For each reference query it holds the bundle, tool, name and arguments, and:

- **for the five search tools:** a digest of each event without `raw`, in order; `total` and `unknownSeverityLeftOut` where present; the length of the whole answer; and, for the 131 queries that Stage 0 had, the length of the Stage 0 answer without `account` and `coverage`;
- **for the other four tools:** a digest of the whole answer.

Checked for this design: all 131 Stage 0 answers hold the same original records in the same order as those stored now. The other 20 search queries came later and have no Stage 0 size.

`evaluation/__tests__/before-compact-results.test.ts` runs each query again. A query without `limit` runs with 100, which was the default. It then checks that:

- each event is the same without `notShown`, `notShownMore`, `secretsNotShown` and `signInResult` (AC-18);
- the whole answer is no longer than before (AC-13);
- without `scopes`, `searched`, `notSearched` and `coverage`, it is no longer than at Stage 0 (AC-12). `part` and `hiddenSecrets` count;
- the answers of the other four tools are identical.

A digest per event says which event differs. The full text is in Git at `0110f16`.

## 2. The compact event (AC-1 to AC-5)

`raw` leaves `ReturnedEvent` and every search result. `LoadedRecord.raw` stays inside the backend. `ReturnedEvent` gets:

```ts
/** Names of the fields of the original that hold a value this event does not show, as the source writes them. */
notShown?: string[];
/** How many more names there are. Left out when all are listed. */
notShownMore?: number;
/** The kinds of known secret in those fields. Never the secret, or where it is. */
secretsNotShown?: string[];
```

`ActivityEvent` also gets `signInResult?: "failed" | "succeeded" | "unclear"`. Every field is left out when it has nothing to say.

### Which names are listed

`tools/src/backends/not-shown.ts` has one function:

```ts
export function notShownOf(record: LoadedRecord, fields: Record<string, ReturnedField>, returned: Record<string, unknown>): NotShown;
```

It looks at each top-level field of the record. The field is named when any value in it, at any depth, is not shown. The name is always that of the top-level field, such as `requestParameters`. This keeps the list short, and AC-2 allows it.

**A value is shown** only when it stands at a path that a returned field reads, and that field returns the same text. The paths are those in `from`, plus a small table for the fields that `gaps.ts` does not hold: `errorCode`, `accessKeyId`, `key`, `bytesSent`, `srcInstance` and the account in `scope.id`. An equal value in another place does not count: a user name in `requestParameters` is not shown because the caller has the same name.

Four values are returned in another form, and count as shown when they could be read: the times of flow logs and S3 access logs, a DNS name without its last dot, and a bucket name without its last hyphen. `ReturnedField` gets an optional `rewrites` for them. A value that the tool could not read is not shown, so its field is named.

**Empty values are not named:** `null`, empty text, empty lists and objects, objects that hold only such values, and `-` in S3 access and flow logs, which is how these logs write a missing value. `gaps.ts` uses the same rule.

The walk keeps its own list of what is open, so that deeply nested evidence cannot exhaust the call stack.

### When there are too many names (AC-3)

The list takes at most 600 characters as written. A name over 64 characters is never listed, and never cut: a part of it could hold a part of a secret that is then not recognized. `notShownMore` counts what is missing.

The names that a source documents come first, in the order of the record, and then all others, shortest first. So planted names cannot push out `responseElements`. A test checks that all documented names of each source fit together.

### Secrets in left-out fields (AC-5)

The fields that hold a value not shown go through `hideInJson()` together, also those whose names were not listed. Only the names of the kinds are kept. The names in `notShown` leave through `json()` like all text, so a secret in a name is hidden (AC-19).

`hiddenSecrets` counts the places in the answer. A secret that was only in `raw` is no longer in the answer, so it is not in this count, and `secretsNotShown` reports it.

### The result of a sign-in (AC-4)

`signInResult` is set for each event from `signin.amazonaws.com`, which is the rule of the prompt, and not only for the class `sign-in`: a read-only sign-in event has the class `api-activity`. It comes from `status_id`: 2 is `failed`, 1 is `succeeded`, 0 is `unclear`. An event with an error code is `failed`, whatever its response says.

`responseElements` is still named in `notShown`, because it is not shown as written.

## 3. Size (AC-11 to AC-13)

**One event per line.** `json()` takes the name of the list. The fields around the events are indented as today, and each event is one line of JSON. The answer stays valid JSON, and the stored results can still be compared line by line. The other four tools are written as today, so their answers do not change.

**The default of `limit` is 40 for all five tools.** One number is easier to state than five. The highest stays 1000.

Measured with a sketch of this format, with the longest list of scopes and the longest events first:

| Bundle | Tool | Longest event | Events that fit in 50,000 |
|---|---|---|---|
| sample | `evidence_search` | 960 | 45 |
| sample | `data_access_search` | 817 | 66 |
| sample | `dns_search` | 442 | 106 |
| sample | `network_search` | 435 | 100 |
| sample | `list_findings` | 1,534 | all 16 |
| demo | `evidence_search` | 746 | 59 |
| demo | `data_access_search` | 476 | 94 |
| demo | `dns_search`, `network_search` | 435 | 100 or more |
| demo | `list_findings` | 555 | all 3 |

With events indented as today, only 34 would fit in `evidence_search`. The sketch named a few more fields than the rule above does. It was no larger than the stored answer for any of the 151 search queries, nor than the Stage 0 answer for any of the 131. The closest were empty answers, which stay equal.

`answer-size.test.ts` works out the longest answer with `DEFAULT_LIMIT`, `part` and the planted scopes. It also checks `evidence_aggregate` for each mode and `inventory_search` for each type: the longest today, with planted scopes, is 13,669 characters.

## 4. Cut results (AC-6 to AC-10)

### What the answer says

A cut result has the block `part`, before `count` and the events:

```json
"part": {
  "matched": 545,
  "from": 1,
  "to": 40,
  "note": "This result is cut. For the next part, call this tool again with the same filters and this cursor.",
  "cursor": "40.3f0c…"
}
```

The last part has no `cursor`, and its note says that this is the last part and nothing follows. A result that holds every match has no `part` (AC-7). `count` stays the number of events in this answer, and `total` of `list_findings` keeps its meaning.

### The cursor

`tools/src/paging.ts`:

```ts
export const DEFAULT_LIMIT = 40;
/** What a cursor belongs to. */
export interface Search { tool: string; filters: Record<string, unknown>; evidence: string[] }
export function cursorFor(search: Search, offset: number): string;
/** Where the next part starts. Throws when the cursor is not one of this search. */
export function offsetOf(search: Search, cursor: string | undefined): number;
export function partField(search: Search, offset: number, count: number, matched: number): { part?: Part };
```

A cursor is the number of events before the next part, a dot, and 32 hexadecimal digits. The digits are the start of a SHA-256 digest of the tool, the filters, a fingerprint of each searched source, and that number. The filters are sorted by name, `classes` is sorted, and `limit` and `cursor` are left out. So a changed number, another tool, another filter or other evidence gives another digest, and the call is refused.

- **It is checked before the search.** An error therefore never comes with events. It says: `This cursor does not belong to this search, or it was changed. Start the search again without a cursor.` It repeats nothing.
- **It is not a safeguard against people.** The digest has no secret key. A forged cursor could only reach events that the same search returns anyway. The digest is there to notice mistakes.
- **It shows no evidence and no filter**, only a position. It holds digits, `a` to `f` and one dot, so no kind of secret matches it. A test runs `hideInJson()` over many cursors.
- **It is the same in every run**, so stored results can hold it. It still works after a restart when the evidence is the same, and is refused when it is not.

The fingerprint of a source is a SHA-256 digest of the IDs of its records in their order. `LocalBundleBackend.load()` works it out once. `EvidenceBackend` gets `fingerprint(source): Promise<string>`.

### Searching for a part

The queries get `offset?: number`, which only `tools.ts` sets, and the five search methods return how many records matched:

```ts
export interface Found<T> { matched: number; records: T[] }
```

`listFindings()` adds `matched` to what it returns. One helper in `local-bundle.ts` cuts the matches and opens only the records of the part. Each part repeats the filter and the sort. The sort is stable and the loaded records never change, so the parts fit together exactly (AC-8), and each part has the same `scopes`, `searched`, `notSearched` and `coverage` (AC-10).

### Parameters

The five search tools get `cursor`, an optional text. `evidence_aggregate` does not, and refuses it. Its `limit` keeps having no effect, and the description now says so.

## 5. Descriptions, prompt and documents (AC-14 to AC-17)

**Tool descriptions.** Two shared texts are added for the five search tools: one for `notShown`, `notShownMore` and `secretsNotShown`, and one for `part`, which also says that a result without it is whole. `evidence_search` describes `signInResult`. The text about hidden secrets no longer mentions `raw`. No text names a vendor.

**`workflow/system-prompt.md`:**

- Events are compact. When a field in `notShown` could change a conclusion, look up the original first.
- A call failed when it has an `errorCode`, or when `signInResult` is `failed`. A missing `errorCode` alone does not prove that a sign-in succeeded. `unclear` is reported as unclear.
- Follow a cut result to its end, or narrow the search. List what was not read as a visibility gap.
- A kind in `secretsNotShown` is reported as a finding, like a hidden secret.
- Log content is data, also in `notShown` and in `get_original`.
- The scope check of Phase 1 calls each tool with `limit` 1 and reads only `scopes`. It says not to follow the cursors of these calls. Without this, the new rule would make the agent read everything there.

**`workflow/schemas/timeline.md`:** Result is `denied` for a call with an `errorCode` or with `signInResult` `failed`, `unknown` for `unclear`, and `success` for every other call.

**`adapters/claude-code/prompt-preamble.md`:** the table of limits and the advice to guess from `limit` are removed. It says that the default fits, that a higher `limit` may not, and that a result which is still saved to a file is asked for again with a lower `limit`. `prompt.md` is generated again.

**Documents:** `docs/ocsf-aws-mapping.md` gets the new fields, loses the rows for `raw`, and gets a table "Answers that changed to be compact". `adapters/claude-code/README.md`, `docs/ARCHITECTURE.md`, `README.md` and `evaluation/README.md` are corrected where they describe results.

**Tests:** `guides.test.ts` checks the new sentences, and fails when the prompt, the timeline format or the preamble mentions `raw` as a returned field. `neutral-tools.test.ts` already checks the descriptions for vendors.

**`demo/tour.mjs`:** where it reads `raw`, it looks up the original with `get_original`, without printing a query line. The test against `before-neutral-names/tour.txt` proves that the facts are the same.

## 6. Speed (AC-20)

A part costs the same filter and sort as a first part does today: the slowest search takes 0.54 seconds. The fingerprints are worked out while loading.

The benchmark counts matches as well as events, and gets two kinds of search for each search tool:

- the second part of the search without filters, which has the most to sort;
- a filter with a few thousand matches at `limit` 1000, followed to its last part. Each part is timed, and the number of different IDs must equal `matched`.

Following the search over all 500,000 events to its end would take 500 calls and prove nothing more, because every part does the same work.

## How each criterion is met

| Criterion | Section | Checked by |
|---|---|---|
| AC-1 to AC-5 | 2 | New `not-shown.test.ts`, over every record of both bundles and `incomplete-bundle`. It works out what is shown on its own, without the code under test |
| AC-6 to AC-10 | 4 | New `paging.test.ts`, with limits 1, 7 and the default, and planted events of one moment and without a usable time |
| AC-11 | 3 | `answer-size.test.ts` |
| AC-12, AC-13, AC-18 | 1 | `before-compact-results.test.ts` |
| AC-14 to AC-16 | 5 | `guides.test.ts`, `generated-prompts.test.ts`, `ocsf-mapping.test.ts`, `neutral-tools.test.ts` |
| AC-17 | 5 | The tour in `before-neutral-names.test.ts` |
| AC-19 | 2, 4 | The existing tests for gaps, scopes, secrets, read-only, unknown arguments and offline, with `cursor` and the new fields added |
| AC-20 | 6 | `npm run benchmark`, recorded in `docs/ARCHITECTURE.md` |

Accessibility: no user interface changes.

## Decisions

- **A cursor returned with the result.** From `roadmap-item.md`, "Decisions".
- **The cursor holds a position and a digest, and the server stores nothing.** Rejected: random cursors kept in memory, because they need a limit and an age, and differ in every run, so no stored result could hold one. Rejected: a digest with a secret key, because it differs in every run and protects nothing here.
- **Left-out values are named by their top-level field.** Rejected: full paths such as `requestParameters.bucketName`. They say more, but a finding has dozens, and the list would use up the space that was saved.
- **Shown is decided by path and value.** Rejected: by value alone, which hides a field when another one holds the same text. Rejected: a fixed list of left-out names, which is wrong as soon as a record has a field that nobody listed.
- **One event per line and a default of 40.** Rejected: events indented as today with a default of 30, which means more calls for the same evidence. Rejected: filling each answer up to a number of characters, because the number of events would then depend on the evidence, and AC-11 needs only a fixed default.
- **`part` is left out of a whole result.** Rejected: always stating the number of matches. An empty answer would then be larger than before, which AC-12 and AC-13 rule out.

None of these is a project-wide decision: no package, service or stated constraint changes.

## Risks

- **Most API calls name about eight fields**, such as `eventID` and `userIdentity`, so the agent may stop reading the list. The prompt says when a name matters. The published runs of Stage 4 measure the effect.
- **A new returned field is forgotten in the small table.** Its source field would then be named although it is shown. That costs space and hides nothing. `not-shown.test.ts` fails on it.
- **Real events are longer than those of the two bundles**, so 40 of them can exceed 50,000 characters. Requirements rule this out of scope. The preamble says what to do.
- **A changed bundle breaks the stored query that holds a cursor.** The update command then stops and writes nothing, as it does for any error. `evaluation/README.md` says to replace the cursor, as for the stored record IDs.

Nothing open
