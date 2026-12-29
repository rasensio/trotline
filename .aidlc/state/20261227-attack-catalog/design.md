# Design: build the technique catalog from official ATT&CK data

The official data becomes one generated file, `catalog/attack.json`. Today's `catalog/ttc.json` stays byte for byte as it is and holds only AWS guidance and links from now on. A new lookup module joins the two by technique ID. `catalog_lookup` and `npm run catalog:list` both use that module.

```
npm run catalog:update  (by a maintainer, needs the network)
  MITRE, tag v20.2 --> catalog/update.ts --> catalog/reduce.ts --> catalog/attack.json

catalog_lookup, npm run catalog:list  (offline)
  catalog/attack.json + catalog/ttc.json --> catalog/load.ts --> catalog/lookup.ts --> answer
```

No architecture diagram is added: no service or store is added, and the one new flow runs only by hand.

## Existing code this builds on

Read in this branch at `07ecd90`.

| File | Today | Change |
|---|---|---|
| `catalog/load.ts` | Reads `ttc.json`, makes indexes by ID, event and tactic | Extended: reads both files and joins them |
| `catalog/types.ts` | Types of `ttc.json` | Extended: types of `attack.json` and of the answers |
| `catalog/list.ts` | Prints techniques, runs when imported | Changed: prints what `lookup.ts` answers |
| `tools/src/tools.ts:570-603` | The tool `catalog_lookup` | Changed: calls `lookup.ts`. Same three arguments |
| `tools/src/__tests__/ocsf/update.ts` | The command that rebuilds the OCSF copy | Not changed. Its form is the pattern for `catalog/update.ts` |
| `tools/src/__tests__/imports.ts`, `read-only-code.ts` | Follow the imports of the server and refuse writes and `fetch` | Not changed. They check the new modules too |
| `tools/src/__tests__/vendor-names.ts:34` | Reads the event names through `loadCatalog()` | Reads them from the AWS part of the new shape |

There is no existing code that downloads or reduces ATT&CK data. `update.ts`, `reduce.ts` and `lookup.ts` are new.

## What was measured in the official data

Measured on `enterprise-attack-20.2.json` from the tag `v20.2`: 55,674,127 bytes, SHA-256 `3c1241303e9bac247574e1754c37cb0c21358b322fa95e6475c454c279b0a577`.

- 706 active, 149 revoked and 12 deprecated techniques, and 15 tactics. No ID occurs twice.
- Each revoked technique has one `revoked-by` link, and every chain ends in an active technique. `T1150`, `T1162` and `T1073` need two steps.
- Each active sub-technique has a `subtechnique-of` link, and its target agrees with the ID.
- The suggestions for deprecated techniques are the links in the first paragraph of the text. The first paragraph of `T1062` has none. Later paragraphs link to techniques that are not suggestions. All suggested IDs are active.
- The first paragraphs of the active techniques have 47 to 1,011 characters. The active techniques with these texts make a file of about 440 KB.
- Some first paragraphs have placeholders such as `/proc/<PID>/maps`, and one has `&lt;`. Removing everything in angle brackets would damage them.
- No two entries of `ttc.json` lead to the same current technique, so the join loses nothing. All 32 AWS-only entries have the source `aws-ttc`.

## 1. The build command (AC-1 to AC-4, AC-7, AC-22, AC-23)

`npm run catalog:update` runs `npm run build && node dist/catalog/update.js`, in the form of `ocsf:update`.

### `catalog/attack-source.ts`

The only place with the version. An upgrade changes this file.

```ts
export const ATTACK_SOURCE = {
  name: "MITRE ATT&CK Enterprise",
  version: "20.2",
  url: "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/v20.2/enterprise-attack/enterprise-attack-20.2.json",
  sha256: "3c1241303e9bac247574e1754c37cb0c21358b322fa95e6475c454c279b0a577",
  copyright: "© 2026 The MITRE Corporation. This work is reproduced and distributed with the permission of The MITRE Corporation.",
  licenseFile: "catalog/ATTACK-LICENSE.txt",
};
```

