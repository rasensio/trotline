# Design: use the current ATT&CK tactics everywhere

Only names in data and text change: in `catalog/ttc.json`, the prompt, two report formats, three answer keys, two good sample reports and four documents. No code of the server, the scorer or the catalog changes. A new test compares all these files with the 15 tactics in `catalog/attack.json`, so they cannot drift apart again.

No architecture diagram is added: there is no new service, store, data flow or boundary.

## Existing code this builds on

Read in this branch at `d4becf2`. Outside `.aidlc/` it is the same as `6d6ac18`.

| File | Today | Change |
|---|---|---|
| `catalog/attack.json:32`, `:82` | The 15 current tactics, each with ID, name and short name | Not changed. It is the one list that everything is compared with |
| `catalog/load.ts:72-76` | Finds the current technique of each AWS entry, and collects the 32 AWS-only ones | Not changed. The tests use its result |
| `catalog/lookup.ts:67-69` | Returns an AWS-only entry with the tactics of `ttc.json` | Not changed. It gives the new tactics once the data has them (AC-5) |
| `catalog/lookup.ts:114-127` | Lists AWS-only entries under a tactic by the ID in `ttc.json` | Not changed, for the same reason (AC-6) |
| `adapters/claude-code/compose-prompt.sh` | Writes `prompt.md` from `workflow/` | Run again, not changed |
| `tools/src/__tests__/mapping-packs.test.ts:106-118` | Proves by checksum that `ttc.json` is otherwise as it was | Extended: puts the old tactics back too |
| `tools/src/__tests__/workflow-safeguards.test.ts` | Compares each safeguard with the prompt | Not changed. It fails until SG-053 has the new words |
| `tools/src/__tests__/generated-prompts.test.ts` | Fails when `prompt.md` is stale | Not changed |
| `evaluation/score.ts:84-103` | Accepts a report that has the technique ID or the tactic of an expected item | Not changed (AC-14) |

No existing code compares the tactics of these files. The test is new.

## What was measured

The rule of AC-4 was tried with a throwaway script on the files of today.

- It gives exactly one of the two tactics for each of the 21 entries: Stealth for 7 and Defense Impairment for 14.
- Every other tactic in `ttc.json` already has an ID, name and short name that belong together.
- `ttc.json` is exactly `JSON.stringify(data, null, 2)` with a line break at the end, so a script can rewrite it without changing its form.
- With the replacement of AC-8, every item of the three keys has a tactic that the catalog gives for its technique.
- Each of the three keys and the two good reports has the old tactic once and the old ID once. None has "Defense Impairment", and only the sentence of the demo key that goes away has `T1685.002`. So the change can be undone without doubt.
- No stored reference result names the old tactic, so none changes (AC-15).

## 1. The AWS part of the catalog (AC-4, AC-5, AC-6, AC-13)

In each of the 21 entries, the tactic object with `TA0005` is replaced in its place. The order of the tactics stays.

| New tactic object | Entries |
|---|---|
| `stealth`, `Stealth`, `TA0005` | `T1070`, `T1070.A001`, `T1078`, `T1078.004`, `T1078.A001`, `T1078.A002`, `T1535` |
| `defense-impairment`, `Defense Impairment`, `TA0112` | `T1484`, `T1484.002`, `T1562`, `T1562.007`, `T1562.008`, `T1562.A001`, `T1578`, `T1578.001`, `T1578.002`, `T1578.003`, `T1578.005`, `T1666`, `T1666.A001`, `T1666.A002` |

The edit is made once with a script that is not committed. Descriptions, IDs, `parentId` and `metadata` stay as they are.

## 2. The prompt and the report formats (AC-1, AC-2, AC-3, AC-16)

Both lists use the order of the ATT&CK matrix, which the prompt already follows:

> Reconnaissance, Resource Development, Initial Access, Execution, Persistence, Privilege Escalation, Stealth, Defense Impairment, Credential Access, Discovery, Lateral Movement, Collection, Command and Control, Exfiltration, Impact

- **`workflow/system-prompt.md:293-296`:** the list after "Structure findings using the tactics of the technique catalog:".
- **`workflow/schemas/technique-coverage.md:14-16`:** the list in brackets after "a MITRE ATT&CK tactic". "etc." goes away, because the list is complete.
- **`workflow/schemas/timeline.md:45`:** the row "Turn off audit logging" gets Defense Impairment.
- **`adapters/claude-code/prompt.md`:** written again by `./adapters/claude-code/compose-prompt.sh`.

