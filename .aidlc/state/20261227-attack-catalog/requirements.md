# Requirements: build the technique catalog from official ATT&CK data

Source: `roadmap-item.md` (PRD requirements CAT-001, CAT-002, CAT-003 and LIC-001, `docs/product/prd.md:213-215` and `:223`).

This change does four things:

1. One command builds a small catalog of all active techniques from ATT&CK Enterprise 20.2.
2. `catalog_lookup` answers from it, and turns a replaced ID into the current one.
3. The AWS event links and guidance that exist today are kept. Moving them is the next item.
4. MITRE's copyright notice and licence ship next to the catalog.

## What happens today

Code was read in this branch at `8d15378`, which is `origin/main`. The official data was read from `enterprise-attack-20.2.json` in `mitre-attack/attack-stix-data`, outside the repository.

- **The catalog has 85 techniques, as the item says** (`catalog/ttc.json`, `metadata.counts`). 50 are active in ATT&CK 20.2, 3 are revoked, and 32 were never in ATT&CK, such as `T1496.A007`.
- **The three revoked IDs** are `T1562` (now `T1685`), `T1562.007` (now `T1686.001`) and `T1562.008` (now `T1685.002`). The last two have 15 event links between them, such as `cloudtrail:StopLogging`.
- **The sample answer key expects `T1562.008`, as the item says** (`evaluation/answer-keys/sample-incident.json:157`). The keys `demo-incident.json` and `northgate-incident.json` name it too.
- **An unknown ID gives `technique: null` and no reason** (`tools/src/tools.ts:594-597`). The agent cannot tell a wrong ID from a missing one. The lookup also depends on upper and lower case (`catalog/load.ts:77`).
- **A lookup by tactic is already too long.** The stored answer for `TA0003` has 72,936 bytes. Claude Code shows 50,000 characters.
- **No command builds the catalog.** The README calls it "a generated snapshot" and names no command (`catalog/README.md:7`).
- **The licence text is partly there.** `NOTICE` already has MITRE's licence and attributes OCSF. But nothing in `catalog/` has the licence, and `catalog/README.md:25` says that the whole catalog is under MIT-0, which is not true of MITRE's text.

What the official data holds:

| | Number |
|---|---|
| Active techniques, including 479 sub-techniques | 706 |
| Revoked techniques, each with exactly one replacement | 149 |
| Deprecated techniques, not revoked | 12 |
| Tactics | 15 |

- Three replacements were themselves revoked later: `T1150` and `T1162` lead through `T1547.011` to `T1647`, and `T1073` leads through `T1574.002` to `T1574.001`.
- No deprecated technique has an official replacement. The text of six of them (`T1108`, `T1175`, `T1064`, `T1061`, `T1034`, `T1043`) names techniques to use instead.
- The techniques have no detection text of their own any more. Their full descriptions are about 1 MB.

## User stories

- As an incident analyst, I want each technique ID in a report to exist and be current, so that readers can look it up.
- As an incident analyst, I want to be told when an ID that I know was replaced or withdrawn, so that I can match old reports to new ones.
- As a maintainer, I want one command to rebuild the catalog from the official source, so that nobody edits it by hand.

## Acceptance criteria

### Building the catalog

- AC-1: `catalog/README.md` documents one command that downloads ATT&CK Enterprise 20.2 from MITRE's repository and rebuilds the catalog. The version, the address and the SHA-256 checksum of the download are recorded in the repository.
- AC-2: IF the download fails or its checksum differs from the recorded one, THEN the command SHALL exit with an error that says which, and leave the catalog as it was.
- AC-3: IF the source data does not have the expected form, THEN the command SHALL exit with an error that names the problem, and leave the catalog as it was. This covers at least: an active technique without an ID, name or tactic, a tactic or parent that is not in the data, a revoked technique without a replacement, and replacements that form a loop.
- AC-4: WHEN the command runs twice on the same source, THE SYSTEM SHALL write identical files.

### What the catalog holds

- AC-5: The catalog in `catalog/` holds all 706 active techniques, the 149 revoked IDs with their replacements, the 12 deprecated IDs, and the version of ATT&CK. A test checks the numbers.
- AC-6: For each active technique it holds only the ID, the name, the tactics, the parent, the address of the official page and a short description without markup or citation marks. The generated file is smaller than 1 MB.
- AC-7: The 55 MB source file is not in the repository, and git ignores any copy that the command leaves in the working folder.

### Looking up an ID

- AC-8: WHEN `catalog_lookup` gets the ID of an active technique, THE SYSTEM SHALL return it with its official name and current tactics. When today's catalog has AWS guidance and events for that ID, the answer still has them.
- AC-9: WHEN `catalog_lookup` gets a revoked ID, THE SYSTEM SHALL return the replacement and say that the ID changed, naming both IDs. `T1562.008` returns `T1685.002`, with the AWS guidance and events that `T1562.008` has today.
- AC-10: WHEN a replacement was itself revoked, THE SYSTEM SHALL return the technique that is active today. `T1150` returns `T1647`.
- AC-11: WHEN `catalog_lookup` gets a deprecated ID, THE SYSTEM SHALL say that the technique is deprecated and has no official replacement, and SHALL not present it as current. When MITRE's text names techniques to use instead, the answer lists their IDs as suggestions.
- AC-12: IF an ID is in none of these groups and is not one of the 32 AWS-only IDs, THEN THE SYSTEM SHALL say that it is not in ATT&CK Enterprise 20.2 or in the AWS entries.
- AC-13: WHEN an ID is given in lower case or with spaces around it, THE SYSTEM SHALL give the same answer as for the exact ID.
- AC-14: WHEN one of the 32 AWS-only IDs is looked up, THE SYSTEM SHALL return it with its guidance and events as today, marked with its source and without an ATT&CK version.

