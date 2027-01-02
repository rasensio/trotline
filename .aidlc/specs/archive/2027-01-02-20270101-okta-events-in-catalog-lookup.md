# Spec fold — 20270101-okta-events-in-catalog-lookup

Folded on 2027-01-02 from `.aidlc/state/20270101-okta-events-in-catalog-lookup/requirements.md`.

## Operations

- MODIFIED technique-catalog: Link events to techniques in mapping packs — 8cfd0516 → 64ef97ff

## Delta as written

## Spec delta

### MODIFIED technique-catalog: Link events to techniques in mapping packs
Base: 8cfd0516

The links from events to techniques are in mapping packs in `catalog/`. A source has one pack, and can have a second one for its links from Sigma rules. Each entry has a source, an event match, a technique, a reason and a reference. An event is matched by its whole name, without regard to letter case. An event of the Okta pack is found by its event type alone and also with `Okta:` before it, which is how the description of `catalog_lookup` asks for it. A new pack needs at most one line that registers it, and one that names the service of its events when they are written without it. The AWS pack holds the links of the Threat Technique Catalog for AWS, with current technique IDs. Where that catalog names an event differently from CloudTrail, the pack has the name that CloudTrail records. For three of these names, AWS does not fully confirm the new one, and the list of names says so. Names that could not be confirmed are listed as such. The Okta pack holds links for Okta System Log events. An entry from a Sigma rule also has the rule's ID, title, author and licence, and no lookup uses it until it is marked as reviewed.
