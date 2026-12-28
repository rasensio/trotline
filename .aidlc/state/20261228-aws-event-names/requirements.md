# Requirements: check AWS events against the official OCSF names

Source: `roadmap-item.md`.

OCSF (Open Cybersecurity Schema Framework) is the vendor-neutral format for security events. It uses numbers for many values, and the same number can mean different things in different kinds of event: activity 2 is Read in API Activity and Update in User Management. A **normalizer** is the code that converts one kind of source record to OCSF. This change makes the tests of the five AWS normalizers compare the official name of each number, as the Okta tests already do.

## What happens today

Read in this branch at `85481b9`. No test was run.

- **The AWS tests do not compare names.** Only `okta-normalizer.test.ts` and `ocsf-names.test.ts` in `tools/src/__tests__/` call `namesIn`, the function that lists the official name of each number in an event (`tools/src/__tests__/ocsf/names.ts:22`).
- **The names stand in comments, and not everywhere.** An example with a comment is `activity_id: 99, // Other` (`tools/src/__tests__/aws-cloudtrail.test.ts:77`). One without is `action_id: 1` (`tools/src/__tests__/aws-flow-logs.test.ts:46`).
- **A wrong but allowed number can pass.** `convertOne` checks every event against the schema (`tools/src/__tests__/aws-convert.ts:26`), which accepts any allowed number. If the normalizer and the expected value are wrong in the same way, nothing fails.
- **The activities of the 48 IAM calls are compared with the numbers in the mapping document**, not with names (`tools/src/__tests__/aws-cloudtrail.test.ts:139`).
- **The DNS test states a name for each result, but compares it with the text that the normalizer writes**, not with the official name of the number (`tools/src/__tests__/aws-dns.test.ts:75`).
- **No wrong number is known.** For this document, the numbers in the normalizers were read against the names in `third_party/ocsf/schema.json`, and none looked wrong. The tests still have to show it.

## User stories

- As a maintainer who changes an AWS normalizer, I want a test to compare the official name of each number with the name I meant, so that a valid number with the wrong meaning is caught.
- As an analyst, I want an event that says "write" to come from a record of a write, so that I can rely on it.

## Acceptance criteria

- AC-1: For each of the five AWS sources, a test in that source's `tools/src/__tests__/aws-*.test.ts` file compares the whole result of `namesIn(event)` with expected names for at least one complete record. Together these records cover the eight event classes in the table below.
- AC-2: Each number in the table below is compared with its official name at least once in `tools/src/__tests__/`, in an event that a normalizer made from a record. An activity is compared in each class that can have it.
- AC-3: The expected names are written by hand in the tests. They are not read from the schema copy, the normalizer or the output.
- AC-4: IF a number is changed to another valid one with a different name, in both the normalizer and the expected number of its test, THEN THE SYSTEM SHALL fail a test that shows the expected and the actual name. The testing phase tries this once for each of the five sources, in a temporary copy, and records the results.
- AC-5: IF the work finds a wrong number, THEN the normalizer and `docs/ocsf-aws-mapping.md` are corrected together. If none is found, neither changes, and `test-results.md` says so.

### Unchanged behaviour

- AC-6: No answer of a tool changes: the stored reference results stay as they are, and `npm test` passes.

## Numbers to cover

Read from `tools/src/aws/`. The names are those of the schema copy.

| Field | Source and class | Values |
|---|---|---|
| `activity_id` | CloudTrail, API Activity (6003) | 0 Unknown, 1 Create, 2 Read, 3 Update, 4 Delete, 5 List, 99 Other |
| `activity_id` | CloudTrail, Authentication (3002) | 0 Unknown, 1 Logon |
| `activity_id` | CloudTrail, User Management (3007) | 0 Unknown, 1 Create, 2 Update, 3 Delete, 8 Password Change, 9 Password Reset, 10 Attach Policies, 11 Detach Policies, 12 Enable MFA Factors, 13 Disable MFA Factors, 18 Add Programmatic Credentials, 19 Remove Programmatic Credentials |
| `activity_id` | CloudTrail, Role Management (3008) | 0 Unknown, 1 Create, 2 Update, 3 Delete, 8 Attach Policies, 9 Detach Policies |
| `activity_id` | GuardDuty, Detection Finding (2004) | 0 Unknown, 1 Create, 2 Update |
| `activity_id` | DNS, DNS Activity (4003) | 6 Traffic |
| `activity_id` | Flow logs, Network Activity (4001) | 6 Traffic |
| `activity_id` | S3 access logs, Datastore Activity (6005) | 0 Unknown, 1 Read, 5 Write, 7 Delete, 8 List, 99 Other |
| `status_id` | CloudTrail | 0 Unknown, 1 Success, 2 Failure |
| `status_id` | S3 access logs | 1 Success, 2 Failure |
| `severity_id` | GuardDuty | 0 Unknown, 2 Low, 3 Medium, 4 High, 5 Critical |
| `severity_id` | The other four | 0 Unknown |
| `action_id` | Flow logs | 0 Unknown, 1 Allowed, 2 Denied, 99 Other |
| `rcode_id` | DNS | The 20 results in `docs/ocsf-aws-mapping.md`, "What `rcode_id` says", and 99 Other |

Four more numbers are always the same: `device.type_id` and `connection_info.direction_id` in flow logs, and `databucket.type_id` and `databucket.file.type_id` in S3 access logs. AC-1 covers them, because `namesIn` lists them too.

## Roadmap criteria

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-3 |
| AC-2 | AC-2, AC-3 |
| AC-3 | AC-4 |
| AC-4 | AC-5, AC-6 |

## Non-functional requirements

- **Security:** no credential, permission, network use or runtime code is touched, unless AC-5 applies. The test records keep using example values.
- **Compatibility:** no dependency is added.
- **Performance and accessibility:** not affected.

## Out of scope

- Comparing the numbers in `docs/ocsf-aws-mapping.md` with the names.
- Long descriptions of the numbers.
- Any change to a tool.
- Category and type numbers. `namesIn` leaves them out because they follow from the class and the activity, and the validator checks that they do.

## Risks

- **The expected names are copied from the output, so they repeat a mistake.** AC-3 forbids it. AC-4 shows that the comparison can fail, but not where a name came from. The names in the table above give a second place to compare with.
- **A correct name can still hide a wrong choice.** "Create" does not say what was created. The roadmap item accepts this limit.
- **A wrong number turns up, and correcting it would change a tool's answer.** AC-5 and AC-6 would then conflict. The work stops there, because the item allows no changed answer.

Nothing open.

## Spec delta

### MODIFIED event-format: Validate events against the pinned schema in tests
Base: 9f8b3c9c

Tests can check an event against a copy of the OCSF schema stored in the repository, without a network call. An invalid event is rejected with the path of the problem. The copy also holds the official OCSF name of each enumeration value, except most observable types, and the tests of converted Okta and AWS events compare these names with the expected ones. A valid number with the wrong name therefore fails a test. The running server loads neither the validator nor the schema copy.
