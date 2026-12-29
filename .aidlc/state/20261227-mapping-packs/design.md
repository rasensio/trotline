# Design: move event-to-technique links into mapping packs

The 138 AWS links move from `catalog/ttc.json` into `catalog/packs/aws.json`. One list, `catalog/packs.ts`, names the packs to load. `catalog/load.ts` indexes their links, and `catalog/lookup.ts` answers from those indexes. The lookup also says when an event has no mapping and labels the 32 techniques that are not in ATT&CK. A test checks every pack in `catalog/`.

```
catalog/packs.ts (list of packs) --> catalog/packs/aws.json, later one more file per source
                                              |
catalog/attack.json + catalog/ttc.json --> catalog/load.ts --> catalog/lookup.ts --> catalog_lookup, npm run catalog:list
```

No architecture diagram is added: there is no new service, store or boundary, and the packs are read by the module that reads the catalog today.

## Existing code this builds on

Read in this branch at `982897a`.

| File | Today | Change |
|---|---|---|
| `catalog/load.ts:15-24` | `readData()` finds and parses a file of the catalog | Not changed. It reads the packs too |
| `catalog/load.ts:48-70` | Joins both files and builds `awsByEvent` from `cloudtrailEvents` | Extended: builds the indexes from the packs |
| `catalog/lookup.ts:18-52` | Makes the answer for a technique, with `idChanged` for a revoked ID | Extended: events come from the packs, and the 32 get their label |
| `catalog/lookup.ts:76-79` | `lookUpEvent()` gives an empty list for an unknown event | Extended: adds `noMapping` |
| `catalog/types.ts` | Types of the two files and of the answers | Extended |
| `catalog/list.ts` | Prints what `lookup.ts` answers | Extended: prints the label and the "no mapping" text |
| `tools/src/tools.ts:570-576` | Description of `catalog_lookup` | Two sentences are added. The code of the tool does not change |
| `tools/src/__tests__/vendor-names.ts:34` | Collects the known calls from `cloudtrailEvents` of `ttc.json` | Collects them from the loaded links |

No existing code describes or checks a link. The pack format, `packs.ts` and the check are new.

## What was measured

- `ttc.json` is exactly `JSON.stringify(data, null, 2)` with a line break at the end. Taking `cloudtrailEvents` out of all 85 entries and putting the lists back before `awsServices` gives the SHA-256 of today, `1a96446a35fb5853c0f80435f1a1a3b613f9e4a2d1c3f74e4f952e31b80df99e`. So one test can prove that nothing else changed.
- 138 links, 130 events, 40 entries with events. No two events differ only in letter case.
- Each of the 40 entries has a `ttcUrl`, so each link has a page to refer to.
- No two entries of `ttc.json` lead to the same current technique.
- All 32 extension entries have the source `aws-ttc` and no `mitreUrl`.

## 1. The pack format (AC-1, AC-2)

A pack is a JSON file in `catalog/packs/`, one per source:

```json
{
  "description": "What the events of this pack are and where its links come from.",
  "license": "MIT-0",
  "entries": [
    {
      "source": "cloudTrail",
      "event": "cloudtrail:StopLogging",
      "technique": "T1685.002",
      "reason": "Stops a trail from recording, so later calls are missing from its log.",
      "reference": "https://aws-samples.github.io/threat-technique-catalog-for-aws/Techniques/T1562.008.html",
      "formerTechnique": "T1562.008"
    }
  ]
}
```

```ts
export interface MappingEntry {
  /** The log that records the event, e.g. "cloudTrail". */
  source: string;
  /** The whole name of the event. Letter case and blanks around it do not matter. */
  event: string;
  /** An active ATT&CK technique, or one of the 32 extensions. */
  technique: string;
  /** What the event does that fits the technique. */
  reason: string;
  /** Where the link comes from. */
  reference: string;
  /** Only when the reference names an ID that ATT&CK replaced by `technique`. */
  formerTechnique?: string;
}
export interface MappingPack { description: string; license: string; entries: MappingEntry[] }
```

The first five fields are required. `description` and `license` are for readers and are not checked.

