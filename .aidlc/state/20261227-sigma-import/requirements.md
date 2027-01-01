# Requirements: suggest mapping pack entries from Sigma rules

Source: `roadmap-item.md` (PRD requirement CAT-010, `docs/product/prd.md:222`).

Sigma is a public format for detection rules. A rule is a YAML file, and many rules carry tags such as `attack.t1685.002` that name an ATT&CK technique. This change does three things:

1. A command reads Sigma rule files that the user already has, and writes suggested links from events to techniques into a new file. Each keeps its rule, author and licence.
2. A suggestion has no effect on any lookup until a person marks it as reviewed.
3. `npm test` refuses Sigma content in `catalog/` that is incomplete or not attributed.

**Example.** The public rule "AWS CloudTrail Important Change" names three calls of `cloudtrail.amazonaws.com` (`StopLogging`, `UpdateTrail`, `DeleteTrail`) and has the tag `attack.t1685.002`. The command suggests three links to `T1685.002`, unless a pack already has them.

## What happens today

Code was read in this branch at `6d6ac18`, which is `origin/main`.

- **Nothing reads Sigma rules.** The word is in no code, only in the PRD and in AIDLC files. No YAML parser is a direct dependency (`package.json`).
- **Every entry of a registered pack is used.** `catalog/load.ts` puts all entries of the packs named in `catalog/packs.ts` into the lookup index. An entry cannot be marked as not reviewed (`MappingEntry` in `catalog/types.ts`).
- **An entry has no place for a rule ID, an author or a licence.** A licence belongs to a whole pack (`MappingPack` in `catalog/types.ts`).
- **The pack check needs a reason in every entry**, and covers every pack in `catalog/`, also an unregistered one (`tools/src/__tests__/check-packs.ts:5`, `tools/src/__tests__/mapping-packs.test.ts:29`).
- **The documents say that the links of a source are all in one pack** (`catalog/README.md:43`), and a test holds that sentence (`tools/src/__tests__/mapping-packs.test.ts:93`). A second pack that repeats a link would list its event twice in a lookup by ID.

About Sigma, read on 2026-12-29 in its specification and in public rules:

- `id`, `author`, `license` and `tags` are all optional. The three rules of the public collection SigmaHQ that were read have no `license` field: the licence is stated for the whole collection.
- A rule describes what to detect. It can name several events, further conditions and exceptions.
- The Detection Rule License (DRL) 1.1 asks whoever shares rules, also changed ones, to keep the author, a link to the rule or rule set as far as practicable, and a note of the licence with its text or a link to it.

## User stories

- As an integrator, I want suggested links from Sigma rules that I have, so that I do not start a mapping pack from an empty file.
- As an integrator, I want to see which rules gave no suggestion and why, so that I know what is still missing.
- As an incident analyst, I want lookups to use only links that a person reviewed, so that a poor suggestion never reaches a report.
- As a maintainer, I want Sigma content without its author, licence or notice to fail the tests, so that we respect the licence.

## Acceptance criteria

### The command

- AC-1: WHEN the command gets paths of local Sigma rule files or folders, THE SYSTEM SHALL write one suggested entry for each pair of event and technique that a rule links, to a file that the user names. `catalog/README.md` documents the command with an example.
- AC-2: Each suggested entry has the source, event and technique of the pack format, and also the ID, title and author of its rule, the licence, a reference to the rule, and the mark that it is not reviewed. The reference is the address of the rule when the user gives the address of the rule set, and otherwise the rule ID.
- AC-3: The licence is the one that the rule states, otherwise the one that the user gives for the rule set. IF neither is there, or the rule has no author or ID, THEN THE SYSTEM SHALL say in the entry that it is not stated, and SHALL not guess it.
- AC-4: WHEN a rule for AWS CloudTrail selects events by exact service and event name, THE SYSTEM SHALL name each as the AWS pack does, such as `cloudtrail:StopLogging`. A list of names gives one entry for each name.
- AC-5: THE SYSTEM SHALL not suggest an event that the rule only excludes, and SHALL say in an entry when its rule has conditions beyond the event name, because the event alone then means less than the rule.
- AC-6: The reason of a suggested entry is empty, because a rule does not say why a single event fits a technique. The person who reviews the entry writes it.
- AC-7: WHEN two rules link the same event to the same technique, THE SYSTEM SHALL write one entry that keeps the rule ID, author and licence of both.

### What is skipped

- AC-8: WHEN a rule has no tag of an ATT&CK technique, THE SYSTEM SHALL list it as skipped with that reason. A tag of a tactic, such as `attack.persistence`, is not a technique.
- AC-9: WHEN a tag names a revoked technique, THE SYSTEM SHALL list the rule and the ID as skipped, with the technique that replaced it, and SHALL not suggest the replacement by itself. A deprecated or unknown ID is skipped in the same way with its own reason. The other techniques of the rule are still suggested.
- AC-10: WHEN a rule has a technique but no event that can be suggested, THE SYSTEM SHALL list it as skipped with the reason: another log than AWS CloudTrail, no exact event name, or a kind of rule that is not supported.
- AC-11: WHEN a pack in use already has a link, THE SYSTEM SHALL list it as already linked and not suggest it.
- AC-12: The command ends with the number of rules read, entries suggested, rules skipped and links that were already there. Every rule that was read is in the suggestions or in one of the lists.

### Safe reading and writing

- AC-13: IF a file cannot be read, is not valid YAML or is not a Sigma rule, THEN THE SYSTEM SHALL list it with the reason and go on with the others.
- AC-14: IF the output file exists, THEN THE SYSTEM SHALL stop with a message and change nothing, so that reviewed work is never overwritten.
- AC-15: THE SYSTEM SHALL treat rule files as data: nothing in them is executed, chooses a path or changes an object's prototype, and a file above a documented size, or with YAML aliases that expand without limit, is refused.
- AC-16: The command makes no network connection, and the tool server cannot start it.
- AC-17: The same rules, options and packs always give the same file.

