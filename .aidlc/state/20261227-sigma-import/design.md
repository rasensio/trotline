# Design: suggest mapping pack entries from Sigma rules

A new command, `npm run catalog:suggest`, reads Sigma rule files and writes a pack file with suggestions. Each suggestion has `reviewed: false` and the details of its rules. `catalog/load.ts` leaves an entry like that out of every index until the mark is `true`. The check of packs in `npm test` learns about the mark, the licence, `NOTICE` and links that two packs share.

```
rule files --> catalog/sigma-files.ts --> catalog/sigma-rule.ts --> catalog/suggest.ts --> new pack file
               (find, read, parse)        (one rule: events,        (join, compare with      |
                                           techniques, notes)        packs, print, write)    | a person reviews it,
                                                                                             | registers it in packs.ts
catalog_lookup, catalog:list <-- catalog/load.ts (only entries in use) <---------------------+
```

There is no architecture diagram: no service, store or boundary is added, and the server reads the same kind of file as before.

## Existing code this builds on

Read in this branch at `c8120a1`.

| File | Today | Change |
|---|---|---|
| `catalog/types.ts` | `MappingEntry` and `MappingPack` | Two optional fields, and the type of a rule |
| `catalog/load.ts` | Indexes every entry of the packs in `packs.ts` | Indexes only the entries in use, and keeps the others apart |
| `catalog/lookup.ts`, `catalog/list.ts` | Answer from the indexes and from `packs` | Not changed |
| `catalog/update.ts` | A command that only a person starts, with its "run only when invoked directly" part | Not changed. The new command follows its form |
| `tools/src/__tests__/check-packs.ts` | `packProblems()` checks one pack | Extended, and two functions are added |
| `tools/src/__tests__/mapping-packs.test.ts` | Runs the check on each pack in `catalog/`, and holds the sentence "The links of a source are all in one pack" | Also runs the new checks. The sentence changes (AC-22) |
| `tools/src/__tests__/ocsf-isolation.test.ts` | Lists the files of `catalog/` that the server loads | Not changed: the list stays the same (AC-16) |

No existing code reads YAML or Sigma. The three new files in `catalog/` have no seam to extend.

## 1. The parts of an entry (AC-2, AC-3, AC-6, AC-7)

```ts
export interface MappingEntry {
  // ...the fields of today
  /** `false` until a person reviewed the link. Needed only with `sigmaRules`. */
  reviewed?: boolean;
  /** The Sigma rules that the link was suggested from. */
  sigmaRules?: SigmaSource[];
}
export interface SigmaSource {
  id: string; title: string; author: string; license: string;
  /** The address of the rule, or its ID. */
  reference: string;
  /** What the reviewer has to know about how the rule selects the event. */
  notes?: string[];
}
```

A suggested entry:

```json
{
  "source": "cloudTrail",
  "event": "cloudtrail:StopLogging",
  "technique": "T1685.002",
  "reason": "",
  "reference": "00000000-0000-4000-8000-000000000001",
  "reviewed": false,
  "sigmaRules": [
    { "id": "00000000-0000-4000-8000-000000000001", "title": "Made-up rule", "author": "A. Author", "license": "not stated", "reference": "00000000-0000-4000-8000-000000000001" }
  ]
}
```

- `sigmaRules` is always a list, so that an entry from two rules keeps the ID, author and licence of both.
- A missing ID, author or licence is the text `not stated`. The licence is the rule's own, else the value of `--license`.
- `reference` of the entry is the one of its first rule.
- `formerTechnique` is never written, because a revoked technique is skipped.

The file is a pack with `description`, `license` and `entries`. Its `license` is that of the rules when all have the same, and otherwise `See each entry`.

## 2. The command

```
npm run catalog:suggest -- <file or folder>... --out <file> [--license <id>] [--rules-url <address>]
```

It is `npm run build && node dist/catalog/suggest.js`, and reads its arguments with `parseArgs` of `node:util`, which refuses an unknown option.

