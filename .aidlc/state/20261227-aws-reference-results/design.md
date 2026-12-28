# Design: record reference results for the AWS evidence

Source: `requirements.md`. Terms used here: a **reference result** is the stored answer to one tool call, and a **bundle** is one folder of exported logs under `evidence/`.

## Summary

A fixed list of about 200 queries runs through a real MCP client and server, in memory. Each answer is stored word for word in its own file under `evaluation/reference-results/`. `npm test` runs the list again and compares. `npm run reference:update` rewrites the files. `docs/ARCHITECTURE.md` gets two corrections. No tool, catalog or evidence file changes, and no dependency is added.

## Existing code this builds on

| What exists | How it is used |
|---|---|
| `registerTools(server, backend)`, `tools/src/tools.ts` | Called unchanged, so results include input checking and result building |
| `LocalBundleBackend`, `tools/src/backends/local-bundle.ts` | Created with a relative bundle path, unchanged |
| `Client` and `InMemoryTransport`, in the installed `@modelcontextprotocol/sdk` | Connect a client to the server without a process or network |
| `isMainModule`, end of `evaluation/score.ts` | Pattern for a file that is both a command and importable |
| `vitest.config.ts`, `evaluation/**/*.test.ts` | Already picks up the new tests |
| `npm run evaluate`, `package.json` | Pattern for a command that runs compiled code from `dist/` |

No existing seam for storing or comparing tool answers.

## Components

All are new files in `evaluation/`, except where noted.

### 1. Query list: `reference-queries.ts`

AC-1 to AC-5. Exports the queries for both bundles. Values differ per bundle; names and shapes are shared where they can be. The queries are listed under "The queries".

### 2. Runner and comparison: `reference-results.ts`

AC-6, AC-7, AC-8, AC-10. Runs queries and compares answers with a results folder. It only reads: it imports no function that writes files.

### 3. Update command: `update-reference-results.ts`

AC-11. Runs every query first, and stops without touching a file if any call returns an error. Then it writes every result and removes every `.json` file in the results folder that no query matches, the same files the comparison calls unexpected. `package.json` gains one script:

```json
"reference:update": "npm run build && node dist/evaluation/update-reference-results.js"
```

Building first means the command can never record answers from old compiled code.

### 4. Stored results: `reference-results/<bundle>/<tool>/<name>.json`

AC-1. For example `reference-results/sample-incident/evidence_search/region.json`. Each file holds the text the client receives, unchanged, plus one final newline.

### 5. Tests: `__tests__/reference-results.test.ts`

AC-1 to AC-11. See "Tests".

### 6. Documents

- `evaluation/README.md` (AC-12): add the new files to its list and a section "Reference results". It says what they are, gives `npm run reference:update`, and says to run it only after an intended change in tool behaviour, evidence or catalog. It says never to run it just to make a failing test pass, and that every resulting difference must be reviewed and approved.
- `docs/ARCHITECTURE.md` (AC-13, AC-14): the two edits under "Architecture document".

## Interfaces

```ts
// reference-queries.ts
export type BundleName = "sample-incident" | "demo-incident";
export interface ReferenceQuery {
  bundle: BundleName;
  tool: string;
  name: string;                       // file name without .json; lower case, digits and hyphens
  arguments: Record<string, unknown>;
}
export const referenceQueries: ReferenceQuery[];

// reference-results.ts
export const RESULTS_DIR = "evaluation/reference-results";
export interface Difference {
  kind: "changed" | "missing" | "unexpected";
  file: string;                       // relative to the results folder
  query?: ReferenceQuery;             // absent for "unexpected"
  line?: number;                      // first differing line, for "changed"
  stored?: string;                    // that line in the stored result
  current?: string;                   // that line now
}
export function resultFile(q: ReferenceQuery): string;
export function connect(bundle: BundleName): Promise<Client>;
export function runQueries(queries?: ReferenceQuery[]): Promise<Map<string, string>>;  // file -> text
export function compare(current: Map<string, string>, resultsDir?: string): Difference[];
export function describeDifferences(differences: Difference[]): string;

// update-reference-results.ts
export function updateReferenceResults(resultsDir?: string): Promise<void>;
```

