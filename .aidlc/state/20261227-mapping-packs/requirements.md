# Requirements: move event-to-technique links into mapping packs

Source: `roadmap-item.md` (PRD requirements CAT-005 to CAT-009, `docs/product/prd.md:217-221`).

This change does four things:

1. It defines a file format, the mapping pack, that links the events of one source to techniques.
2. It moves the AWS links out of `catalog/ttc.json` into the first pack, without losing one.
3. An event without a link gets an answer that says so, and says that this does not mean harmless.
4. The 32 techniques that are not in ATT&CK are labelled as an extension wherever they are returned.

## What happens today

Code was read in this branch at `1cd87c4`, which is `origin/main`.

- **The links are inside the catalog, as the item says.** Each entry of `catalog/ttc.json` has a list `cloudtrailEvents`, and `catalog/load.ts:61-64` turns the lists into an index by event. 40 of the 85 entries have events: 138 links for 130 different events. Eight events have two techniques, such as `iam:DeleteUser`.
- **The file format has no place for a second source.** The list is named after CloudTrail, and a link has no reason. The page of the Threat Technique Catalog for AWS (TTC) belongs to the technique (`catalog/types.ts:33`, `:45`).
- **An unknown event gives an empty list and nothing else, as the item says** (`catalog/lookup.ts:76-79`). `iam:AttachUserPolicy`, which is in the sample incident, is one of them.
- **Two of the linked IDs are revoked.** `T1562.007` and `T1562.008` have 15 links. The answer gives `T1686.001` and `T1685.002`, and `idChanged` names both IDs (`catalog/lookup.ts:46-52`).
- **The 32 IDs are marked only indirectly.** Their answer has `"source": "aws-ttc"` and no `attackVersion`. Nothing says that `T1496.A007` is not an official ID, although it looks like one.
- **Nothing checks the links.** An entry whose ID is unknown to ATT&CK counts as AWS-only (`catalog/load.ts:60`), so a typing error would pass.

## User stories

- As an integrator, I want the technique links of a source in one file of its own, so that I can add a source without touching the catalog or the lookup.
- As an incident analyst, I want to be told when an event has no mapping, so that I do not take silence for "harmless".
- As an incident analyst, I want to see which technique IDs are not official, so that I do not cite them as MITRE's.
- As a maintainer, I want a wrong or outdated technique in a pack to fail the tests, so that it never reaches a report.

## Acceptance criteria

### The pack format

- AC-1: `catalog/README.md` documents the pack format, with an example and the steps to add a pack. Each entry has a source, an event match, a technique, a reason and a reference. The text says how an event is matched: the whole name, where letter case and blanks around it do not matter.
- AC-2: WHEN a pack for a second source is added, THE SYSTEM SHALL answer lookups for its events with no change to the lookup, the tools, the types or another pack. At most one line registers the new pack. A test shows this with a made-up source.
- AC-3: WHEN two packs link the same event name, THE SYSTEM SHALL return the techniques of both, each technique once.

### The AWS pack

- AC-4: An AWS pack in `catalog/` holds all 138 links that `catalog/ttc.json` has at `1cd87c4`, and no others. A revoked technique is replaced by its current one. A test compares every link with a stored copy of today's links that is not made from the pack.
- AC-5: `catalog/ttc.json` no longer holds event links, so each link is in one place. Everything else in the file is unchanged, and a test shows it.
- AC-6: Each entry of the AWS pack has a reason of its own that says what the call does that fits the technique, and refers to the page of the TTC that lists the event. The reason claims nothing that the call or the TTC's text does not support.

### An event without a mapping

- AC-7: WHEN `catalog_lookup` gets an event that no pack links, THE SYSTEM SHALL say in a field of its own that there is no mapping, and in words that this does not mean that the event is harmless and that it has to be judged by the evidence.
- AC-8: WHEN an event has a mapping, THE SYSTEM SHALL not give the "no mapping" answer.
- AC-9: The description of `catalog_lookup` says that an event can have no mapping and that this does not mean harmless. It names no vendor beyond those it names today.

### Techniques that are not in ATT&CK

- AC-10: WHEN one of the 32 IDs is in an answer of `catalog_lookup`, by ID, event or tactic, THE SYSTEM SHALL label it as an extension that is not an official ATT&CK technique. No official technique has this label.
- AC-11: All 32 IDs can still be looked up, with the name, tactics, guidance and events that they have today.

### The check of the packs

- AC-12: IF an entry of a pack names a technique that is unknown, revoked or deprecated, THEN `npm test` SHALL fail and name the pack, the entry and the problem, and for a revoked technique its replacement. An ID of the 32 extensions is valid.
- AC-13: IF an entry lacks one of its five parts, or a pack has the same link twice, THEN `npm test` SHALL fail and name the pack and the entry.
- AC-14: The check covers every pack in `catalog/`, also one that nobody registered. Tests in `tools/src/__tests__/` show with made-up faulty packs that each fault of AC-12 and AC-13 is found.