### Looking up an event or a tactic

- AC-15: WHEN `catalog_lookup` gets an event, THE SYSTEM SHALL return the techniques that today's catalog links to it, with each revoked one replaced as in AC-9. A test compares every event in today's catalog.
- AC-16: WHEN `catalog_lookup` gets a tactic ID, THE SYSTEM SHALL return all active techniques of that tactic and the AWS-only ones that have it, and no revoked ID. The answer has the ID and the name of each, and says how to get the rest.
- AC-17: The answer for each of the 15 tactics is shorter than 50,000 characters.
- AC-18: `npm run catalog:list` gives the same results as `catalog_lookup` for an ID and an event, including what it says about replaced, deprecated and unknown IDs.

### Licence and documents

- AC-19: A file in `catalog/` holds MITRE's copyright notice, licence and disclaimers for version 20.2, word for word. The generated catalog names that file and the copyright.
- AC-20: `NOTICE` attributes MITRE and OCSF, and names each catalog file that holds MITRE's material. `catalog/README.md` no longer says that MITRE's material is under MIT-0.
- AC-21: `catalog/README.md`, `README.md`, `docs/ARCHITECTURE.md` and `workflow/README.md` describe the catalog as it is after this change, including where the AWS links and guidance are.

### Unchanged behaviour

- AC-22: `npm run build` and `npm test` pass without a network connection. The tests of the build command use a small made-up source.
- AC-23: The server makes no network connection, and none of the code that it loads can start the download.
- AC-24: No AWS event link and no AWS detection or mitigation text of today's catalog is lost or changed.
- AC-25: The three answer keys and the sample reports are not changed, and the reports score as before.
- AC-26: The server offers the same ten tools with the same arguments. Apart from those of `catalog_lookup`, every stored reference result is the same as before.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-4 |
| AC-2 | AC-5 to AC-7 |
| AC-3 | AC-8 to AC-18 |
| AC-4 | AC-19, AC-20 |
| AC-5 | AC-22 |

AC-21 keeps the documents true. AC-23 to AC-26 protect what works today.

## Decisions

The version is Enterprise 20.2, pinned (`roadmap-item.md`, `## Decisions`). The others are explained in `unattended-stops.md`, with how to switch.

- **The AWS entries stay beside the official catalog until the next item.** Entry 2.
- **An event never answers with a revoked ID.** Entry 3.
- **The catalog keeps a short description, and no detection or mitigation text from MITRE.** Entry 4.
- **A lookup by tactic returns a short list.** Entry 5.
- **For a deprecated ID, MITRE's suggestions are shown but not called a replacement.** Entry 6.

## Non-functional requirements

- **Security:** the download is checked against the recorded checksum before it is read. The command writes only catalog files. Text from the source is stored as data and never executed. The change handles no credentials.
- **Size:** AC-6 and AC-17.
- **Compatibility:** the command and the tests work on macOS and Linux with the oldest supported Node.js.
- **Dependencies:** no new package.

## Out of scope

- A format for event links, new links, and an explicit "no mapping" answer (`20261227-mapping-packs`).
- The tactic names in the prompt, templates and answer keys, and the tactics of the AWS-only entries (`20261227-current-tactics`).
- ATT&CK for mobile or industrial systems.
- Upgrading to a later version of ATT&CK.
- MITRE's detection strategies, mitigations, groups and software.

## Risks

- **MITRE changes the format or replaces the file.** The version is pinned, AC-2 stops on any changed file, and AC-3 stops on an unexpected form when someone upgrades.
- **The answer keys lag behind the catalog for two items.** They expect `T1562.008` and Defense Evasion, while the lookup now says `T1685.002` and Defense Impairment. A report that uses only the new names can miss points until `20261227-current-tactics` is done. AC-9 names both IDs in the answer, and AC-25 keeps the present scores.
- **`TA0005` changes its meaning.** It was Defense Evasion and is now Stealth. Until `20261227-current-tactics` is done, some AWS-only entries still carry the old name. AC-16 lists them under the tactic ID that they have.
- **Existing AWS guidance is lost in the merge.** AC-15 and AC-24 compare all of it with today's file.

## Open decisions

Nothing open

## Spec delta

### ADDED technique-catalog: Build from the official ATT&CK data

One documented command downloads ATT&CK Enterprise 20.2, checks it against a recorded checksum and rebuilds the catalog in `catalog/`. When the download, the checksum or the form of the data is wrong, it stops and changes nothing. The same source always gives the same files. Building and testing the project needs no download, and the server cannot start one.

### ADDED technique-catalog: Hold every active technique

The catalog holds all 706 active techniques of ATT&CK Enterprise 20.2, with ID, name, tactics, parent, official page and a short description, and the revoked and deprecated IDs. The AWS event links and guidance, and the 32 AWS-only techniques, are kept beside it and are marked with their source.

### ADDED technique-catalog: Resolve replaced and withdrawn IDs

`catalog_lookup` returns the active replacement for a revoked ID, also through several replacements, and says that the ID changed. For a deprecated ID it says that there is no official replacement, and lists the techniques that MITRE suggests, if any. For an unknown ID it says that the ID is not in the catalog. A lookup by event or tactic never returns a revoked ID as current.

### ADDED technique-catalog: List a tactic in short form

A lookup by tactic returns the ID and the name of every active technique of the tactic, and of the AWS-only techniques that have it, in fewer than 50,000 characters. The details of one technique come from a lookup by its ID.

### ADDED technique-catalog: Ship the MITRE licence

MITRE's copyright notice, licence and disclaimers are in `catalog/`, next to the data. `NOTICE` attributes MITRE and OCSF and names the files that hold MITRE's material.
