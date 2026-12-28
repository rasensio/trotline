# Design: hide secrets, stay offline and handle large bundles

Built against `requirements.md` (AC-1 to AC-23). All secrets in this document are invented.

The change has three parts:

1. **One exit for every answer.** All nine tools already write their result through one function. That function will hide secrets in the finished text.
2. **A loader that keeps less.** It keeps the text of each record as bytes, and only the values that filters read. A record is converted again when it is returned.
3. **Two checks from the outside.** One watches a real server for connections. The other generates 500,000 events and measures a real server.

No new package, service or store is added, so there is no diagram.

## Existing code this builds on

| Need | Existing code | What happens to it |
|---|---|---|
| Hide in every answer | `json()` in `tools/src/tools.ts:34`, called by all nine tools | Extended: it hides, then counts |
| Errors | The MCP SDK turns a thrown error into a result with its message (`createToolError` in `server/mcp.js`) | A wrapper in `tools.ts` hides secrets in the message first |
| Broken `account-state.json` | `loadState()` in `tools/src/backends/local-bundle.ts` passes on the parser's message | Changed: a fixed message that names the file |
| Load a log | `loadLines()` in `tools/src/backends/aws-records.ts:176` reads one text | Changed: reads in blocks |
| Load findings | `loadList()` and `itemTexts()` in the same file | Kept; each item's text is then stored as bytes |
| Values for filters, groups and order | `event-values.ts` and `gaps.ts` in `tools/src/backends/` | Kept as they are, but called once for each record, at loading |
| Write answers | `aws-shape.ts` | Kept as it is: it gets a full record, as today |
| Run the real server in a test | `tools/src/__tests__/start-server.test.ts` compiles a copy and starts it | Its set-up moves to a shared helper |
| Run as a script | `evaluation/update-reference-results.ts` | Pattern copied for the new script |
| Secrets in reports | `SECRET_PATTERNS` in `evaluation/score.ts:151` | One pattern changed |

No existing code finds secrets in evidence, watches for connections, or generates evidence at this size. Those parts are new.

## 1. Hiding secrets (AC-1 to AC-8, AC-16 to AC-20)

### Files

- `tools/src/secrets/kinds.ts` — **new**. The one list of kinds (AC-7).
- `tools/src/secrets/hide.ts` — **new**. Applies the list to text and to JSON text. It knows no kind by name.
- `tools/src/tools.ts` — extended. The only caller.

### Interfaces

```ts
// kinds.ts
export interface SecretKind {
  /** Shown in the marker and in the count, such as "AWS secret key". */
  name: string;
  /** Field and setting names whose whole text value is the secret: small letters, without _ - or dots. */
  fields?: readonly string[];
  /** Places in plain text that hold the secret, without the text around it. */
  find?(text: string): Iterable<{ start: number; end: number }>;
}
export const SECRET_KINDS: readonly SecretKind[];

// hide.ts
/** How many places were hidden, by the name of the kind. */
export type HiddenCounts = Record<string, number>;
/** `json` must be valid JSON. The result is too, and differs only in the hidden places. */
export function hideInJson(json: string): { text: string; hidden: HiddenCounts };
export function hideInText(text: string): { text: string; hidden: HiddenCounts };
```

### What the reader sees

- **The marker** is `[hidden: <kind>]`, for example `[hidden: AWS secret key]`. It holds no character that JSON has to escape.
- **The count** is the field `hiddenSecrets`, the first field of the answer:

  ```json
  { "hiddenSecrets": { "AWS secret key": 2 }, "backend": "local-bundle:…", "account": "…" }
  ```

- It counts places in this answer. A secret that stands in `userAgent` and in `raw.userAgent` counts twice. The tool descriptions say so.
- When nothing was hidden, the answer is exactly the text of today (AC-4, AC-18).

### How it works

`json()` writes the answer with `JSON.stringify`, as today, and passes that text to `hideInJson`. Working on the finished text is what makes the coverage complete: there is no list of fields to forget (AC-2).