### `catalog/update.ts`

```ts
/** Writes catalog/attack.json under `root`, or throws and changes nothing. */
export async function updateCatalog(options?: { root?: string; source?: AttackSource; get?: typeof fetch }): Promise<void>;
```

1. Stop when `root` has no `catalog/` folder.
2. Download into memory, with a limit of five minutes. No copy of the source is written to disk.
3. Compare the SHA-256 checksum of the bytes, before they are parsed.
4. Reduce them with `reduce()`.
5. Write `catalog/attack.json.tmp`, then rename it to `catalog/attack.json`. A rename replaces the file in one step. When either fails, the temporary file is removed.

Errors go to standard error with exit code 1, and each says what failed:

| Problem | Message |
|---|---|
| No connection, or the time limit | `The download failed: <reason>. The catalog was not changed.` |
| HTTP status other than 2xx | `The download failed: HTTP <status>. The catalog was not changed.` |
| Other checksum | `The checksum of the download is <a>, but <b> is recorded in catalog/attack-source.ts. The catalog was not changed.` |
| Unexpected form | `The source data does not have the expected form: <problem>. The catalog was not changed.` |

The module runs the command only when it is started directly, as `ocsf/update.ts` does. The tests call `updateCatalog()` with a made-up source, a temporary folder and their own `get`, so they need no network.

`.gitignore` gets `enterprise-attack*.json` and `catalog/*.tmp`. The command leaves neither, but a person may download the file by hand, and a killed process can leave the second.

### `catalog/reduce.ts`

```ts
/** Pure: the same bundle always gives the same result. Throws an error that names the first problem. */
export function reduce(bundle: unknown, source: AttackSource): AttackData;
```

It takes objects of the type `attack-pattern`, the tactics, and the links `subtechnique-of` and `revoked-by`, and ignores all others. `revoked` is checked before `x_mitre_deprecated`. It stops when:

- the bundle has no list of objects, or its collection has another version than the source;
- a technique has no ID of the form `T1234` or `T1234.001`, no name, or the ID of another one;
- an active technique has no tactic, no official page or no description;
- a tactic of a technique is not in the data;
- a sub-technique has no parent, or its parent is not an active technique;
- a revoked technique has no replacement or more than one, its replacements form a loop, or they end in a technique that is not active;
- a suggestion for a deprecated technique does not lead to an active technique.

**Order.** Techniques, revoked, deprecated and tactics are sorted by ID with a plain comparison of characters, not by locale. The tactics of one technique are sorted by ID too. The file has no date. Together this gives AC-4.

**Description.** The first paragraph, with these changes in this order: citations and the spaces before them are removed; links keep their text; the tags `<code>`, `<b>` and `<br>`, backticks and `**` are removed; `&lt;`, `&gt;` and `&amp;` are decoded; runs of blanks become one. Other text in angle brackets is a placeholder and stays.

## 2. The generated file (AC-5, AC-6, AC-19)

`catalog/attack.json`, indented by two, with a line break at the end:

```ts
interface AttackData {
  source: { name: string; version: string; url: string; sha256: string };
  copyright: string;
  licenseFile: string;
  tactics: { id: string; name: string; shortName: string }[];
  techniques: { id: string; name: string; tactics: string[]; parentId: string | null; url: string; description: string }[];
  /** `replacedBy` is the technique that is active today, also when there were steps between. */
  revoked: { id: string; name: string; replacedBy: string }[];
  deprecated: { id: string; name: string; suggestions: string[] }[];
}
```

A chain of replacements is resolved in the build, where a loop is an error. The lookup then needs one step and cannot loop.