- `--rules-url` is the address of the folder that is given. The path of the file below that folder is added to it, each part encoded. It needs `https:` or `http:`, no user name, password, query or fragment, and exactly one path. With two paths it would be unclear which one it means.
- A wrong or missing argument, or an output file that exists, stops the command before any rule is read.
- It exits with 1 when it stopped, and with 0 when it finished, also when rules were skipped.

### Finding and reading files: `sigma-files.ts` (AC-13, AC-15, AC-17)

```ts
export interface RuleDocument { file: string; path: string; rule: Map<unknown, unknown> }
export function readRules(paths: string[]): { documents: RuleDocument[]; unread: { file: string; reason: string }[] };
```

- A folder is read with its subfolders, for files ending in `.yml` or `.yaml`. Names are sorted by code unit, so the order is the same on every machine. A symbolic link inside a folder is listed and not followed. A path that the user names is read whatever its ending. A file that is reached twice is read once.
- Only a regular file of at most 256 KB is read, and the size is compared before and after reading. The largest cost measured for a file of that size was half a second.
- The parser is `yaml` 2.9.1 with the `failsafe` schema, `mapAsMap: true` and `maxAliasCount: 100`. Every value stays text, no tag makes an object, and maps are `Map`, so a key such as `__proto__` is only a key.
- One file can hold several documents, and each is one rule. An error in one document refuses the whole file, because the parser cannot be sure where the next one starts. An empty document is ignored.
- A document is a Sigma rule when it is a map with a `title` and either `logsource` and `detection`, or `correlation`, or `filter`. A file with an old rule collection (`action`) is listed as not supported.

### Reading one rule: `sigma-rule.ts` (AC-4, AC-5, AC-8 to AC-10)

```ts
export interface SelectedEvent { service: string; name: string; notes: string[] }
export type Selected = { events: SelectedEvent[] } | { reason: string };
export function techniqueTags(rule: Map<unknown, unknown>): string[];
export function selectedEvents(rule: Map<unknown, unknown>): Selected;
```

These functions do not read files, packs or the catalog.

**Techniques.** A tag that starts with `attack.t` and a digit names a technique. Its ID is compared in capitals with the catalog: active, revoked with its replacement, deprecated, or not in ATT&CK. An extension ID such as `T1496.A007` counts as not in ATT&CK.

**Order of the checks.** No technique tag; a kind that is not supported (`correlation`, `filter`, or a condition with `|` or `near`); another log than `product: aws` with `service: cloudtrail`; no exact event name. The first that applies is the reason.

**Events.** The condition is read into a tree of `and`, `or`, `not`, brackets, `1 of`, `all of`, `them` and names with `*`. A list of conditions is joined with `or`. The tree gives a list of alternatives, each with:

- `services` and `names`: the exact values, or nothing when the alternative does not limit them;
- `more`: whether it has a condition beyond them;
- `excluded`: services and names that it rules out.

| Part of the rule | What it gives |
|---|---|
| `eventSource` or `eventName`, without a modifier or with `cased`, with one value or a list | The exact values. A value with `*` or `?`, or that is not a plain name, is an alternative of its own without a name |
| The same fields with another modifier, any other field, a keyword | `more` |
| A map, `and`, `all of` | Each alternative of one side with each of the other. Sets that both have are intersected |
| A list of maps, `or`, `1 of` | The alternatives of all |
| `not` | Moved inwards to the selections. A selection that limits only service and name goes to `excluded`. Any other only sets `more`, because the event can still match |

An event is suggested when an alternative has both an exact service and that exact name, and does not exclude it. So an event that is only in a `not` part is never suggested, and one that is selected and then excluded is not either. Names are compared without regard to letter case, as Sigma does.

A name in the condition that `detection` does not have makes the file "not a Sigma rule". More than 50 levels or 1,000 alternatives give "a kind of rule that is not supported".

**Notes.** An event gets a note in each of these cases:

| Case | Note |
|---|---|
| Every alternative that selects it has `more` | "The rule has conditions beyond the event name, so the event alone means less than the rule." |
| Its alternative names several services and several events | "The rule names several services and several events. Check that this service has this event." |
| Another alternative has no exact name | "The rule also selects events that it does not name exactly." |

### Naming the event (AC-4)