1. **Walk the JSON text.** A scanner goes through the text once and visits every string, both names and values. It keeps the position of each. It uses its own stack instead of recursion, so that deeply nested evidence cannot exhaust the call stack.
2. **Hide by name.** A value is hidden whole when its name ends with one of the `fields` of a kind, after removing `_`, `-` and dots and ignoring letter case. So `DB_PASSWORD` counts, and `passwordResetRequired` does not. Two more shapes count as named:
   - text in a list below the name, as in `"X-Amz-Security-Token": ["…"]`;
   - a pair in one object, as in `{"name": "DB_PASSWORD", "value": "…"}`. The name may also be under `key`, `parameterName`, `parameterKey` or `optionName`, and the value under `parameterValue`. ECS and CloudFormation requests are logged in this form.
3. **Hide by content.** Every other string goes through the `find` of each kind.
4. **Look inside the string.** A string that is itself a JSON object or list is walked in the same way. This is how `original` of `get_original` and policy documents are covered. Any other string is decoded once, JSON escapes and percent-encoding together, and searched again, until nothing changes. Nested JSON and decoding share a limit of six levels, so hostile text cannot multiply the work.
5. **Replace in the outer text.** Decoding keeps the position of every character, so a match deep inside is replaced in the outer text and everything around it keeps its spelling (AC-3, AC-5). Places that overlap become one, named after the kind that comes first in the list.

`original` and `raw` go through the same rules, so they hide the same secrets.

### The kinds

In this order in the list:

| Kind | `fields` | `find` |
|---|---|---|
| `private key` | — | From `-----BEGIN … PRIVATE KEY-----` to its end line, or to the end of the text |
| `AWS secret key` | `secretaccesskey` | The 40 characters after an access key ID and `:` |
| `AWS session token` | `sessiontoken`, `amzsecuritytoken` | — |
| `presigned URL signature` | `xamzsignature` | `Signature=` in a URL that also has `AWSAccessKeyId=` |
| `authorization` | — | What follows `Bearer` or `Basic` after a name that ends with `authorization`. Elsewhere, `Bearer` with at least 16 characters and a digit, and `Basic` with base64 text that holds a `:`. Any JSON Web Token |
| `password in a URL` | — | Between `:` and the last `@` before the path in `scheme://user:password@host`. When there is no `@` before the path, and that part is no host with an empty or numeric port and no list of hosts, up to the last `@` of the URL |
| `password or secret` | `password`, `passwd`, `clientsecret`, `secretstring`, `privatekey` | — |
| `GitHub or Slack token` | — | `ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, `github_pat_`, `xox?-`, `xapp-` and what follows |

`hide.ts` also applies `fields` to **settings in plain text**, so a kind lists its names once. It recognises `name=value`, `name: value`, `"name":"value"` and `--name value`. A quoted value ends at its quote. Other values end at white space, a quote or `&`, and at a `,` or `;` that is followed by white space, the end, or another setting. So `password=x,user=bob` keeps `user=bob`.

The review added these forms (code-review F1 to F3): a value in quotes written as `\'`, which decoding does not know; a list of strings, and the two fields of a pair, in JSON that is cut off; and a URL password with `/`, `?` or `#` that is not percent-encoded. `null`, `None`, `true` and `false` are not hidden, nor is a number in JSON.

**Never hidden,** whatever the name says (AC-4, AC-16, AC-17):

- an empty value, and `HIDDEN_DUE_TO_SECURITY_REASONS`;
- a value that is exactly a marker, so a marker written into a log is neither replaced nor counted;
- a value that is exactly an ARN, because `DB_PASSWORD` often names a secret instead of holding one.

### Speed on hostile text (AC-8)

Each `find` has to take time in proportion to the length of the text. So a pattern has no open-ended repeat before its fixed part, and every other repeat has an upper limit. `find` is a function, not only a pattern, for the cases where a pattern cannot promise this. Candidate patterns were run on one million characters that almost match, on 2026-12-28. None took more than 50 ms.

### Errors (AC-6)