### Command and documents

- AC-15: `npm run catalog:list` gives the same results as `catalog_lookup`, including the "no mapping" text and the extension label.
- AC-16: `catalog/README.md`, `README.md`, `docs/ARCHITECTURE.md` and `docs/ocsf-aws-mapping.md` describe where the links are and the new parts of the answer. `NOTICE` names the AWS pack as derived from the TTC.

### Unchanged behaviour

- AC-17: For each of the 130 linked events, `catalog_lookup` returns the same techniques in the same order as today, with the same content. This includes `idChanged` for the 15 links of the two revoked IDs. Only the label of AC-10 is new.
- AC-18: A lookup by technique ID still lists the events of the technique, in today's order.
- AC-19: The server offers the same ten tools with the same arguments. Every stored reference result except those of `catalog_lookup` is unchanged.
- AC-20: The answer keys and sample reports are unchanged, and the reports score as before.
- AC-21: `npm run build` and `npm test` pass without a network connection, and the server makes none.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-3 |
| AC-2 | AC-4 to AC-6, AC-17, AC-18 |
| AC-3 | AC-10, AC-11 |
| AC-4 | AC-7 to AC-9 |
| AC-5 | AC-12 to AC-14 |

AC-15 and AC-16 keep the command and the documents true. AC-19 to AC-21 protect what works today.

## Decisions

The AWS mappings stay as they are today: none added, none removed (`roadmap-item.md`, `## Decisions`). The others are explained in `unattended-stops.md`, with how to switch.

- **The links are moved, not copied.** Entry 2.
- **The pack names current IDs, and the answer still says which ID was replaced.** Entry 3.
- **An event is matched by its whole name, without patterns.** Entry 4.
- **Reasons are written for this project, because the TTC gives none per event.** Entry 5.
- **The answer does not repeat the reason of a link.** Entry 6.

## Non-functional requirements

- **Security:** an event name comes from logs and is only compared, never executed or used as a path. Names such as `__proto__` give the "no mapping" answer. Packs are data and hold no code. The change handles no credentials.
- **Compatibility:** clients that read `techniques` still find a list there, which is empty without a mapping.
- **Dependencies:** no new package.

## Out of scope

- Mapping more AWS events than today, or correcting today's links.
- Importing links from Sigma rules (`20261227-sigma-import`).
- A pack for Okta or another real source (`20261227-okta-source`).
- The tactic names in the prompt, templates and answer keys, and the tactics of the AWS-only entries (`20261227-current-tactics`).
- Changes to the system prompt or the report formats.

## Risks

- **A link is lost or changed in the move.** AC-4 and AC-17 compare all of them with a copy taken before the move.
- **A reason says more than its source.** AC-6 sets the limit. The tests can check only that a reason is there, so the review phase compares the reasons with the TTC's text in `ttc.json`.
- **Some of today's links may never match a real record.** For example, `ttc.json` has `cloudwatch:DeleteLogGroup`, while the evidence here records CloudWatch Logs calls under `logs`, as in `logs:DescribeLogGroups`. Such a call now gets "no mapping" instead of an empty list. Correcting links is out of scope.
- **"No mapping" is common and could be ignored.** Many ordinary read calls have none. The text is short and says what to do, which is to judge the event by the evidence.

## Open decisions

Nothing open

## Spec delta

### MODIFIED technique-catalog: Hold every active technique
Base: 9fbd6de8

The catalog holds all 706 active techniques of ATT&CK Enterprise 20.2, with ID, name, tactics, parent, official page and a short description, and the revoked and deprecated IDs. The AWS guidance and the 32 AWS-only techniques are kept beside it and are marked with their source. Every answer that has one of the 32 labels it as an extension that is not an official ATT&CK technique.

### ADDED technique-catalog: Link events to techniques in mapping packs

The links from events to techniques are in mapping packs in `catalog/`, one per source. Each entry has a source, an event match, a technique, a reason and a reference. An event is matched by its whole name, without regard to letter case. A new source needs its own pack and at most one line that registers it. The AWS pack holds the links of the Threat Technique Catalog for AWS, with current technique IDs.

### ADDED technique-catalog: Say when an event has no mapping

When no pack links an event, `catalog_lookup` and `npm run catalog:list` say that there is no mapping, that this does not mean that the event is harmless, and that it has to be judged by the evidence.

### ADDED technique-catalog: Check every mapping pack

`npm test` fails when an entry of any pack in `catalog/` names an unknown, revoked or deprecated technique, lacks a part, or repeats a link. It names the pack, the entry and the problem.
