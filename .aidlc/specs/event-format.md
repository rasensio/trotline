# event-format

What the system does today for `event-format`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Define events in one OCSF version
The code defines types for eight OCSF 1.10.0 classes: API Activity (6003), Authentication (3002), User Management (3007), Role Management (3008), Detection Finding (2004), DNS Activity (4003), Network Activity (4001) and Datastore Activity (6005). The version is declared once in the code. The deprecated classes 3001 and 3005 are not used. The server converts AWS and Okta evidence to these types, but the tools do not return them yet.

_Last changed by 20261227-okta-source, 2027-01-01._

### Requirement: Validate events against the pinned schema in tests
Tests can check an event against a copy of the OCSF schema stored in the repository, without a network call. An invalid event is rejected with the path of the problem. The copy also holds the official OCSF name of each enumeration value, except most observable types, and the tests of converted Okta and AWS events compare these names with the expected ones. A valid number with the wrong name therefore fails a test. The running server loads neither the validator nor the schema copy.

_Last changed by 20261228-aws-event-names, 2026-12-28._

### Requirement: Document how AWS fields map to OCSF
`docs/ocsf-aws-mapping.md` gives the OCSF class for each AWS event type, and an OCSF path or a reason for having none for every tool filter and returned field. `npm test` fails when a filter or returned field has no row, or when a path does not exist in the pinned schema.

_Last changed by 20261227-ocsf-types-and-validation, 2026-12-28._

### Requirement: Convert source records through one normalizer interface
The code exports one vendor-neutral interface for turning source records into OCSF events. A record gives zero or more events, or is reported as unparsed or unclassified with a reason. The result can also carry the original record, the fields the source did not supply, and the scope of the evidence. The running server uses it for all AWS and Okta evidence.

_Last changed by 20261227-okta-source, 2027-01-01._

### Requirement: Convert exported AWS records to OCSF
Normalizers convert CloudTrail, GuardDuty, Route 53 Resolver DNS, VPC Flow Log and S3 server access log records as `docs/ocsf-aws-mapping.md` describes. Every record in both sample bundles becomes one event that is valid against the pinned schema. A record without a usable time gives no event.

_Last changed by 20261227-aws-normalizers, 2026-12-28._

### Requirement: Convert exported Okta records to OCSF
A normalizer converts Okta System Log records about sign-ins, multi-factor checks, users, credentials, roles and applications as `docs/ocsf-okta-mapping.md` describes. Each becomes one event that is valid against the pinned schema. The outcomes `FAILURE` and `DENY` become the status Failure. Who acted is kept apart from who or what was changed. A record of another event type is reported as unclassified, and one without a usable time gives no event.

_Last changed by 20261227-okta-source, 2027-01-01._

### Requirement: Document how Okta fields map to OCSF
`docs/ocsf-okta-mapping.md` gives the OCSF class and activity for each supported Okta event type, and an OCSF path or a reason for having none for each field of the log record. It also lists every change outside the source's own files that adding Okta needed. `npm test` fails when a path does not exist in the pinned schema, when a field of the test data has no row, or when the event types differ from those of the code.

_Last changed by 20261227-okta-source, 2027-01-01._

### Requirement: Explain how to add a source
`docs/adding-a-source.md` gives the steps for adding a log source, from the normalizer to the checks, with the shared tests and documents that have to change. A small example source under `tools/src/__tests__/fixtures/` was built from it. `npm test` registers the example in a temporary copy and loads its records there. It fails when that no longer works, or when the guide names a file or script that does not exist. The running server does not know the example.

_Last changed by 20261227-add-a-source-guide, 2027-01-02._