`catalog/ATTACK-LICENSE.txt` is `LICENSE.txt` of the tag `v20.2`, byte for byte (SHA-256 `738144f7fb054722a4ef9d3367c51710341dc12fc574c6ac3a41daaaecd8bf5e`). A test compares the checksum, and finds `copyright` in the file. The Docker image gets it with the folder `catalog`.

## 3. Loading and joining (AC-8, AC-14, AC-24)

`ttc.json` is not edited. A test compares its SHA-256 with `1a96446a35fb5853c0f80435f1a1a3b613f9e4a2d1c3f74e4f952e31b80df99e`, which proves AC-24 for the stored data. The comparison of answers in section 6 proves it for what is returned.

`loadCatalog()` reads both files once, with `readFileSync(path, "utf-8")` as the check of the server's code demands, and returns:

```ts
interface LoadedCatalog {
  attack: AttackData;
  aws: Catalog;                          // ttc.json as it is
  active: Map<string, AttackTechnique>;
  revoked: Map<string, RevokedTechnique>;
  deprecated: Map<string, DeprecatedTechnique>;
  awsOnly: Map<string, Technique>;       // the 32 IDs that are in no group of attack.json
  awsByCurrentId: Map<string, Technique>; // T1685.002 -> the entry T1562.008
  awsByEvent: Map<string, Technique[]>;  // lower case, in today's order
}
```

The unused parameter `path` of the old functions goes away, and so do `techniqueById`, `techniquesForEvent` and `techniquesForTactic`. `lookup.ts` replaces them.

## 4. The answers (AC-8 to AC-17)

```ts
// catalog/lookup.ts
export function lookUpTechnique(id: string): TechniqueAnswer;
export function lookUpEvent(event: string): { techniques: CatalogTechnique[] };
export function lookUpTactic(id: string): TacticAnswer;
```

IDs are trimmed and put in upper case. Events are compared in lower case as today, and are now trimmed too.

### One technique

An active technique has these fields, and keeps the names that the answers have today:

| Field | From |
|---|---|
| `id`, `name`, `tactics[]` with `shortName`, `name` and `id`, `parentId`, `description`, `mitreUrl` | `attack.json` |
| `source`: `"mitre"`, `attackVersion`: `"20.2"` | `attack.json` |
| `cloudtrailEvents`, `awsServices`, `detection`, `mitigation`, `ttcUrl` | The AWS entry of this ID. Left out when there is none |
| `guidanceSource`: `"aws-ttc"` or `"hand-written"` | The AWS entry. The 8 entries with the source `mitre` are `hand-written`, because `catalog/README.md` says that a person wrote their guidance and MITRE did not |
| `idChanged` | Only when the question led here through a revoked ID |

An AWS-only technique is returned exactly as it is in `ttc.json`. Its `source` is already `aws-ttc`, and it has no `attackVersion`.

### By ID

The answer keeps `query` and `technique`. The groups are tried in this order:

| ID | `technique` | Also |
|---|---|---|
| Active | The technique | |
| Revoked | The active replacement, with `idChanged`: `T1562.008 was revoked in ATT&CK and replaced by T1685.002. Use T1685.002.` | |
| Deprecated | `null` | `deprecated`: `{ id, name, suggestions: [{ id, name }] }` and `note`: `T1108 is deprecated in ATT&CK and has no official replacement. MITRE suggests the techniques in suggestions where they fit.` The last sentence only when there are any |
| AWS-only | The entry of today | |
| Other | `null` | `note`: `This ID is not in MITRE ATT&CK Enterprise 20.2 or in the AWS entries.` It does not repeat the ID, which is already in `query` |

`T1685.002` asked for directly has the AWS guidance of `T1562.008` too, but no `idChanged`. The three ways to reach a technique then agree.

### By event

`techniques` holds the entries that today's catalog links, in today's order. A revoked one becomes its replacement with `idChanged`. An event without a link gives an empty list as today. Saying "no mapping" is the next item.

### By tactic