- **Unusual answers.** A normal answer is one text item and nothing else. If a call returns an error or any other shape, `runQueries` uses the whole result as JSON text. The comparison then reports it like any other difference, and one broken tool does not hide the rest.
- **Working folder.** Paths are relative to the repository root, because the bundle path is part of the output. `connect` fails with "Run this from the repository root" when the bundle folder is not there. Without this check, the backend would treat missing files as empty.
- **Failure message.** One entry per difference, for example:

  ```
  changed: sample-incident evidence_search {"region":"us-west-2","limit":1000}
    evaluation/reference-results/sample-incident/evidence_search/region.json:4
    stored:    "count": 5,
    current:   "count": 4,
  ```

  Long lines are cut at 200 characters. The message ends by pointing to "Reference results" in `evaluation/README.md`.

## Data flow

1. The query list gives a bundle, a tool and arguments.
2. The in-memory client calls the server, which reads the bundle from disk.
3. The answer's text is compared with the stored file, or written to it by the update command.

## The queries

`ALL` means `limit: 1000`, the highest allowed. Each line is one query per bundle unless it says otherwise. The values were tried against the current code; see "Checked while designing".

| Tool | Queries |
|---|---|
| `evidence_search` | `ALL`; no arguments (default limit); each text filter in the next table with `ALL`; `eventSource: iam.amazonaws.com` with `mutatingOnly: true`, with `mutatingOnly: false`, and with `errorsOnly: true`; `limit: 3`; combined; extra |
| `evidence_aggregate` | each of the five modes alone; mode `eventName` with each text filter, `errorsOnly: true`, both values of `mutatingOnly`, and `limit: 3`; mode `principal` with the combined filters |
| `list_findings` | no arguments; each filter alone; combined |
| `query_state` | each of the five kinds, without and with `selector`; `s3-buckets` with `region: us-west-2` |
| `catalog_lookup` | `event: iam:CreateAccessKey`; `techniqueId: T1496.A007`; `tacticId: TA0003` |
| `dns_search`, `network_search`, `s3_access_search` | `ALL`; no arguments; `since`, `until`, `contains` and `sourceIP`, each with `ALL`; `limit: 3`; combined; extra |
| `network_search` also | `action: ACCEPT` and `action: REJECT`, each with the `until` given below |
| `s3_access_search` also | `errorsOnly: true` with `contains: example-config-backup` |

