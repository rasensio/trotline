# Spec fold — 20261227-normalizer-interface

Folded on 2026-12-28 from `.aidlc/state/20261227-normalizer-interface/requirements.md`.

## Operations

- ADDED event-format: Convert source records through one normalizer interface — none → b283dfc3

## Delta as written

## Spec delta

### ADDED event-format: Convert source records through one normalizer interface

The code exports one vendor-neutral interface for turning source records into OCSF events. A record gives zero or more events, or is reported as unparsed or unclassified with a reason. The result can also carry the original record, the fields the source did not supply, and the scope of the evidence. Tests try the interface on synthetic Okta System Log records. The running server does not use it yet.
