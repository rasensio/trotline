# Spec fold — 20261227-ocsf-types-and-validation

Folded on 2026-12-28 from `.aidlc/state/20261227-ocsf-types-and-validation/requirements.md`.

## Operations

- ADDED event-format: Define events in one OCSF version — none → 6cbd7766
- ADDED event-format: Validate events against the pinned schema in tests — none → fa22c175
- ADDED event-format: Document how AWS fields map to OCSF — none → 3a5c9b23

## Delta as written

## Spec delta

### ADDED event-format: Define events in one OCSF version

The code defines types for eight OCSF 1.10.0 classes: API Activity (6003), Authentication (3002), User Management (3007), Role Management (3008), Detection Finding (2004), DNS Activity (4003), Network Activity (4001) and Datastore Activity (6005). The version is declared once in the code. The deprecated classes 3001 and 3005 are not used. The tools do not return these types yet.

### ADDED event-format: Validate events against the pinned schema in tests

Tests can check an event against a copy of the OCSF schema stored in the repository, without a network call. An invalid event is rejected with the path of the problem. The running server loads neither the validator nor the schema copy.

### ADDED event-format: Document how AWS fields map to OCSF

`docs/ocsf-aws-mapping.md` gives the OCSF class for each AWS event type, and an OCSF path or a reason for having none for every tool filter and returned field. `npm test` fails when a filter or returned field has no row, or when a path does not exist in the pinned schema.