All other words stay.

## 3. Answer keys and samples (AC-7 to AC-11)

In the one item of each file, "Defense Evasion" becomes "Defense Impairment" and `T1562.008` becomes `T1685.002`:

- `evaluation/answer-keys/sample-incident.json:156-157`, `demo-incident.json:27` and `northgate-incident.json:24`
- `evaluation/samples/sample-incident-good.md:46` and `northgate-incident-good.md:49`

The demo key also loses the sentence "Current ATT&CK uses T1685.002; the bundled catalog still uses this ID." and the blank before it. These files are edited by hand, because the keys differ in how they are formatted.

## 4. Documents (AC-12)

- **`evidence/sample-incident/README.md`:** `:36` says "Defense impairment". `:116` says Defense Impairment and "T1685.002 Disable or Modify Cloud Log", which is the official name.
- **`docs/workflow-safeguards.md:619`:** the "New words" of SG-053 become the new sentence of the prompt. "Old words" stays.
- **`catalog/README.md`, after the table of files:** says that the tactics in `ttc.json` were updated to those of ATT&CK 20.2, that Stealth and Defense Impairment replaced Defense Evasion, and that an AWS-only technique has the one of its current parent. The row "A snapshot. No command rebuilds it" stays true.
- **`docs/ARCHITECTURE.md:65-67`:** says today that the parent or the tactic name of an AWS-only technique can be out of date. Now only the parent ID can be. AC-12 does not name this file, but the sentence would become false.

## 5. Tests

### `tools/src/__tests__/current-tactics.test.ts` (new)

It takes the 15 tactics and the techniques from `loadCatalog()`. Small functions inside the file return a list of problems, one line each with the file and the wrong name:

```ts
/** The tactics after the words that introduce the list. Throws when the words are not there. */
function listedIn(text: string, list: RegExp): string[];
/** The cells of every column "Tactic" in the Markdown tables of a text. */
function tacticCells(text: string): string[];
/** What is wrong with the technique and tactic of each expected item. */
function keyProblems(name: string, key: AnswerKey): string[];
/** Finds the old name in any letter case, also with a hyphen or across a line break. */
const OLD_NAME = /defen[sc]e[\s_-]+evasion/i;
```

| Test | Criteria |
|---|---|
| The prompt and `technique-coverage.md` list exactly the 15, each once | AC-1 |
| Every cell of a "Tactic" column in `workflow/schemas/` is one of the 15, or "—" for an event without a tactic | AC-1 |
| Every tactic object in `ttc.json` is equal to the one in `attack.json`: ID, name and short name | AC-1 |
| Every tactic in every key is one of the 15 | AC-1 |
| No file under `workflow/`, `adapters/`, `evaluation/answer-keys/` or `evaluation/samples/`, and no tactic field of the catalog, has the old name | AC-2 |
| The row "Turn off audit logging" of the timeline has Defense Impairment | AC-3 |
| Each of the 21 entries has its tactic from the table in section 1, which is written by hand in the test, and that is the one that `attack.json` gives its current technique or parent | AC-4 |
| `catalog_lookup`, asked through an MCP client, gives the 6 their full list of tactics, written by hand | AC-5 |
| `catalog_lookup` for `TA0005` and `TA0112` lists each of the 6 under the right one only | AC-6 |
| Every technique in every key is active or AWS-only, and has its tactic in the catalog | AC-7 |
| The item of each key has the new pair, and the demo key does not have the removed sentence | AC-8 |
| The documents of section 4 say what they should, and "Old words" of SG-053 still has the old name | AC-12 |

Folders are read from disk, so a new key or report format is checked without a change here. The checks also run on made-up faults: a missing tactic, an extra one, the old name across a line break, an ID with the wrong name, and a revoked, deprecated or unknown technique or a wrong tactic in a key. This shows that they can fail.

### `evaluation/__tests__/current-names.test.ts` (new)

