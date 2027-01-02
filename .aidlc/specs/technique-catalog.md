# technique-catalog

What the system does today for `technique-catalog`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Build from the official ATT&CK data
One documented command downloads ATT&CK Enterprise 20.2, checks it against a recorded checksum and rebuilds the catalog in `catalog/`. When the download, the checksum or the form of the data is wrong, it stops and changes nothing. The same source always gives the same files. Building and testing the project needs no download, and the server cannot start one.

_Last changed by 20261227-attack-catalog, 2026-12-29._

### Requirement: Hold every active technique
The catalog holds all 706 active techniques of ATT&CK Enterprise 20.2, with ID, name, tactics, parent, official page and a short description, and the revoked and deprecated IDs. The AWS guidance and the 32 AWS-only techniques are kept beside it and are marked with their source. Every answer that has one of the 32 labels it as an extension that is not an official ATT&CK technique.

_Last changed by 20261227-mapping-packs, 2026-12-29._

### Requirement: Resolve replaced and withdrawn IDs
`catalog_lookup` returns the active replacement for a revoked ID, also through several replacements, and says that the ID changed. For a deprecated ID it says that there is no official replacement, and lists the techniques that MITRE suggests, if any. For an unknown ID it says that the ID is not in the catalog. A lookup by event or tactic never returns a revoked ID as current.

_Last changed by 20261227-attack-catalog, 2026-12-29._

### Requirement: List a tactic in short form
A lookup by tactic returns the ID and the name of every active technique of the tactic, and of the AWS-only techniques that have it, in fewer than 50,000 characters. The details of one technique come from a lookup by its ID.

_Last changed by 20261227-attack-catalog, 2026-12-29._

### Requirement: Ship the MITRE licence
MITRE's copyright notice, licence and disclaimers are in `catalog/`, next to the data. `NOTICE` attributes MITRE and OCSF and names the files that hold MITRE's material.

_Last changed by 20261227-attack-catalog, 2026-12-29._

### Requirement: Link events to techniques in mapping packs
The links from events to techniques are in mapping packs in `catalog/`. A source has one pack, and can have a second one for its links from Sigma rules. Each entry has a source, an event match, a technique, a reason and a reference. An event is matched by its whole name, without regard to letter case. An event of the Okta pack is found by its event type alone and also with `Okta:` before it, which is how the description of `catalog_lookup` asks for it. A new pack needs at most one line that registers it, and one that names the service of its events when they are written without it. The AWS pack holds the links of the Threat Technique Catalog for AWS, with current technique IDs. Where that catalog names an event differently from CloudTrail, the pack has the name that CloudTrail records. For three of these names, AWS does not fully confirm the new one, and the list of names says so. Names that could not be confirmed are listed as such. The Okta pack holds links for Okta System Log events. An entry from a Sigma rule also has the rule's ID, title, author and licence, and no lookup uses it until it is marked as reviewed.

_Last changed by 20270101-okta-events-in-catalog-lookup, 2027-01-02._

### Requirement: Say when an event has no mapping
When no pack links an event, `catalog_lookup` and `npm run catalog:list` say that there is no mapping, that this does not mean that the event is harmless, and that it has to be judged by the evidence.

_Last changed by 20261227-mapping-packs, 2026-12-29._

### Requirement: Check every mapping pack
`npm test` fails when an entry of any pack in `catalog/` names an unknown, revoked or deprecated technique, lacks a part, or repeats a link of its own or another pack. Only an entry from a Sigma rule that is not reviewed may lack its reason. The tests also fail when an entry from a Sigma rule states no licence, or `NOTICE` does not name its pack under the Detection Rule License 1.1. They also fail when an event of the AWS pack has a service that is not in the checked list, or a name that is known to be wrong. The checks of entries name the pack, the entry and the problem.

_Last changed by 20261229-correct-aws-event-names, 2027-01-01._

### Requirement: Use one list of current tactics
The system prompt, the report formats, the AWS entries of the catalog and the answer keys name only the 15 tactics of ATT&CK Enterprise 20.2, with Stealth and Defense Impairment in place of Defense Evasion. The system prompt and the technique coverage format list all 15. An AWS-only technique has the one of these two that ATT&CK gives its current parent. `npm test` fails when one of these files names another tactic.

_Last changed by 20261227-current-tactics, 2026-12-29._

### Requirement: Suggest links from Sigma rules
A documented command reads local Sigma rule files and writes suggested pack entries for AWS CloudTrail events to a new file, each with its rule, author and licence and marked as not reviewed. It lists every rule, technique or link that it skipped, with the reason. It never overwrites a file, makes no network connection, and cannot be started by the server. The repository holds no Sigma rules.

_Last changed by 20261227-sigma-import, 2027-01-01._