```json
{
  "query": { "tacticId": "TA0005" },
  "tactic": { "id": "TA0005", "name": "Stealth" },
  "techniques": [{ "id": "T1014", "name": "Rootkit" }, { "id": "T1070.A001", "name": "Delete IAM Entities", "source": "aws-ttc" }],
  "note": "Each entry has only its ID and name. Look up a techniqueId for the rest."
}
```

First the active techniques by ID, then the AWS-only ones that have this tactic ID, marked with `source`. The largest tactic has 151 active techniques, which gives an answer of roughly 15,000 characters. An unknown tactic gives an empty list, no `tactic`, and the note `This tactic ID is not in MITRE ATT&CK Enterprise 20.2.`

### The tool

`tools.ts` calls one of the three functions and adds `query` in front. The description of the tool says that replaced IDs are resolved and that a tactic gives a short list. It names no vendor, which `neutral-tools.test.ts` checks. The parameters do not change.

## 5. `npm run catalog:list` (AC-18)

`list.ts` gets `export function list(args: string[], print: (line: string) => void)` and runs only when started directly. `--id` and `--event` print what `lookup.ts` answers, with `idChanged`, `note` and the suggestions. Without an argument it prints the versions, the counts and the licences of both files, then the techniques by tactic. `--events` leaves only techniques with an event.

## 6. Tests

New files in `tools/src/__tests__/`. All run offline.

| File | Covers |
|---|---|
| `catalog-update.test.ts` | Each error in section 1 with a made-up source and an unchanged file after it, two equal runs, no file left over, the ignored names (AC-1 to AC-4, AC-7, AC-22) |
| `catalog-data.test.ts` | Numbers, fields, size below 1 MB, no markup, licence, checksum of `ttc.json`, `NOTICE` and README (AC-5, AC-6, AC-19, AC-20, AC-24) |
| `catalog-lookup.test.ts` | Through an MCP client: every kind of ID, every event and every AWS entry of `ttc.json`, all 15 tactics with their length (AC-8 to AC-17, AC-24) |
| `catalog-list.test.ts` | The same answers in the command (AC-18) |
| `ocsf-isolation.test.ts` | One more case: the server reaches `catalog/lookup.ts`, but not `update.ts`, `reduce.ts` or `attack-source.ts`, and `build`, `test` and `start` do not start the download (AC-23) |

The test of every event takes its expected answers from `ttc.json` and a table of the three revoked IDs written by hand, not from `lookup.ts`.

### Existing tests that change

- **Stored results.** `npm run reference:update` rewrites them. Only `event.json` and `tactic-id.json` of `catalog_lookup` may differ, in both bundles. `technique-id.json` asks for `T1496.A007`, which is AWS-only and stays the same.
- **`before-compact-results.test.ts`** compares digests of old answers. The `event` and `tactic-id` queries of `catalog_lookup` are left out of the comparison, by name and with the reason. `answers.json` stays as it is.
- **`before-neutral-names.test.ts`** compares IDs. Only `tactic-id` is left out. The event still gives `T1098.001`.
- **`ocsf-mapping.test.ts`** needs a row in `docs/ocsf-aws-mapping.md` for each new field. It gets queries for a revoked, a deprecated and an unknown ID, so that every form is checked.

`demo/tour.mjs` reads only `techniques[].id`. Its four events link to no revoked ID, so its output stays the same.

## 7. Documents and licence (AC-20, AC-21)

- **`NOTICE`** names `catalog/attack.json` (reduced from ATT&CK 20.2, with what was changed), `catalog/ttc.json` and `catalog/ATTACK-LICENSE.txt`. The OCSF part stays.
- **`catalog/README.md`** is written again: the two data files and what each holds, the command, how to upgrade, the answers, and the licences. MIT-0 covers the code and the AWS entries, and MITRE's own licence covers MITRE's material in both files. It no longer says that the evaluation suite uses the catalog, because no code there does.
- **`README.md`, `docs/ARCHITECTURE.md`, `workflow/README.md`** say that the techniques come from ATT&CK 20.2, and that the AWS links and guidance are in `catalog/ttc.json`.
- **`workflow/guidance/aws.md` does not change.** `list_sources` returns its text, so AC-26 forbids it, and what it says stays true.
- **The prompt does not change.** Its tactic names belong to `20261227-current-tactics`.

