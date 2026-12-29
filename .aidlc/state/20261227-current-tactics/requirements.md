# Requirements: use the current ATT&CK tactics everywhere

Source: `roadmap-item.md` (PRD requirement CAT-004, `docs/product/prd.md:216`).

ATT&CK split the tactic Defense Evasion in two. `TA0005` is now **Stealth**: hiding, for example by
deleting traces. `TA0112`, **Defense Impairment**, is new: damaging the defenses, for example by turning
off logs. This change does three things:

1. The prompt and the report formats name the 15 current tactics.
2. The AWS part of the catalog names the current tactic of each technique.
3. The answer keys and the good sample reports use the current tactic and technique ID.

## What happens today

Files were read in this branch at `6d6ac18`, which is `origin/main`. The item's statements are right, with two additions.

- **The official part of the catalog is current.** `catalog/attack.json` has the 15 tactics, with Stealth and Defense Impairment (`catalog/attack.json:32`, `:82`).
- **The AWS part is not.** 21 of the 85 entries of `catalog/ttc.json` name Defense Evasion as a tactic, first at `catalog/ttc.json:184`. For 15 of them the lookup shows the official tactics instead (`catalog/lookup.ts`, `activeTechnique`). The other 6 are AWS-only techniques, and `catalog_lookup` shows their old tactic to the agent. It also lists all 6 under `TA0005`, although 3 of them impair defenses.
- **The prompt lists 13 tactics** (`workflow/system-prompt.md:293-296`). It has Defense Evasion, and it lacks Command and Control, which the sample answer key expects. This gap is older than the split.
- **Two report formats use the old name:** `workflow/schemas/technique-coverage.md:15`, whose list is partial and ends in "etc.", and the example in `workflow/schemas/timeline.md:45`. The item calls the first file `ttc-coverage.md`, its former name. `adapters/claude-code/prompt.md` is generated from these files.
- **All three answer keys expect Defense Evasion with the revoked `T1562.008`**, once each: `sample-incident.json:156`, `demo-incident.json:27` and `northgate-incident.json:24`. The item names the first two. The note in the demo key says that "the bundled catalog still uses this ID", which is no longer true.
- **Two good sample reports use them too:** `sample-incident-good.md:46` and `northgate-incident-good.md:49`. The weak one names no technique.
- **Two documents use the old name:** `evidence/sample-incident/README.md:36` and `:116`, and `docs/workflow-safeguards.md:619`, which quotes the prompt.
- **Scores today:** both good reports get 100 of 100 in every dimension. The weak report gets 23 and fails.

## User stories

- As an incident analyst, I want reports to use the tactics and IDs of current ATT&CK, so that I find them when I look them up.
- As an incident analyst, I want hiding and damaging defenses told apart, so that I see at once when logging was attacked.
- As a maintainer, I want a test to fail when a file names an outdated tactic, so that the files cannot drift apart again.

## Acceptance criteria

The **current tactics** are the 15 in `catalog/attack.json`.

### One tactic list

- AC-1: A test in `tools/src/__tests__/` compares `workflow/`, `catalog/` and `evaluation/answer-keys/` with the current tactics. The system prompt and `technique-coverage.md` each list all 15 and no other. Every tactic in the other report formats, in the tactic fields of `catalog/ttc.json` and in every answer key is one of the 15; where a file gives the ID or short name too, they belong together.
- AC-2: The same test finds Defense Evasion nowhere in `workflow/`, `adapters/`, `evaluation/answer-keys/`, `evaluation/samples/` or the tactic fields of `catalog/`. Descriptions that quote MITRE or AWS are not tactic fields and stay as they are.
- AC-3: The timeline example gives turning off audit logging the tactic Defense Impairment.

### The AWS part of the catalog

- AC-4: Each of the 21 entries of `catalog/ttc.json` that name Defense Evasion names instead the one of Stealth and Defense Impairment that ATT&CK gives its current technique. For an AWS-only entry, the current technique of its parent decides.
- AC-5: WHEN one of the 6 AWS-only techniques among them is looked up, THE SYSTEM SHALL return, beside its other tactics as today, Stealth for `T1070.A001`, `T1078.A001` and `T1078.A002`, and Defense Impairment for `T1562.A001`, `T1666.A001` and `T1666.A002`.
- AC-6: WHEN `catalog_lookup` gets `TA0005` or `TA0112`, THE SYSTEM SHALL list each of these 6 under the one that AC-5 gives it, and not under the other.