`catalog/packs.ts` holds the registration and nothing else:

```ts
/** The mapping packs that are loaded, by file name in catalog/packs/. A new pack needs one line here. */
export const PACKS: string[] = [
  "aws.json",
];
```

The order of `PACKS`, then the order of the entries, is the order of the answers.

## 2. The AWS pack (AC-4, AC-5, AC-6)

**Order.** The entries follow the order of the entries in `ttc.json`, and within each the order of its event list. This gives today's order both by event (AC-17) and by technique (AC-18).

**IDs.** `technique` is the current ID. The 8 links of `T1562.007` and the 7 of `T1562.008` also have `formerTechnique`.

**References.** `reference` is the `ttcUrl` of the entry that listed the event.

**Reasons.** Each of the 138 has its own text, written by these rules:

- It says what the call does, and which part of the technique that fits. It does not say that the call is malicious.
- It uses only what the call's name and purpose say and what `description` and `detection` of the entry in `ttc.json` say.
- Where the fit is indirect, it says so plainly. For `account:GetRegionOptStatus` it is that the call shows whether a region is enabled, not that it enables one.
- It is short, one or two sentences, without "the TTC lists it", which the reference already says.

**`ttc.json`.** The field `cloudtrailEvents` is removed from all 85 entries, also where the list is empty. Nothing else changes. `metadata.counts.withCloudtrailEvents` stays, because AC-5 keeps the rest of the file: it describes the snapshot. No code reads it any more, and `README.md` says so.

**The stored copy.** `tools/src/__tests__/fixtures/ttc-events.json` holds the lists of `ttc.json` at `1cd87c4`, by the ID of the entry: `{ "T1562.008": ["cloudtrail:DeleteTrail", ...] }`. It is made from `git show 1cd87c4:catalog/ttc.json`, not from the pack. The checksum test of section 6 needs these lists to give today's file again, so a wrong copy fails too.

## 3. Loading (AC-2, AC-3)

`LoadedCatalog` loses `awsByEvent` and gets:

```ts
/** By event, trimmed and in lower case. Each technique once, in the order of the packs. */
linksByEvent: Map<string, MappingEntry[]>;
/** By current technique ID, then by source: the events as the packs write them. */
eventsByTechnique: Map<string, Map<string, string[]>>;
```

When two packs link the same event to the same technique, the first link stays in `linksByEvent`, unless only the later one has `formerTechnique`: then that one takes its place, so the order of the packs does not decide about `idChanged`. `eventsByTechnique` keeps both, because their sources differ.

Loading does not check a pack. The test in section 6 does, before a pack is merged. A link to an unknown technique is left out of the answer, as today.

## 4. The answers

### Events of a technique (AC-11, AC-17, AC-18)

`cloudtrailEvents` stays where it is in the answer, with the events whose source is `cloudTrail`. It is there when the technique has an AWS entry, also when it is empty, as today.

Events of other sources go into a field of their own, which is left out when there are none:

```ts
otherEvents?: { source: string; events: string[] }[];
```

With the AWS pack alone it never appears, so today's answers do not change. It is there so that a second source needs no change to the lookup or the types (AC-2).

### The label of the 32 (AC-10, AC-11)

An answer with an extension has the field `extension`, directly after `name`:

> Extension to ATT&CK, not an official ATT&CK technique. Do not cite this ID as MITRE's.

It is in all three kinds of answer: by ID, by event, and in the short list of a tactic. It is a constant in `lookup.ts`, added to every technique in `awsOnly`. An official technique never has the field. `source`, `parentId` and the other fields stay as they are.

### An event without a mapping (AC-7, AC-8)

```json
{
  "query": { "event": "iam:AttachUserPolicy" },
  "techniques": [],
  "noMapping": "No mapping pack links this event to a technique. This does not mean that the event is harmless: judge it by the evidence."
}
```

`noMapping` is there exactly when `techniques` is empty. It does not repeat the event, which is in `query`. Names such as `__proto__` get it too, because the index is a `Map`.

### A replaced ID (AC-17)