- `loadState()` catches the parser's error and throws `account-state.json is not valid JSON.`
- Every tool is registered through one local function in `tools.ts`. It runs the handler, writes its data with `json()`, and passes the message of any error through `hideInText` before the SDK sees it. An error is plain text, so when something was hidden, the counts are added at its end as `(hiddenSecrets: {…})`.
- The same function is the only way to register a tool. The test for AC-2 asks the server for its list of tools and fails when one has no case.

### What stays the same

Filters, groups, order and limits run before `json()` and read the original values (AC-19). Two groups stay two entries of the `buckets` list, also when their keys look the same. If two field names of one object both become the same marker, both stay in the text; a client that parses it keeps the last one.

## 2. Large bundles (AC-15, AC-18, AC-19)

### What is kept for each record

Today each record keeps its text, its parsed form and its OCSF event: about 13 KB. The new form keeps:

```ts
/** One record as it is kept. `open` reads the rest again from the text. */
export interface StoredRecord<V> {
  id: string;
  file: string;
  time: number | undefined;
  timeText: string;
  /** What filters, groups and order read, worked out once by the same functions as today. */
  values: V;
  /** The full record, as `aws-shape.ts` takes it today. */
  open(): LoadedRecord;
}
```

- **The text** stays in memory as bytes, outside the part of memory that Node.js limits. A record holds its block and two positions.
- **`values`** comes from a new file, `tools/src/backends/filter-values.ts`, with one function for each source. It calls `event-values.ts` and `readField` from `gaps.ts`, and decides nothing itself. Equal texts are kept once.
- **`open()`** decodes the text, parses it and runs the normalizer again. Only returned records are opened, at most 1,000 in one answer. `LoadedRecord` keeps its shape, so `gaps.ts` and `aws-shape.ts` do not change.

`AwsSource` gets one more function, `valuesOf(record: LoadedRecord)`, which names the values of its source. The filters in `local-bundle.ts` then read `record.values`, for example `values.eventName`, in place of `operationOf(record)`.

### Reading a file (AC-15)

`loadLines(path, source, blockSize = 16 MiB)` reads the file block by block:

1. It cuts each block after its last line break. The rest is put in front of the next block.
2. A line is decoded only when it is complete. A line break is one byte that is never part of another UTF-8 character, so no character is cut.
3. A line longer than a block makes that block grow. A single line that is longer than the longest text of Node.js counts as `notParsed`.

Tests pass a block size of a few bytes, so they need no large file.

`findings.json` and `account-state.json` are still read as one text. AC-15 is about log files, and both are small in practice. A `findings.json` above the limit fails with an error, as today.

### IDs

IDs do not change. Today the loader counts equal records in a map that holds every text. It will count them by the ID of the first one, which is a hash of the same text. The check for two records with one ID stays.

`account()` is worked out once, because every tool calls it.

### Measured with a prototype

On 2026-12-28, on an Apple M4 Pro with 24 GB and Node.js 24.15, with 500,000 CloudTrail events in one file of 420 MB:

| Step | Result |
|---|---|
| Read, convert, hash and sort | 6 seconds |
| Slowest filter or group over all events | 0.3 seconds |
| Open 1,000 records | 8 ms |
| JavaScript memory after loading | 334 MB, of the 4.5 GB allowed |
| Peak memory of the process | 948 MB |

The prototype did not hide secrets, and its records were written without spaces, so they were about half as large as those in `sample-incident`. The final numbers come from the script.

## 3. Offline check (AC-9, AC-10)

- `tools/src/__tests__/offline/watch.mjs` — **new**. Loaded into the real server with `node --import`. It uses `async_hooks`, which Node.js calls for every connection it creates, however the code opened it. Only `spawnSync`, `execSync` and `execFileSync` are replaced, because Node.js does not announce a process that the code waits for (code-review F6).
- `tools/src/__tests__/offline.test.ts` — **new**. Compiles and starts the server, calls every tool, stops it, and reads the report.
- `tools/src/__tests__/compiled-server.ts` — moved out of `start-server.test.ts`.