- **AC-9:** both good reports pass with their key, and every dimension is 100.
- **AC-10:** the weak report still has the SHA-256 of `6d6ac18`, and fails.
- **AC-11:** the test puts the old tactic, the old ID and the sentence of the demo key back, and compares the SHA-256 with that of the file at `6d6ac18`:

| File | SHA-256 at `6d6ac18` |
|---|---|
| `answer-keys/sample-incident.json` | `7af5a7f1151c6f66063bc0dece64ab530cfbc1fa88da64534e9e5787be15a983` |
| `answer-keys/demo-incident.json` | `bc0bba75c84ad654c697525d6487b4a41a471f1dcf282f0709101cd577b45e28` |
| `answer-keys/northgate-incident.json` | `a150d76cf1a7992798b2a4a66d836002e2e8838c89ce04fbd6ea989d7e602fe5` |
| `samples/sample-incident-good.md` | `b21269cb96d47450dead658c7d8a6632c98f50a8ed3dbb830eee250431d55468` |
| `samples/northgate-incident-good.md` | `ac691694caeb981f15deec6c0e491c6bd87a5af017917a36d201a9f2b19ed2e4` |
| `samples/sample-incident-weak.md`, nothing put back | `a648a9e9c43ee91de5c637316a6b3c55bd6cc84a8985fce25455d439712fb4b1` |

### `mapping-packs.test.ts` (extended, AC-13)

Before it compares the checksum, the test replaces every tactic object with `TA0005` or `TA0112` by the old one. No entry had `TA0112` before, so this gives the old file exactly. The expected checksum does not change.

### What no test holds (AC-14 to AC-17)

`git diff --stat 6d6ac18` shows that `attack.json`, the packs, the scorer, the stored results and the evidence data are not changed. The diff of `workflow/` shows that only tactic names changed. The testing phase records both, and `npm run build` and `npm test` without a network connection. Tests that already exist compare the stored results and the ten tools.

## Design decisions

1. **The catalog is the list, and the other files are compared with it.** The alternative was a list in a shared file from which the prompt is generated. That adds a build step to a text that people read and edit, for a list that changes about once a year. A test finds a difference just as surely.
2. **The data changes, not the lookup.** The alternative was to replace the old tactic when `ttc.json` is loaded. Then the file would still have the old name, which AC-1 and AC-2 rule out, and the rule would stay in the code forever.
3. **Checksums prove that only names changed.** The alternative was to read the old files from git. CI checks out only the newest commit, so that would fail there.
4. **The 21 tactics are written by hand in the test, and also compared with the rule.** With the rule alone, a mistake in the rule would be in the data and in the test. The table alone would not show why each value is right.
5. **The two kinds of test are in two files.** The first guards the files for good. The second proves this one change, and a later change of a key can remove it without touching the guard.

None of these is a one-way door, a new dependency or a new service, so none goes to the decision register.

## Non-functional requirements

- **Security:** only names in data and text change. There are no credentials, no new input, permission or tool, and no network access, so no security confirmation is needed. No safeguard of the prompt loses words.
- **Compatibility:** `catalog_lookup` keeps its form. `T1562.008` still gives `T1685.002` with `idChanged`, which an existing test checks. An agent that looks up one of the 6 AWS-only techniques sees another tactic name, which is the purpose.
- **Performance:** the prompt grows by two tactic names, and the format by a few more.
- **Accessibility:** there is no user interface.

## Risks

| Risk | Mitigation |
|---|---|
| The good report and its key change together, so a pass proves little | The checksums of AC-11, and the check of the keys against `attack.json`, which does not change |
| A list in the prompt is worded differently later, and the test no longer finds it | `listedIn` throws when it does not find the list, so the test fails instead of passing on nothing |
| Stage 4 changes a key on purpose, and the checksum test fails | A comment in that test says that it proves this change only, and can be removed then |
| The script changes more of `ttc.json` than the tactics | The checksum test of `mapping-packs.test.ts` |

## Coverage of the criteria

| Criteria | Section |
|---|---|
| AC-1, AC-2 | 1, 2, 3 and 5 |
| AC-3, AC-16 | 2 |
| AC-4, AC-5, AC-6, AC-13 | 1 |
| AC-7 to AC-11 | 3 |
| AC-12 | 4 |
| AC-14, AC-15, AC-17 | 5 |

## Open decisions

Nothing open