`cloudtrail.amazonaws.com` and `StopLogging` give `cloudtrail:StopLogging`: the part of the service before `.amazonaws.com`, and the name. A service without that ending is not exact.

In two cases the AWS pack uses another name than CloudTrail: `cloudwatch:DeleteLogGroup` is recorded by `logs.amazonaws.com`, and `cognito:SignUp` by `cognito-idp.amazonaws.com`. A small table, `{ logs: "cloudwatch", "cognito-idp": "cognito" }`, gives the second name to try. When a pack has the event under either name, the name of the pack is used. Otherwise it is the first name.

### Joining and writing: `suggest.ts` (AC-1, AC-7, AC-11, AC-12, AC-14)

```ts
export interface SuggestOptions { paths: string[]; out: string; license?: string; rulesUrl?: string }
/** Writes the file and prints the lists, or throws and changes nothing. */
export function suggest(options: SuggestOptions, print: (line: string) => void): void;
```

1. A link is compared by source, `eventKey` and technique, as the check of packs does.
2. A link that a registered pack has is listed with the name of the pack. This includes an entry that waits for review, with the words "not reviewed": suggesting it again would only put the same link into two packs, which `npm test` refuses.
3. Other links are written in the order in which the rules name them. Rules that share a link are joined in one entry. Two copies of the same rule with equal details are kept once.
4. The command prints the files that were not read, the rules that were skipped, the techniques that were skipped, and the links that were already there, each with its file and reason. The last lines are the numbers of AC-12. A rule counts as skipped when it gave neither a suggestion nor a link that was already there.
5. The file is written with the flag `wx`, which fails when the file exists, also when it appeared in the meantime. When writing fails halfway, the command removes the file that it made.
6. Without any suggestion no file is written, and the command says so.

The file holds no date and no path of the user's machine. Text from a rule is printed without control characters, so that it cannot steer the terminal.

## 3. Review before use (AC-18, AC-19, AC-25)

```ts
/** Whether lookups may use a link. One from a Sigma rule needs `reviewed: true`. */
export const isInUse = (entry: MappingEntry): boolean =>
  entry.reviewed === true || (entry.reviewed === undefined && !("sigmaRules" in entry));
```

It is in `catalog/load.ts`, and `loadCatalog()` applies it once, before anything is indexed. So `packs`, `linksByEvent` and `eventsByTechnique` hold only entries in use, and neither `lookup.ts` nor `list.ts` can reach another one. The rest is in a new field, `notReviewed: Map<string, MappingEntry[]>`, by the name of the pack. Only `suggest.ts` reads it.

An entry without `sigmaRules` whose `reviewed` is anything but `true` is not used either: somebody marked it on purpose. The entries of `aws.json` have neither field, so nothing changes for them.

## 4. The checks in `npm test` (AC-20, AC-22, AC-23)

`packProblems()` keeps its signature. For an entry with `sigmaRules`:

| Fault | Message |
|---|---|
| `reviewed: true` and no reason | `x.json, entry 3 (iam:CreateUser): has no reason`, as today |
| Not reviewed and no reason | None |
| `sigmaRules` is not a list with at least one rule | `...: has no Sigma rule` |
| A rule without ID, title, author or reference | `...: Sigma rule 1 has no author`. `not stated` is accepted |
| A rule whose licence is missing or `not stated` | `...: Sigma rule 1 states no licence` |
| `reviewed` is there and is neither `true` nor `false`, in any entry | `...: reviewed is neither true nor false`. Such an entry is not used, and nobody would notice why |

Two functions are new in `check-packs.ts`:

```ts
/** Links that two packs have, one line for each. */
export function repeatedLinks(packs: [name: string, pack: MappingPack][]): string[];
/** What NOTICE lacks for a pack with entries from Sigma rules, reviewed or not. */
export function noticeProblems(name: string, pack: MappingPack, notice: string): string[];
```

- `repeatedLinks` gives `aws-sigma.json, entry 2 (iam:CreateUser): repeats entry 40 of aws.json`.
- `noticeProblems` looks for the section of `NOTICE` with the heading `Detection Rule License 1.1`. It has to name `catalog/packs/<file>` and hold the address `https://github.com/SigmaHQ/Detection-Rule-License`. The message says which of the three is missing.