| Kind | What Node.js reports |
|---|---|
| TCP, and TLS and HTTP on top of it | `TCPWRAP`, `TCPCONNECTWRAP`, `TCPSERVERWRAP`, `TLSWRAP`, `HTTPCLIENTREQUEST` |
| UDP | `UDPWRAP` |
| Name lookups | `GETADDRINFOREQWRAP`, `GETNAMEINFOREQWRAP`, `QUERYWRAP` |
| Another process or thread, which the watcher cannot see into | `PROCESSWRAP`, `WORKER` |

These were tried on 2026-12-28: each planted attempt was reported, and today's server reported none while it answered a search. `fetch` was tried only on a port that it refuses, so its test uses another port.

- The watcher writes `watching` to its report before the server starts. The test fails without that line, so a watcher that was not loaded cannot pass.
- The test asks the server for its list of tools and fails when one was not called with success.
- For AC-10, a second `--import` file makes one attempt of each kind on this computer. The test expects each to be reported. An attempt is reported when it starts, so a refused connection counts and no network is needed.
- These names are internal to Node.js. If a later version renames one, the test of that kind fails, so the check cannot go blind unnoticed. CI runs it with Node 22.

## 4. Measurement (AC-11 to AC-14)

`evaluation/large-bundle.ts` — **new**, started with `npm run benchmark`, which builds first.

```ts
export interface BundlePlan { cloudTrail: number; dns: number; flowLogs: number; s3Access: number; findings: number }
/** Writes the bundle, and returns what each query must find. The same plan gives the same bytes. */
export function generateBundle(folder: string, plan: BundlePlan): Expected;
```

- **Content.** 450,000 CloudTrail events in `cloudtrail-mgmt.jsonl`, 20,000 DNS, 15,000 flow log and 14,000 S3 access records, and 1,000 findings. A small `account-state.json` is added. Records are copies of those in `evidence/sample-incident/`, with spacing kept and with IDs, times, addresses and names worked out from the position. No random numbers are used. Those CloudTrail records have 1,566 bytes on average, so the file has about 705 MB. The records of `demo-incident` are half as large and would give only 331 MB. The script stops when the file is not larger than 537 MB.
- **Some records hold invented secrets,** put together from parts in the code. So the measured answers include hiding (AC-13).
- **Place.** A new folder in the temporary folder of the system, removed at the end. `--keep` leaves it and prints its path. It is never inside the repository.
- **Loading.** The clock starts before the server process. It stops when `query_state` and `get_original` with an unknown ID have answered. That lookup reads all five sources.
- **Searches.** For each of the five search tools and `evidence_aggregate`: a filter that finds nothing, one that finds many, and `limit: 1000`. `list_findings` runs as well. Each answer is compared with the expected count, which comes from the plan and not from the server.
- **Limits.** Requests may take up to five minutes, so a missed target is reported with its time instead of as a lost connection. The script ends with an error when loading takes 60 seconds or more, a search takes 2 seconds or more, or a count is wrong.
- **Memory.** The peak is written by a small `--import` file when the server exits. It changes no setting of Node.js.
- **Report.** The script prints the machine, memory, Node.js version, date, size, times and peak memory, ready for `docs/ARCHITECTURE.md`.

`evaluation/__tests__/large-bundle.test.ts` generates about 500 records with the same function, checks the counts through the tools, and checks that two runs give the same bytes. It also checks that neither `npm test` nor the CI workflow names the benchmark (AC-14).

## 5. Documents and scorer (AC-21 to AC-23)

- **`README.md`, `docs/ARCHITECTURE.md`:** the kinds, what is kept, that other secrets are not found, and that files on disk are not changed. The architecture document also says how to add a kind, and records the measurement. A test compares the kinds named there with `SECRET_KINDS`.
- **`docs/ocsf-aws-mapping.md`:** rows for `hiddenSecrets`, because `ocsf-mapping.test.ts` compares returned fields with this document. That test gets a bundle with secrets, so that it sees the field. The text about `get_original` names the exception.
- **`unmodified`:** also in `tools/src/tools.ts`, `tools/src/types.ts`, `workflow/system-prompt.md` and `README.md`. `prompt.md` is generated again.
- **Investigator prompt:** a marker with a count in `hiddenSecrets` means an exposed secret, which is a finding. A marker without a count was written by the log. No marker proves nothing.
- **Scorer:** the pattern for `aws_secret_access_key` will need a value of at least 20 key characters after the name. A marker has a `[` there, so it does not match. The other two patterns already ignore markers.

