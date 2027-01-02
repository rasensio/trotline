# event-format

What the system does today for `event-format`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Define events in one OCSF version
The code defines types for eight OCSF 1.10.0 classes: API Activity (6003), Authentication (3002), User Management (3007), Role Management (3008), Detection Finding (2004), DNS Activity (4003), Network Activity (4001) and Datastore Activity (6005). The version is declared once in the code. The deprecated classes 3001 and 3005 are not used. The server converts AWS evidence to these types, but the tools do not return them yet.

_Last changed by 20261227-aws-normalizers, 2026-12-28._

### Requirement: Validate events against the pinned schema in tests
Tests can check an event against a copy of the OCSF schema stored in the repository, without a network call. An invalid event is rejected with the path of the problem. The copy also holds the official OCSF name of each enumeration value, except most observable types, and the tests of converted Okta and AWS events compare these names with the expected ones. A valid number with the wrong name therefore fails a test. The running server loads neither the validator nor the schema copy.

_Last changed by 20261228-aws-event-names, 2026-12-28._

### Requirement: Document how AWS fields map to OCSF
`docs/ocsf-aws-mapping.md` gives the OCSF class for each AWS event type, and an OCSF path or a reason for having none for every tool filter and returned field. `npm test` fails when a filter or returned field has no row, or when a path does not exist in the pinned schema.

_Last changed by 20261227-ocsf-types-and-validation, 2026-12-28._

### Requirement: Convert source records through one normalizer interface
The code exports one vendor-neutral interface for turning source records into OCSF events. A record gives zero or more events, or is reported as unparsed or unclassified with a reason. The result can also carry the original record, the fields the source did not supply, and the scope of the evidence. The running server uses it for all AWS evidence. Tests also try it on synthetic Okta System Log records.

_Last changed by 20261227-aws-normalizers, 2026-12-28._

### Requirement: Convert exported AWS records to OCSF
Normalizers convert CloudTrail, GuardDuty, Route 53 Resolver DNS, VPC Flow Log and S3 server access log records as `docs/ocsf-aws-mapping.md` describes. Every record in both sample bundles becomes one event that is valid against the pinned schema. A record without a usable time gives no event.

_Last changed by 20261227-aws-normalizers, 2026-12-28._