| Values | Sample incident | Demo incident |
|---|---|---|
| **CloudTrail** `since` | `2026-08-28T16:19:00Z` | `2026-11-17T23:40:00Z` |
| `until` | `2026-08-28T15:20:00Z` | `2026-11-16T00:20:00Z` |
| `eventName` | `InvokeModel` | `ConsoleLogin` |
| `eventSource` | `iam.amazonaws.com` | `iam.amazonaws.com` |
| `principal` | `app-backend` | `dana.reyes` |
| `sourceIP` | `198.51.100.44` | `192.0.2.201` |
| `region` | `us-west-2` | `us-west-2` |
| `contains` | `10.0.2.20` (IP address) | `release-pipeline` (principal) |
| combined | `principal: ci-deploy-svc`, `region: us-east-1`, `errorsOnly: true`, `mutatingOnly: true`, `since` and `until: 2026-08-28` | `principal: vendor.support`, `sourceIP: 203.0.113.88`, `errorsOnly: true`, `mutatingOnly: true`, `since` and `until: 2026-11-17` |
| extra | `contains: AccessKey` (event name); `contains: app-backend` (principal); `contains: iam.list-users` (user agent) | `contains: AccessKey`; `eventName: ConsoleLogin` with date-only `until: 2026-11-16`; `contains: Macintosh` with `eventSource: ec2.amazonaws.com` (user agent) |
| **Findings** `region` | `us-east-1` | `us-west-2` |
| `type` | `C&CActivity` | `Anomalous` |
| `minSeverity` | `8` | `5` |
| `resourceType` | `S3Bucket` | `Instance` |
| `contains` | `Exfiltration` | `bitcoin` |
| `limit` | `2` | `2` |
| combined | `type: S3`, `minSeverity: 5`, `resourceType: S3Bucket` | `region: us-east-1`, `minSeverity: 5`, `resourceType: AccessKey` |
| **State** `iam-users` | `data-engineer` | `vendor.support` |
| `iam-access-keys` | `data-engineer` | `vendor.support` |
| `iam-roles` | `web-app` | `web-app` |
| `ec2-instances` | `i-0ac0ffee1deadbeef` | `i-0demo00000000003` |
| `s3-buckets` | `example-prod-data-lake` | `riverbend-reports` |
| **DNS** `since` | `2026-08-28T16:28:00Z` | `2026-11-17T23:30:00Z` |
| `until` | `2026-08-28T16:02:00Z` | `2026-11-16T00:30:00Z` |
| `contains` | `time.aws.com` | `coinmine` |
| `sourceIP` | `i-0ac0ffee1deadbeef` (instance) | `10.40.9.23` (address) |
| combined | `contains: ssm`, `sourceIP: 10.0.3.14`, `until: 2026-08-28T16:05:00Z` | `contains: coinmine`, `sourceIP: 10.40.9.23`, `since: 2026-11-17T23:00:00Z` |
| extra | none | `sourceIP: i-0demo00000000003`, `ALL` |
| **Flow logs** `since` | `2026-08-28T16:14:00Z` | `2026-11-17T23:30:00Z` |
| `until` | `2026-08-28T15:46:00Z` | `2026-11-16T00:30:00Z` |
| `contains` | `44.213.78.187` (destination) | `203.0.113.140` (destination) |
| `sourceIP` | `3.87.127.143` | `10.40.2.21` |
| `until` for `action` | `2026-08-28T15:55:00Z` | `2026-11-16T01:00:00Z` |
| combined | `contains: 3.87.127.143`, `action: ACCEPT`, `until: 2026-08-28T16:00:00Z` | `contains: 203.0.113.140`, `action: ACCEPT`, `since: 2026-11-17T23:30:00Z` |
| extra | `contains: 60001` (port); `contains: 10.0.3.14`, `limit: 5` (source) | `contains: 3333`, `limit: 5` (port); `contains: 10.40.2.21`, `limit: 5` (source) |
| **S3 access** `since` | `2026-08-28T15:13:27Z` | `2026-11-17T23:00:00Z` |
| `until` | `2026-08-28T15:09:50Z` | `2026-11-16T00:30:00Z` |
| `contains` | `HEAD.OBJECT` (operation) | `PUT` (operation) |
| `sourceIP` | `52.91.77.238` | `192.0.2.201` |
| combined | `contains: example-config-backup`, `sourceIP: 72.176.233.129`, `errorsOnly: true` | `contains: riverbend-reports`, `sourceIP: 192.0.2.201`, `since: 2026-11-17` |
| extra | `contains: customer-export-manifest` (key); `contains: example-config-backup`, `limit: 5` (bucket) | `contains: order-9947` (key); `contains: riverbend-customer`, `limit: 5` (bucket) |

The review added queries that are not in these tables (code-review F2):

- On both bundles, `<filter>-other-case` repeats a text filter in the other letter case, with the same answer: `principal` and `contains` for the two CloudTrail tools; `type`, `resourceType` and `contains` for `list_findings`; `contains` for `dns_search` and `s3_access_search`.
- On the demo incident, two `list_findings` queries match one field alone: `contains: queried` (title) and `contains: pool.coinmine` (description).

Some answers are empty, and that is today's correct behaviour. On the sample these are `iam-access-keys`, `iam-roles` and `ec2-instances`, each with and without `selector`. On the demo they are `action: REJECT` and S3 `errorsOnly`.

## Tests

| Criterion | What the test checks |
|---|---|
| AC-1 | Each bundle has queries for exactly the tools the server lists. |
| AC-2, AC-3 | For each bundle, every parameter in every tool's published input schema is used, with every listed value (modes, kinds, actions) and both values of `mutatingOnly`. Each evidence tool with more than one filter has a query combining at least two. |
| AC-4 | For every filter, at least one stored result has some records but fewer than a live run of the same query without that filter. Both values of `mutatingOnly` and `action` count separately. `query_state.region` and `evidence_aggregate.limit` must change nothing. The required choices `mode` and `kind`, and the three catalog inputs, are not filters. |
| AC-4 | Each field that `contains` searches is matched alone by at least one stored result, and each filter that ignores letter case has the same answer stored for both cases. |
| AC-4 | A result is empty only if it is in the list of empty answers above, so a mistyped value is caught. |
| AC-5 | Every record in each evidence file appears in a stored result, compared by its original content. |
| AC-6, AC-7, AC-8 | `compare(runQueries())` finds no difference; if it does, the test fails with `describeDifferences`. |
| AC-7, AC-8 | In a temporary copy of the results: change one, delete one, add one. Each is reported, with bundle, tool and arguments for the first two and the file name for the third. A changed record order is also reported. |
| AC-9 | After those comparisons the temporary copy is unchanged, and `reference-results.ts` imports no function that writes. |
| AC-10 | Answers are the same with another time zone and a faked date. No stored file contains the repository's absolute path or the home folder. `reference-results.ts` does not import the AWS backend or `config.ts`. |
| AC-11 | `updateReferenceResults` into a temporary folder gives the same files, byte for byte, as the committed ones, and removes a leftover file. |