`lookUpEvent()` makes `idChanged` from `formerTechnique` of the link, with the text of today. A link of another pack to `T1685.002` has no `formerTechnique`, so its answer has no `idChanged`, unless the AWS pack links the same event with `formerTechnique`. A lookup by ID does not use this field.

### Signatures

```ts
export function lookUpTechnique(id: string): TechniqueAnswer;                 // as today
export function lookUpEvent(event: string): EventAnswer;                      // { techniques: CatalogTechnique[]; noMapping?: string }
export function lookUpTactic(id: string): TacticAnswer;                       // entries get `extension?: string`
```

`Technique` is the stored form without `cloudtrailEvents`. `ExtensionAnswer` is `Technique` with `extension`, `cloudtrailEvents` and `otherEvents`, and `CatalogTechnique` becomes `AttackTechniqueAnswer | ExtensionAnswer`.

### The tool (AC-9, AC-19)

The description of `catalog_lookup` gets: "An event can have no mapping, and noMapping says so: that does not mean that it is harmless. A technique with extension is not an official ATT&CK technique." It names no vendor. The three arguments do not change.

## 5. `npm run catalog:list` (AC-15)

- `--event` prints `noMapping` under the line with the number of techniques.
- A technique prints `extension` on a line of its own, also in the list by tactic.
- A technique prints its `otherEvents` with their source, and `--events` keeps a technique that has events of any source.
- The summary counts the links and events of each pack from the loaded data, and no longer reads `withCloudtrailEvents`.

## 6. The check and the tests

`tools/src/__tests__/check-packs.ts` is a helper for tests, like `read-only-code.ts`. The server does not load it.

```ts
/** What is wrong with a pack, one line for each problem. Empty when it is right. */
export function packProblems(name: string, pack: unknown, catalog: Pick<LoadedCatalog, "active" | "revoked" | "deprecated" | "awsOnly">): string[];
```

| Fault | Message |
|---|---|
| No list `entries` | `aws.json: has no list "entries"` |
| A part is missing, not text, or blank | `aws.json, entry 3 (iam:CreateUser): has no reason` |
| Revoked | `aws.json, entry 3 (iam:CreateUser): T1562.008 is revoked. Use T1685.002` |
| Deprecated | `aws.json, entry 3 (iam:CreateUser): T1108 is deprecated` |
| Unknown | `aws.json, entry 3 (iam:CreateUser): T9999 is unknown` |
| Same source, event and technique twice, compared as the lookup compares | `aws.json, entry 9 (iam:CreateUser): repeats entry 3` |
| `formerTechnique` was not replaced by `technique` | `aws.json, entry 3 (iam:CreateUser): T1562.008 was not replaced by T1136.003` |

The test runs it on every `.json` file in `catalog/` and its folders except `attack.json` and `ttc.json`. It reads the folder and not `PACKS`, so it finds a pack that nobody registered (AC-14).

| Test file | Covers |
|---|---|
| `mapping-packs.test.ts` (new) | Every pack is right, and each fault in the table is found in a made-up pack (AC-12 to AC-14). The AWS pack equals the stored copy, link by link and in order (AC-4). Each reference is the page of its entry, and no two reasons are equal (AC-6). `ttc.json` has no `cloudtrailEvents`, and gives today's checksum with the stored lists put back (AC-5). The example in `README.md` passes the check (AC-1) |
| `mapping-packs-source.test.ts` (new) | A made-up pack for a second source, in `fixtures/packs/`. The test replaces only `catalog/packs.ts`, which is the one line a real pack needs (AC-2). It links an event that the AWS pack has too (AC-3), a technique without an AWS entry, and `T1685.002` without `idChanged` |
| `catalog-lookup.test.ts` | Expected events now come from the stored copy. New cases for `noMapping` and `extension` by ID, event and tactic (AC-7, AC-8, AC-10, AC-11, AC-17, AC-18) |
| `catalog-list.test.ts` | The same in the command (AC-15) |
| `catalog-data.test.ts` | The checksum of `ttc.json` moves to `mapping-packs.test.ts`. The tests of the documents and `NOTICE` cover the pack (AC-16) |
| `neutral-tools.test.ts`, `unchanged-behaviour.test.ts` | No check changes. They check the wording and arguments of the ten tools (AC-9, AC-19) |
| `score.test.ts` | No check changes (AC-20) |