### Review before use

- AC-18: WHILE an entry from a Sigma rule is not marked as reviewed, THE SYSTEM SHALL not use it in any lookup by ID, event or tactic, nor in `npm run catalog:list`, also when its pack is registered. An entry from a rule in which the mark is missing or is anything but `true` counts as not reviewed.
- AC-19: WHEN a person marks the entry as reviewed in a registered pack, THE SYSTEM SHALL use it as any other link.
- AC-20: IF an entry in `catalog/` is marked as reviewed and has no reason, THEN `npm test` SHALL fail and name the pack and the entry. An entry that is not reviewed may lack a reason; every other check of packs applies to it.
- AC-21: `catalog/README.md` describes the review: what to compare, what to write as the reason, how to set the mark, and where to put the file. It says that Sigma tags describe what a rule detects and not what a single event means, so many suggestions have to be rejected.
- AC-22: A source can have a second pack that holds its links from Sigma rules, and `catalog/README.md` says so. IF two packs have the same source, event and technique, THEN `npm test` SHALL fail and name both.

### Attribution

- AC-23: IF a pack in `catalog/` has an entry from a Sigma rule, reviewed or not, and the entry does not state a licence, or `NOTICE` does not name that file under the Detection Rule License 1.1 with a link to the licence, THEN `npm test` SHALL fail and say what is missing. Tests show this with a made-up pack and notice.
- AC-24: This change adds no Sigma rule, and no link taken from one, to the repository. The rules in the tests are written for this project, with made-up IDs and authors. `catalog/README.md` has the text to add to `NOTICE` when somebody adds such a pack.

### Unchanged behaviour

- AC-25: Every lookup by ID, event or tactic, and `npm run catalog:list`, answers as before. Entries that are not from Sigma rules need no mark.
- AC-26: The server offers the same ten tools with the same arguments, and the stored reference results are unchanged.
- AC-27: `npm run build` and `npm test` pass without a network connection.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-7, AC-12 to AC-17 |
| AC-2 | AC-18 to AC-22 |
| AC-3 | AC-8 to AC-11 |
| AC-4 | AC-23, AC-24 |

AC-25 to AC-27 protect what works today.

## Decisions

No Sigma rules are bundled; the command reads files that the user supplies (`roadmap-item.md`, `## Decisions`). The others are explained in `unattended-stops.md`, with how to switch.

- **Only CloudTrail rules give suggestions for now.** Entry 2.
- **A revoked technique is skipped, not replaced.** Entry 3.
- **A missing licence is reported, never assumed.** Entry 4.
- **The reviewer writes the reason.** Entry 5.
- **Links from Sigma rules may have a pack of their own.** Entry 6.
- **The attribution is checked by `npm test`, and `NOTICE` gets no entry now.** Entry 7.

## Non-functional requirements

- **Security:** rule files come from outside, so AC-13 to AC-16 apply. Text of a rule, such as its title and author, is written only as data and is not returned by `catalog_lookup`. The change handles no credentials and no access rights.
- **Compatibility:** the new parts of an entry are optional, so `packs/aws.json` stays as it is.
- **Dependencies:** at most one new package, a YAML parser with a pinned version and no known advisory. The design decides whether it is needed. The tool server does not load it.

## Out of scope

- Running Sigma rules as detections (`20261227-detection-rules`).
- Downloading rules.
- Adding suggestions to a pack in this repository, or reviewing any.
- Rules for Okta or other logs. The project has no such source yet.
- Sigma correlation rules, and matching events by pattern.
- Changing the links of `packs/aws.json`.

## Risks

- **Many suggestions are poor.** AC-18 keeps them out of every answer, and AC-5 shows where a rule needs more than the event. A test proves both.
- **Somebody sets the mark without reading.** The mark cannot prove a review. AC-20 needs a written reason for each entry.
- **An event name is read wrongly from a complex rule.** AC-4 accepts only exact names, and AC-10 lists the rest instead of guessing.
- **Licence terms are missed.** AC-3 and AC-23 stop an entry without a licence or notice from being merged with passing tests.

## Open decisions

Nothing open

## Spec delta

### MODIFIED technique-catalog: Link events to techniques in mapping packs
Base: 931ee7e1

The links from events to techniques are in mapping packs in `catalog/`. A source has one pack, and can have a second one for its links from Sigma rules. Each entry has a source, an event match, a technique, a reason and a reference. An event is matched by its whole name, without regard to letter case. A new pack needs at most one line that registers it. The AWS pack holds the links of the Threat Technique Catalog for AWS, with current technique IDs. An entry from a Sigma rule also has the rule's ID, title, author and licence, and no lookup uses it until it is marked as reviewed.

### MODIFIED technique-catalog: Check every mapping pack
Base: 5c079b0f

`npm test` fails when an entry of any pack in `catalog/` names an unknown, revoked or deprecated technique, lacks a part, or repeats a link of its own or another pack. Only an entry from a Sigma rule that is not reviewed may lack its reason. The tests also fail when an entry from a Sigma rule states no licence, or `NOTICE` does not name its pack under the Detection Rule License 1.1. They name the pack, the entry and the problem.

### ADDED technique-catalog: Suggest links from Sigma rules

A documented command reads local Sigma rule files and writes suggested pack entries for AWS CloudTrail events to a new file, each with its rule, author and licence and marked as not reviewed. It lists every rule, technique or link that it skipped, with the reason. It never overwrites a file, makes no network connection, and cannot be started by the server. The repository holds no Sigma rules.