The schema check for AC-3 has a useful side effect: adding a tool or parameter later fails the test until someone records it.

AC-12 to AC-15 are checked by reading and by comparing with `main`, not by a lasting test. FND-007 will change the live-mode text soon, and Stage 1 will change `tools/src/`, so lasting tests would only get in the way.

## Architecture document

- **`docs/ARCHITECTURE.md:75`:** "the agent can use the five read-only tools" becomes "the agent can use the eight read-only tools".
- **`docs/ARCHITECTURE.md:93`:** the network item becomes:

  > **Network telemetry (VPC Flow Logs)** (`network_search`) — offline, read from `flow-logs.jsonl` when the bundle includes it. In live mode flow logs are not collected, and the tool answers `available: false` with a note to treat this as a visibility gap. An empty result is also a visibility gap, not proof that nothing happened.

## Decisions

### D-1: Call the tools through a real MCP client

**Chosen:** an in-memory client and server from the installed SDK.
**Why:** AC-6 asks for what a client receives. This includes input checking and the filtering that `list_findings` does in `tools.ts`.
**Rejected:** calling the backend directly, which skips both. Starting the server as a process, which is slower and needs a build before `npm test`.

### D-2: Store each answer word for word, one file per query

**Chosen:** plain text files, about 5.9 MB in about 200 files.
**Why:** a reviewer sees exactly which records changed, in an ordinary diff. Missing and leftover results are simply missing and leftover files. Compressed, as git stores them, they take about 0.4 MB.
**Rejected:** checksums, which show that something changed but not what. Storing each record once and referring to it, which is smaller but needs its own code to read a difference. Compressed files, which cannot be reviewed.

### D-3: Do not use Vitest's own snapshots

**Chosen:** our own comparison and a separate update command.
**Why:** on a maintainer's machine, Vitest writes a missing snapshot by itself, which AC-9 forbids.

### D-4: Use a relative bundle path instead of editing the output

**Chosen:** the backend is created with `evidence/<bundle>`, from the repository root.
**Why:** the output then contains no machine path, and nothing in it is replaced before comparing.
**Rejected:** an absolute path with the prefix removed afterwards, which would hide a change in that field.

None of these is project-wide under the decision-register rule: no new dependency or service, nothing hard to undo, no changed constraint.

## Security, performance and accessibility

- **Security:** the results repeat evidence that is already public and scrubbed. A test checks that no machine path gets in. There is no new access, credential, infrastructure or network call, so no security confirmation is needed.
- **Performance:** all queries together took about 0.3 seconds.
- **Accessibility and API conventions:** not relevant; there is no user interface or REST API.

## Risks

| Risk | Mitigation |
|---|---|
| A filter is missed and a later regression goes unseen | The AC-3, AC-4 and AC-5 tests check coverage against the schemas and the evidence itself |
| Someone regenerates to silence a failing test | The test never writes; the README says every difference needs approval; the changed files show in the pull request |
| A catalog refresh changes results without any tool change | Intended: tool output did change. The README names it as a reason to regenerate |
| Stage 1 changes a field in every record, so nearly every file differs | Accepted. NOR-010 asks for every difference to be listed and approved |

## Checked while designing

A throwaway script ran 179 queries with these values through the in-memory client, on macOS with Node 24:

- Every record of both bundles appeared, and every tool parameter and listed value was used.
- Every filter narrowed at least one query. Only `query_state.region` and `evidence_aggregate.limit` changed nothing.
- The only empty answers were the eight listed above.
- No answer was an error or contained an absolute path.
- Two runs, one with time zone `Pacific/Auckland` and a Turkish locale, gave identical output.

The existing build and 63 tests pass on this branch. Linux with Node 22 was not tried here; the pull request check covers it.

## Open decisions from this phase

Nothing open