`workflow/system-prompt.md` is also being changed on `feat/20261228-agent-reads-failed-sign-ins`. The edits here stay small, and `prompt.md` is generated again after any merge.

## Data flow

1. **Loading:** file → blocks of bytes → line → parsed record → OCSF event → `values`, ID and position. The parsed record and the event are dropped.
2. **Query:** filters read `values` → the first records up to the limit are opened → `aws-shape.ts` writes them as today.
3. **Answer:** `JSON.stringify` → `hideInJson` → `hiddenSecrets` is added when something was hidden → MCP client.

## Decisions

- **Hide in the finished text, at the one exit.** Hiding in each tool or in the backend was rejected: a new field or tool could be forgotten. Hiding while loading was rejected: filters would no longer read the original values (AC-19).
- **Work on JSON text with positions, not on parsed objects.** Parsing and writing again would change numbers, escapes and repeated names in `original` (AC-5). One method for both `raw` and `original` also keeps them consistent.
- **Names match by their end.** An exact list was rejected because it misses `DB_PASSWORD`. A match anywhere was rejected because it hides `passwordResetRequired`.
- **Convert a record again when it is returned.** Keeping events in a smaller form was rejected: it needs a second description of every field. Reading the file again was rejected: a file that changed meanwhile would no longer fit its ID.
- **Keep the text in memory as bytes.** It costs about the size of the bundle, and the answers never depend on later changes to the files.
- **Watch with `async_hooks`.** Replacing the functions of `net` and `dns` was rejected: it misses whatever nobody listed. Turning off the network for the test was rejected: it needs system rights and differs between macOS and Linux.
- **The benchmark is a script, not a skipped test.** A skipped test is easy to run by accident and hard to read as a report.

None of these adds a dependency. The three choices that bind later work are in the decision register: `hide-secrets-in-finished-answer`, `keep-bytes-and-filter-values` and `watch-connections-with-async-hooks`.

## Non-functional requirements

- **Security:** no sign-in, permission, stored credential or external service is added, so no security confirmation is needed. The change handles text that can hold secrets: `hide.ts` never logs, and returns only the names of kinds and counts. Tests put their secrets together from parts.
- **Performance:** covered by sections 1, 2 and 4.
- **Accessibility:** no user interface changes. Documents use real tables and headings.
- **Compatibility:** only Node.js functions that exist in version 22.

## Risks

| Risk | What limits it |
|---|---|
| Useful evidence is hidden, for example the word after `password:` in an error message | Only that word is hidden, the marker shows it, and tests for AC-16 to AC-18 hold what must stay. The planned patterns match nothing in the 225 evidence and stored answer files |
| A secret in an unlisted form gets through | Accepted by the requirements. The documents say so, and a new kind is one entry |
| The new loader changes an answer | The stored answers, and a test that compares `values` with today's functions on every record of all bundles, also the broken and incomplete ones |
| A pattern becomes slow after a later edit | The test for AC-8 runs over `SECRET_KINDS`, so a new kind is included |
| The times are worse on a slower machine | The prototype is about six times faster than the targets, and the script repeats the measurement |

## Acceptance criteria and where they are met

| Criteria | Section |
|---|---|
| AC-1 to AC-8 | 1 |
| AC-9, AC-10 | 3 |
| AC-11 to AC-14 | 4 |
| AC-15 | 2 |
| AC-16, AC-17 | 1, "Never hidden" and "The kinds" |
| AC-18, AC-19 | 1, "What stays the same", and 2 |
| AC-20 | 1: tools keep their read-only marks, and no package is added |
| AC-21 to AC-23 | 5 |

## Open decisions

Nothing open