The test runs both on every pack in `catalog/`, registered or not.

## 5. Documents (AC-1, AC-21, AC-22, AC-24)

- **`catalog/README.md`**: a section "Suggestions from Sigma rules" with the command and an example, what is skipped, the limits, the review step by step, where to put the file (`packs/aws-sigma.json`), and the text for `NOTICE`. The table of fields gets `reviewed` and `sigmaRules`. "The links of a source are all in one pack" becomes: "A source has one pack, and can have a second one for its links from Sigma rules. No link is in both." The first JSON example stays first, because a test reads it.
- **`README.md`, `docs/ARCHITECTURE.md`**: "one per source" is corrected, with one sentence on suggestions and their review.
- **`NOTICE`**: not changed.

## 6. Tests

All rules are written for this project, with made-up IDs and authors, in `tools/src/__tests__/fixtures/sigma/`. Hostile files are made while the test runs.

| Test file | Covers |
|---|---|
| `sigma-rule.test.ts` (new) | Conditions, exclusions, notes, names and tags: AC-4, AC-5, AC-8 to AC-10 |
| `sigma-suggest.test.ts` (new) | The command on a folder: AC-1 to AC-3, AC-6, AC-7, AC-9, AC-11 to AC-15, AC-17. A check that its files import only `node:fs`, `node:path`, `node:url`, `node:util` and `yaml`, and that the server reaches none of them: AC-16 |
| `mapping-packs-review.test.ts` (new) | A made-up registered pack with entries that are reviewed, not reviewed, without the mark and with a wrong mark, looked up by ID, event and tactic and in `catalog:list`: AC-18, AC-19 |
| `mapping-packs.test.ts` | The new checks with made-up packs and notices. The text for `NOTICE` in `README.md` passes `noticeProblems`: AC-20 to AC-24 |
| Existing tests and stored results | Unchanged: AC-25 to AC-27 |

## Design decisions

1. **`yaml` 2.9.1 as a development dependency, with an exact version.** Recorded as ADR-0001 in `.aidlc/decisions/decision-register.md`, with status Proposed. It has no dependencies of its own and no known advisory on 2026-12-29. The server and the Docker image do not have it, because `npm prune --omit=dev` removes it.
2. **Entries that are not reviewed are taken out when packs are loaded.** The alternative was to filter in each lookup. Then a new lookup could forget it.
3. **The rules are a list in the entry.** The alternative was one entry for each rule, which the check refuses as a repeated link.
4. **The condition is evaluated and not searched for names.** Collecting every `eventName` in `detection` is much shorter, but it would suggest events that a rule excludes, which AC-5 forbids.
5. **Several services with several events give every pair, with a note.** AC-4 asks for one entry for each name, and the rule does not say which belong together. The note tells the reviewer to check it.
6. **The command is not part of the server.** This follows `catalog:update`.

## Non-functional requirements

- **Security:** section 2 lists the limits on files, YAML and output. Rule text is never used as a path, a command or a key of a plain object. No credentials, permissions or access rights are touched, and the output path comes only from the user. The new package is the only item for a person to accept.
- **Compatibility:** the new fields are optional. `aws.json`, the ten tools and the stored results do not change.
- **Performance:** the server filters 138 entries once. The command reads one file at a time.
- **Accessibility:** there is no user interface. The command says everything in words, without colour or signs.
- **Offline:** the command, the build and the tests use no network. `npm ci` fetches one package more.

## Risks

| Risk | Mitigation |
|---|---|
| A complex condition is read wrongly | Tests for each row of the tables in section 2. Forms that are not known are skipped, not guessed |
| The package gets an advisory later | It is a development dependency with an exact version, only one file imports it, and it can be replaced there |
| A reviewed entry loses its `sigmaRules` by hand, and so its attribution | `README.md` says to keep them. `npm test` finds a reviewed entry without them. It cannot see it when the mark was removed too |
| Two names for one event of a service that is not in the table | The link is suggested although a pack has it, and the reviewer sees it. The table gets a line |

## Open decisions

One, in `design-questions.md`: whether to accept the new package `yaml` (ADR-0001).