## Data flow

1. **Build, by hand:** download, checksum, parse, check the form, reduce, sort, replace `attack.json`. The maintainer reviews the difference in Git.
2. **Server:** the first lookup reads both files and keeps them in memory.
3. **Lookup:** clean the ID, find its group, join the AWS entry, add what changed. The answer leaves through the one exit of all tools, which hides secrets as before.

## Decisions

None is project-wide: there is no new package or service, and each can be undone by rebuilding or by editing one module.

1. **Two files, joined when loaded.** One merged file would mix two licences, and each rebuild would have to carry the AWS texts through. With two, AC-24 is a checksum, and the next item can move `ttc.json` without touching the official data.
2. **The first paragraph as the description.** The first sentence alone is often too general to tell two techniques apart, and a cut at a fixed length breaks sentences. The first paragraph is whole and fits well below 1 MB.
3. **The address uses the tag `v20.2`, not `master`.** Files on `master` can move. The checksum protects the content in both cases, but only the tag keeps the command working.
4. **The replacement is resolved in the build.** Following steps in the lookup would need a guard against loops in the server.
5. **AWS fields are left out when there is no AWS entry.** An empty `detection` could be read as "cannot be detected".
6. **`idChanged` is on the technique, not on the answer.** One event can link to a revoked and an active technique, and the text must say which one changed.
7. **The official name and description win over the AWS ones.** AC-8 asks for the official name. Four names differ, such as `Cloud Storage Discovery`, now `Cloud Storage Object Discovery`. The old texts stay in `ttc.json`.

## Non-functional requirements

- **Security:** the download uses HTTPS without credentials, and its checksum is compared before it is parsed. The output path is fixed. Text from the source is only stored. No authentication, sensitive data or infrastructure is involved, so no security confirmation is needed. `read-only-code.test.ts` keeps `fetch` and writes out of everything that the server loads.
- **Size:** about 0.5 MB for `attack.json`, and far below 50,000 characters for each tactic.
- **Performance:** two files of together less than 1 MB are read once for each server.
- **Compatibility:** `fetch`, `AbortSignal.timeout` and `renameSync` are in Node.js 22 on macOS and Linux.
- **Accessibility:** no user interface. The command prints plain text.

## Risks

- **MITRE moves or changes the file.** The command stops and says so, and the committed catalog keeps working.
- **An upgrade brings an unknown form.** `reduce()` stops at each rule in section 1. The counts in `catalog-data.test.ts` fail until someone changes them on purpose.
- **Two AWS entries lead to one technique after an upgrade.** One would hide the other. A test in `catalog-lookup.test.ts` fails when an AWS entry is not reached.
- **Some AWS-only entries name a revoked parent.** `T1562.A001` has the parent `T1562`, as today (AC-14). A lookup of `T1562` leads to `T1685`. The next items own these entries.
- **A left-out comparison hides another change.** Only the named catalog queries are left out, and `catalog-lookup.test.ts` compares all events and guidance with `ttc.json`.

## Coverage of the criteria

| Criteria | Section |
|---|---|
| AC-1 to AC-4, AC-7, AC-22, AC-23 | 1, 6 |
| AC-5, AC-6, AC-19 | 2 |
| AC-8 to AC-17 | 3, 4 |
| AC-18 | 5 |
| AC-20, AC-21 | 7 |
| AC-24 | 3, 6 |
| AC-25 | No file of the answer keys, the samples or the scorer changes. `score.test.ts` covers the scores |
| AC-26 | 4, 6. `unchanged-behaviour.test.ts` has the arguments |

## Open decisions

Nothing open