### Answer keys and samples

- AC-7: Every technique in the three answer keys is active in ATT&CK or one of the 32 labelled AWS-only techniques. None is revoked or deprecated. Its tactic is one that the catalog gives for it.
- AC-8: In each of the three keys, the item with Defense Evasion and `T1562.008` has Defense Impairment and `T1685.002`. The demo key no longer says that the catalog uses the old ID.
- AC-9: WHEN the updated `sample-incident-good.md` is scored with the updated key, THE SYSTEM SHALL pass it. The updated Northgate report passes with its key too. Both keep 100 of 100 in every dimension.
- AC-10: WHEN `sample-incident-weak.md`, which is not changed, is scored with the updated key, THE SYSTEM SHALL fail it.
- AC-11: Only names changed. A test shows that undoing the replacement of AC-8 in the keys and the good reports, and restoring the removed sentence of the demo key, gives the files as they were at `6d6ac18`.

### Documents

- AC-12: `evidence/sample-incident/README.md` uses Defense Impairment and `T1685.002`. The entry SG-053 of `docs/workflow-safeguards.md` quotes the new prompt and keeps the old words in its "Old words" column. `catalog/README.md` says that the tactics in `ttc.json` were updated.

### Unchanged behaviour

- AC-13: Apart from the replaced tactics, `catalog/ttc.json` is as it was. No guidance, ID or event link is lost or changed.
- AC-14: `catalog/attack.json`, the mapping packs, the scorer and the thresholds are not changed.
- AC-15: The stored reference results and the evidence files that the tools read are not changed. The server offers the same ten tools with the same arguments.
- AC-16: Apart from the tactic names, the prompt and the report formats keep their words. No safeguard is removed or weakened.
- AC-17: `npm run build` and `npm test` pass without a network connection.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-6 |
| AC-2 | AC-7, AC-8 |
| AC-3 | AC-9, AC-10 |
| Challenge: only names changed | AC-11 |

AC-12 keeps the documents true. AC-13 to AC-17 protect what works today.

## Decisions

Explained in `unattended-stops.md`, with how to switch.

- **The Northgate key and its report are updated too.** Entry 2.
- **The parent technique decides the tactic of an AWS-only entry.** Entry 3.
- **The labelled AWS-only techniques count as current IDs.** Entry 4.
- **The prompt lists all 15 tactics, so Command and Control is added.** Entry 5.

## Non-functional requirements

- **Security:** only names in text and data change. The change handles no credentials, and the agent gets no new permission or tool.
- **Compatibility:** a lookup of `T1562.008` still gives `T1685.002` and says that the ID changed.
- **Dependencies:** no new package.

## Out of scope

- How scoring works, which is Stage 4. This includes accepting old names in a report.
- Other differences between the tactics in `ttc.json` and ATT&CK, such as Impact for `T1578`. The lookup already shows the official tactics for these techniques.
- The parent ID `T1562` of the AWS-only `T1562.A001`. It is an ID and not a tactic, and looking it up leads to `T1685`.
- The PRD and finished lifecycle records, which describe the past.
- A later version of ATT&CK.

## Risks

- **A key and its good report change together, so a pass proves little.** AC-11 shows that nothing but names changed. AC-7 checks the keys against the official catalog, which this change does not touch.
- **A report with the old names loses points.** Today's good sample report would get 99 with the new key and still pass. This is intended: the item asks for current names.
- **An existing test pins `ttc.json` byte for byte** (`tools/src/__tests__/mapping-packs.test.ts:107`). It has to put the old tactics back before it compares, which also proves AC-13. Loosening it instead would lose that proof.

## Open decisions

Nothing open

## Spec delta

### ADDED technique-catalog: Use one list of current tactics

The system prompt, the report formats, the AWS entries of the catalog and the answer keys name only the 15 tactics of ATT&CK Enterprise 20.2, with Stealth and Defense Impairment in place of Defense Evasion. The system prompt and the technique coverage format list all 15. An AWS-only technique has the one of these two that ATT&CK gives its current parent. `npm test` fails when one of these files names another tactic.

### ADDED evaluation: Expect current technique IDs

Every technique in an answer key is active in ATT&CK or a labelled AWS-only technique, and has a tactic that the catalog gives for it. `npm test` fails when one is revoked, deprecated or unknown. The good sample reports use the same IDs and pass, and the weak one fails.
