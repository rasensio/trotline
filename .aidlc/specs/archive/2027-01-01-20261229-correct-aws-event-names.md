# Spec fold — 20261229-correct-aws-event-names

Folded on 2027-01-01 from `.aidlc/state/20261229-correct-aws-event-names/requirements.md`.

## Operations

- MODIFIED technique-catalog: Link events to techniques in mapping packs — 86db6de5 → 22d888eb
- MODIFIED technique-catalog: Check every mapping pack — 51182e76 → 3bea961f

## Delta as written

## Spec delta

### MODIFIED technique-catalog: Link events to techniques in mapping packs
Base: 86db6de5

The links from events to techniques are in mapping packs in `catalog/`. A source has one pack, and can have a second one for its links from Sigma rules. Each entry has a source, an event match, a technique, a reason and a reference. An event is matched by its whole name, without regard to letter case. A new pack needs at most one line that registers it. The AWS pack holds the links of the Threat Technique Catalog for AWS, with current technique IDs. Where that catalog names an event differently from CloudTrail, the pack has the name that CloudTrail records. For three of these names, AWS does not fully confirm the new one, and the list of names says so. Names that could not be confirmed are listed as such. An entry from a Sigma rule also has the rule's ID, title, author and licence, and no lookup uses it until it is marked as reviewed.

### MODIFIED technique-catalog: Check every mapping pack
Base: 51182e76

`npm test` fails when an entry of any pack in `catalog/` names an unknown, revoked or deprecated technique, lacks a part, or repeats a link of its own or another pack. Only an entry from a Sigma rule that is not reviewed may lack its reason. The tests also fail when an entry from a Sigma rule states no licence, or `NOTICE` does not name its pack under the Detection Rule License 1.1. They also fail when an event of the AWS pack has a service that is not in the checked list, or a name that is known to be wrong. The checks of entries name the pack, the entry and the problem.