### Other tests that change

- **`ocsf-isolation.test.ts:30`** lists the files of `catalog/` that the server loads. It gets `catalog/packs.ts`.
- **`ocsf-mapping.test.ts`** needs a row in `docs/ocsf-aws-mapping.md` for `noMapping`, `techniques[].extension` and `technique.extension`. It gets a query for an event without a mapping. `otherEvents` gets no row yet: the test refuses a row for a field that no answer has.
- **`before-compact-results.test.ts`** compares a digest of the answer for `T1496.A007`. The line with `extension` is taken out before the comparison, as `withoutMark` does for another line. This also proves AC-11 for that answer.
- **Stored results.** `npm run reference:update` may change only `technique-id.json` and `tactic-id.json` of `catalog_lookup`, in both bundles. `event.json` asks for `iam:CreateAccessKey` and stays the same.

## 7. Documents (AC-1, AC-16)

- **`catalog/README.md`**: the format with an example, how an event is matched, the steps to add a pack (write the file, add the line, run `npm test`), the new parts of the answer, and the list of files.
- **`README.md`, `docs/ARCHITECTURE.md`**: the links are in mapping packs, and the guidance is in `ttc.json`. An event can have no mapping, and extensions are labelled.
- **`docs/ocsf-aws-mapping.md`**: the rows above.
- **`workflow/README.md:66-68`** says that the links are in `ttc.json`, so it is corrected too. It is not part of the prompt.
- **`NOTICE`**: `catalog/packs/aws.json` is derived from the TTC. The line comes in the same commit as the pack.

`workflow/system-prompt.md` and `workflow/guidance/aws.md` do not change.

## Design decisions

1. **One list registers the packs.** The alternative was to load every file in the folder, which needs no line at all. Then any file dropped into the folder would change the answers, and the server would need a permission to list folders that `read-only-code.ts` refuses today.
2. **`formerTechnique` is part of the entry.** The alternative was to find the old ID through the AWS entry in `ttc.json`. Then a link from another source to `T1685.002` would also claim that its ID was replaced, which is wrong.
3. **`source` is in each entry.** The alternative was one `source` for the whole file, which is shorter. AC-1 and AC-13 ask for it in each entry, and it decides whether an event is in `cloudtrailEvents` or `otherEvents`.
4. **Events of other sources get their own field.** The alternatives were to put them into `cloudtrailEvents`, which would be false, or to leave them out, so that the next source would have to change the lookup. SRC-002 forbids that.
5. **The check runs in the tests and not in the server.** The packs ship with the repository, so a fault is found before a merge. A check at start could only stop an investigation.
6. **The label is a sentence.** The alternative was `official: false`. The reader is a language model that writes reports, and a sentence says what to do with the ID.

None of these is a one-way door, a new dependency or a new service, so none goes to the decision register.

## Non-functional requirements

- **Security:** an event name is only a key of a `Map`. The file names of packs come from code, never from a request. Packs are JSON and hold no code. There are no credentials, no new permissions and no network access, so no security confirmation is needed.
- **Compatibility:** `techniques` is always a list. The new fields are additions.
- **Performance:** one more file of about 60 KB is read once, at the first lookup.
- **Accessibility:** there is no user interface. The command gives the label and "no mapping" as text, not by colour or sign.
- **Offline:** nothing is downloaded (AC-21).

## Risks

| Risk | Mitigation |
|---|---|
| A link is lost or changed in the move | The test compares all 138 with the stored copy, and the checksum proves the copy |
| A reason claims too much | The rules in section 2. The tests see only that a reason is there and is not repeated, so the review phase compares each with the text in `ttc.json` |
| `ttc.json` changes elsewhere while the lists are removed | The checksum test fails |
| `noMapping` is ignored because it is common | It is one sentence with an instruction, and the description of the tool names it |

## Open decisions

Nothing open
