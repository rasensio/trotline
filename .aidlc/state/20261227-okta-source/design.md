# Design: support Okta System Log exports

Okta becomes the eighth source of the tool server. A new normalizer converts each record to OCSF, the common event format of this project. A new format file says which fields are searched and returned. A mapping pack links events to techniques, and a document describes the mapping. No tool, answer field, OCSF type, interface or prompt changes (AC-18).

Checked for this design on 2027-01-01, in a copy of this branch:

- **Which shared files break.** Okta was registered with the format of `ocsf` and a small pack. 30 tests in 10 files failed, and the type check of two test files. They are under "Design faults" below.
- **Which event shapes are valid.** One made-up event of each planned class was given to the validator for the pinned schema.
- **What Okta documents.** The list of event types (`https://developer.okta.com/docs/okta-event-types.csv`), and the schema `LogEvent` in version 2026.44.0 of Okta's API description (`https://github.com/okta/okta-management-openapi-spec`). All 44 types of AC-1 are in the list.

## What exists already

| Need | Existing code | Use |
|---|---|---|
| Convert one record | `Normalizer` and `normalizeRecord` in `tools/src/normalizer.ts` | As it is |
| Read Okta records | The trial in `tools/src/__tests__/okta/normalizer.ts` | Its rules for time, user, address and severity move to the new file. The trial is deleted |
| Load a file, count bad lines, make IDs, apply the scope of the manifest | `loadLines` in `tools/src/backends/records.ts` | As it is |
| Register a source | `SCOPED_SOURCES` in `tools/src/types.ts`, `SOURCES` in `tools/src/backends/sources.ts` | One name and one entry |
| Filter and group | `CallValues` in `filter-values.ts`, and the kind `calls` in `searched-sources.ts` | As it is: all Okta events are of this kind |
| Say what is missing or not shown | `withGaps` and `readField` in `gaps.ts`, `notShownBy` in `not-shown.ts` | As it is |
| Hide secrets, mark as untrusted, return originals | The exit of all answers in `tools.ts` | As it is |
| Link events to techniques | `catalog/packs.ts`, and `packProblems` in the tests | One line |
| Write the answer for an OCSF event | `toCall` in `ocsf-shape.ts` | **Not usable:** it is not exported, and names its source `ocsf` in fixed text |

`aws-shape.ts` shows the pattern for a source with its own answers. Okta follows it.

## Components

| File | Content | New or changed |
|---|---|---|
| `tools/src/okta/event-types.ts` | The table of the 44 event types | New |
| `tools/src/okta/system-log.ts` | The normalizer `oktaSystemLog` | New, replaces the trial |
| `tools/src/backends/okta-shape.ts` | The format `OKTA`: returned fields, filter values, answer | New |
| `catalog/packs/okta.json` | The mapping pack | New |
| `docs/ocsf-okta-mapping.md` | The field mapping, the events without a link, the design faults | New |
| `tools/src/types.ts`, `tools/src/backends/sources.ts`, `catalog/packs.ts` | The registration | One line each, and one import |

`sources.ts` gets `okta: { fixedFiles: [], load: loadLines, format: OKTA }`. The empty list means that only a manifest can name an Okta file (AC-7).

## Conversion (AC-1 to AC-6)

```ts
// event-types.ts
type Kind =
  | { class: 3002; activity: number; name?: string; factor?: number }
  | { class: 3007 | 3008 | 6003; activity: number; name?: string };
export const EVENT_TYPES: ReadonlyMap<string, Kind>;

// system-log.ts
export const oktaSystemLog: Normalizer;
```

`type_uid` is the class number times 100 plus the activity. `name` is the OCSF `activity_name`, and is there exactly when the activity is Other (99).

### Class and activity of each event type

| Event types | Class | Activity |
|---|---|---|
| `user.session.start`, `user.authentication.sso` | Authentication (3002) | Logon (1) |
| `user.session.end` | 3002 | Logoff (2) |
| `user.session.access_admin_app` | 3002 | Other: "Admin app access" |
| `user.authentication.auth` | 3002 | Other: "User authentication" |
| `user.authentication.auth_via_mfa` | 3002 | Other: "Factor verification" |
| `user.mfa.okta_verify.deny_push` | 3002 | Other: "Push rejected", with the factor Push Notification (5) |
| `user.mfa.attempt_bypass` | 3002 | Other: "Factor bypass attempt" |
| `user.mfa.factor.activate` | User Management (3007) | Enable MFA Factors (12) |
| `user.mfa.factor.deactivate`, `user.mfa.factor.reset_all` | 3007 | Disable MFA Factors (13) |
| `user.mfa.factor.update`, `user.account.update_profile` | 3007 | Update (2) |
| `user.lifecycle.create` | 3007 | Create (1) |
| `user.lifecycle.activate`, `user.lifecycle.unsuspend` | 3007 | Enable (4) |
| `user.lifecycle.deactivate`, `user.lifecycle.suspend` | 3007 | Disable (5) |
| `user.lifecycle.delete.initiated` | 3007 | Other: "Deletion started" |
| `user.lifecycle.delete.completed` | 3007 | Delete (3) |
| `user.account.lock` | 3007 | Lock (6) |
| `user.account.unlock`, `user.account.unlock_by_admin` | 3007 | Unlock (7) |
| `user.account.update_password` | 3007 | Password Change (8) |
| `user.account.reset_password` | 3007 | Password Reset (9) |
| `group.user_membership.add`, `group.user_membership.remove`, `application.user_membership.add`, `application.user_membership.remove` | 3007 | Update (2) |
| `user.account.privilege.grant` | 3007 | Assign Privileges (14) |
| `user.account.privilege.revoke` | 3007 | Remove Privileges (15) |
| `system.api_token.create` | 3007 | Add Programmatic Credentials (18) |
| `system.api_token.revoke` | 3007 | Remove Programmatic Credentials (19) |
| `iam.role.create` | Role Management (3008) | Create (1) |
| `iam.role.update` | 3008 | Update (2) |
| `iam.role.delete` | 3008 | Delete (3) |
| `iam.resourceset.bindings.add` | 3008 | Other: "Role assigned" |
| `iam.resourceset.bindings.delete` | 3008 | Other: "Role assignment removed" |
| `group.privilege.grant` | 3008 | Other: "Privileges granted to a group" |
| `group.privilege.revoke` | 3008 | Other: "Privileges revoked from a group" |
| `application.lifecycle.create`, `app.oauth2.client.lifecycle.create` | API Activity (6003) | Create (1) |
| `application.lifecycle.update` | 6003 | Update (3) |
| `application.lifecycle.deactivate` | 6003 | Other: "Deactivate" |

A step that is not a new session is Other and not Logon, so that one sign-in is not counted several times.

### Who acted, and what was changed (AC-4)

- **In a sign-in event,** `actor` of the record is the user of the event.
- **In every other event,** `actor` becomes `actor.user`, and the changed object is read only from `target`. Nothing is copied from one to the other.
- **The changed user** is the first target of the type `User`. An `AppUser` is the account inside an application, so it does not count.
- **The changed role** is the target whose type holds the word "role", when there is exactly one.
- **Every target that is not the changed user or role** goes to `resources[]` with its type, ID and name, when it has an ID or a name.
- **What is not there** is listed in `missing`: `user.uid` and `user.name`, `iam_role.name`, or `resources[].name` for an application event without a usable target.

Okta gives the targets no fixed order and names only the types `User` and `AppInstance` in its description. So the word "role" is an assumption. When it is wrong, the role is reported as missing and the target is still in `resources[]`. The document says so.

### Result, severity and time

| Okta `outcome.result` | OCSF `status_id` |
|---|---|
| `SUCCESS`, `ALLOW` | Success (1) |
| `FAILURE`, `DENY` | Failure (2) |
| `UNKNOWN` | Unknown (0) |
| Absent, null, blank or no text | Unknown (0), and listed as missing |
| Any other, such as `CHALLENGE` or `UNANSWERED` | Other (99), with Okta's word in `status` |

- `outcome.reason` becomes `status_detail`.
- The severities `INFO` and `DEBUG` become Informational (1). `WARN` and `ERROR` become Other (99) with Okta's word, because Okta does not say whether someone has to act.
- A time needs a full date, a time and a zone, as in the trial. A record with another time is counted in `noUsableTime`, and is still returned when no time filter is set.
- The event type is checked before the time. So an unknown type is `unclassified`, also without a time.
- The normalizer takes the text of a line, or an object. `records.ts` gives it an object when a record without a usable time is nested too deep to be written again. The trial refused that, which would have made the whole file fail.

### The other fields

| Okta field | OCSF path |
|---|---|
| `uuid` | `metadata.original_event_uid` |
| `published` | `time`, `metadata.original_time` |
| `eventType` | `metadata.event_code`, and `api.operation` in 6003 |
| `version` | `metadata.log_version` |
| `displayMessage` | `message` |
| `transaction.id` | `metadata.correlation_uid` |
| `transaction.detail.requestApiTokenId` | `credential_uid` of the user who acts |
| `actor.id`, `alternateId`, `displayName`, `type` | `uid`, `name`, `display_name`, `type` of the user who acts |
| `authenticationContext.externalSessionId` | `session.uid` in 3002, `actor.session.uid` in the others |
| `authenticationContext.credentialType` | `auth_factors[]`, for `user.authentication.auth_via_mfa` only |
| `client.ipAddress` | `src_endpoint.ip` |
| `client.userAgent.rawUserAgent` | `http_request.user_agent` |
| `client.id` | `actor.app_uid` |
| `client.zone` | `src_endpoint.zone` |
| `client.geographicalContext`: city, state, postal code, position | `src_endpoint.location` |
| `request.ipChain[].ip` | `http_request.x_forwarded_for` |
| `securityContext`: `asNumber`, `asOrg`, `isp`, `domain` | `src_endpoint.autonomous_system`, `.isp`, `.domain` |
| The tenant of the manifest | `metadata.tenant_uid` |

These have no path, and the document gives the reason for each: `debugContext` (Okta says that it is no contract), `legacyEventType`, `client.device`, `client.userAgent.os` and `.browser` (parts of the user agent), the country (OCSF wants a code of two letters, Okta writes a name), the risk, behaviour and bot results (products of Okta's own, out of scope), and the rest that only adds detail. They stay in the original, which `get_original` returns.

**Expected fields**, listed in `missing` when absent: the event ID, the tenant, the address, the result, the severity, the user who acts, what was changed, the session of a sign-in event, the application of a single sign-on, and the factor of a factor check. These are the fields that the document calls expected (AC-5).

## Answers (AC-8 to AC-11)

`OKTA` has one kind, `calls`. Each returned field is read from the event. Whether it is missing is decided from the original record, as for AWS.

| Returned field | Value | When it is not there |
|---|---|---|
| `eventTime` | `published`, as written | Gap |
| `operation` | `eventType`, unchanged | Cannot happen: the record is then of an unknown kind |
| `service` | `Okta`, and for `user.authentication.sso` the name of the application | Gap for the application |
| `actor` | `alternateId`, else the ID | Gap |
| `sourceIP` | `client.ipAddress` | Gap |
| `userAgent` | `rawUserAgent` | Gap |
| `region` | Okta has none | Always a gap |
| `readOnly` | Always `false` | |
| `errorCode` | `null` for a success, `outcome.reason` for a failure | Gap, also when the result is neither |
| `signInResult` | For every 3002 event except a sign-out | `unclear` |
| `accessKeyId` | The ID of the API token that was used | `null` |

- `eventCategory` and `recipientAccountId` are left out. They are optional, and Okta has nothing like them. `region` is not left out, because it is a filter and a group of this class.
- The filter `actor` compares the ID and the `alternateId`, so a person is found by either. It does not compare the display name, which a user can choose.
- What was changed has no field of its own in an answer, for any source. `target` is named in `notShown`, and `get_original` returns it. A new field would change the answers (AC-18).
- The documented field names of `LogEvent` are given to `notShownBy`, so that made-up names cannot push them out of the list.
- The scope comes from the manifest, because an Okta record names no organisation (AC-10).
- `coverage`, `list_sources`, `SEC_ACCEPT_UNKNOWN_SCOPE`, hidden secrets, the untrusted mark and stable IDs work from the registration alone (AC-9 to AC-11).

### Data flow

1. The manifest names a file with the source `okta` and its scope.
2. `loadLines` reads each line. A line that is no JSON object is counted as `notParsed`.
3. `oktaSystemLog` converts the record. An unknown type is counted as `unknownKind`, and its scope is counted too.
4. `OKTA.valuesOf` keeps the values for filters. The event itself is not kept.
5. A search picks records by these values, makes the event again from the line and writes the answer.
6. `tools.ts` hides known secrets and adds the mark.

## The mapping pack (AC-12 to AC-14)

Each entry has the ATT&CK page of its technique as the reference, and a reason of its own that follows Okta's description of the event.

| Event | Technique |
|---|---|
| `user.session.start` | T1078.004 Cloud Accounts, T1110 Brute Force |
| `user.account.lock` | T1110 Brute Force |
| `user.mfa.okta_verify.deny_push`, `user.authentication.auth_via_mfa` | T1621 Multi-Factor Authentication Request Generation |
| `user.session.access_admin_app` | T1538 Cloud Service Dashboard |
| `user.mfa.factor.activate` | T1098.005 Device Registration |
| `user.mfa.factor.deactivate`, `user.mfa.factor.reset_all` | T1556.006 Multi-Factor Authentication |
| `user.lifecycle.create` | T1136 Create Account |
| `user.lifecycle.deactivate`, `user.lifecycle.suspend`, `user.lifecycle.delete.completed` | T1531 Account Access Removal |
| `user.account.reset_password`, `user.account.update_password`, `system.api_token.create`, `group.user_membership.add` | T1098 Account Manipulation |
| `user.account.privilege.grant`, `group.privilege.grant`, `iam.resourceset.bindings.add`, `iam.role.update` | T1098.003 Additional Cloud Roles |
| `app.oauth2.client.lifecycle.create` | T1671 Cloud Application Integration |

The other 23 event types have no link. The document gives the reason for each, such as: it undoes access, it follows a linked event, or Okta does not say enough to choose a technique (`user.mfa.attempt_bypass`).

**Four techniques must not be linked:** T1098.001, T1136.003, T1078 and T1496.A007. `catalog_lookup` shows the events of every pack with a technique, and the stored and frozen answers hold these four. A link to T1136.003 was tried, and the frozen answer for `iam:CreateUser` changed. AC-20 does not allow that. So `user.lifecycle.create` and `system.api_token.create` get the parent technique, which is right and less exact. Answers about other techniques, such as T1098.003, get the Okta events beside those of CloudTrail. The format of the packs was made for that.

## Design faults (AC-17, AC-18, AC-21)

The document has a section "Design faults" with these files. A test compares its file names with this fixed list, and the testing phase compares it with the files of the branch.

| File | Why it has to change | What changes |
|---|---|---|
| `evaluation/__tests__/before-bundle-manifest.test.ts` | Leaves out only the entry named `ocsf` | Leaves out `okta` too, by name |
| `evaluation/reference-results/demo-incident/list_sources/all.json`, and the same file of `sample-incident` | Name every source | One more entry, `absent`, written by `npm run reference:update` |
| `tools/src/__tests__/list-sources.test.ts` | Expects exactly seven entries, and its table of sources must be complete | Expects the eighth as `absent` |
| `tools/src/__tests__/guidance-for-sources.test.ts` | Takes every source except `ocsf` for AWS | Leaves out `okta` too |
| `tools/src/__tests__/hide-answers.test.ts` | Counts one hidden secret, and one failed entry, for each source | The numbers for eight sources |
| `tools/src/__tests__/filter-values.test.ts` | Its table must have every source with fixed files | Leaves out `okta` too |
| `tools/src/__tests__/manifest-loading.test.ts` | Loads a file of every source | Gets an Okta file |
| `tools/src/__tests__/bundle-manifest.test.ts`, `bundle-manifest-docs.test.ts`, `start-server.test.ts` | Use `okta` as the example of an unknown source | Use `noSuchSource` |
| `docs/bundle-manifest.md` | Names every source, and says that only an OCSF file can be refused without stopping the others | A row for `okta`, and the statement holds for both |
| `README.md` | Names every source that can be accepted | `okta` in the list, and a link to the new document |
| `docs/ARCHITECTURE.md` | Says that Okta is test code and not supported | Says that it is a source |

Each source is left out by its name and never by a rule such as "every source without fixed files". A later source then fails these tests again, and somebody looks at it. For AC-21, each changed test is run once in a copy with the fault that it was written for, and the results go to the test record.

The document also lists **ties that needed no change**:

- `isAddress` is imported from `tools/src/aws/fields.ts`, although it has nothing to do with AWS. A test allows only that file to import `node:net`.
- The description of `list_sources` names only `ocsf` as a source whose other files still load when one fails. This holds for `okta` too, but a description must not change (AC-18).
- `catalog/README.md` lists the AWS pack by name and not the new one. Changed in review: it now names both, and is a design fault (code-review F5).

## Tests

| File | Checks | Criteria |
|---|---|---|
| `okta-normalizer.test.ts` (rewritten) | One expected event for each type, written by hand, with the official names of the numbers; missing and wrong fields; results; reasons | AC-1 to AC-6 |
| `okta-fixtures.test.ts` (extended) | Made-up IDs, reserved addresses and domains, no secret, a record of every type | AC-19 |
| `okta-source.test.ts` (new) | Through an MCP client with a manifest: filters, groups, counts against the number of lines, scope, planted secret and instruction, originals, IDs, a bundle with only Okta | AC-7 to AC-11 |
| `okta-pack.test.ts` (new) | The ten required links, a reason for every type without a link, the four techniques that must not be linked, `catalog_lookup` | AC-12 to AC-14 |
| `okta-mapping.test.ts` (new) | The document against the schema, the fixtures, the table of event types, the pack and the list of design faults | AC-13, AC-15 to AC-17 |

All are in `tools/src/__tests__/`. The fixtures stay in `fixtures/okta-system-log/`. `events.jsonl` grows to one or more records for each of the 44 types. The planted secret is made inside the test and not stored. The tests of the trial keep the criteria that they name, as far as the new code still does the same.

`npm run build`, `npm test` and `ocsf-isolation.test.ts` cover AC-20 and AC-22: no package, no network, ten read-only tools.

## Decisions

1. **Okta has its own format file, and `ocsf-shape.ts` is not opened up.** The alternative is to export `toCall` with the source as a parameter. That changes the core, which this item must avoid. It would also lose what the original says: `ocsf-shape.ts` reads gaps from an OCSF line, and an Okta line has other names. The cost is about 100 lines that are similar to `aws-shape.ts`.
2. **All event types are in one table.** The normalizer, the document test and the fixture test read it, so they cannot name different types. The expected events in the tests are still written by hand.
3. **Admin rights of a group are Role Management.** OCSF has a class for groups (3006), but this project has no types for it, and adding one is not allowed (AC-18). API Activity would fit too, but an analyst who searches role changes would then not find an administrator who was made through a group. The role is reported as missing, which is true: Okta names it only in `debugContext`.
4. **The pack uses parent techniques where the exact one would change a stored answer.** See above. Logged as entry 7 in `unattended-stops.md`.
5. **`ALLOW` is a success.** AC-3 names only the failures. `ALLOW` is the opposite of `DENY` in Okta's list, so it says success.
6. **The operation is read from `metadata.event_code`.** The validator refuses `api` in the classes 3002, 3007 and 3008 without the OCSF profile for cloud events, which also requires a cloud provider.

None of these binds the whole project, so the decision register gets no entry. ADR-0001 (the package `yaml`) is not touched.

## Security, performance and accessibility

- **Untrusted input:** every value is checked for its type before use. Keys are read with `get`, which finds only own names. No reason or error quotes a record. An address must be a valid IP address without a zone.
- **Who acted and what was changed** are never mixed (AC-4). The review phase looks at this, at the scope (AC-10) and at the protection of evidence (AC-11).
- **Secrets:** only the known kinds are hidden. A token in a format of Okta's own is not recognised, and the document says so. `requestApiTokenId` is the ID of a token and not the token.
- **No sign-in, credential, permission, network call or infrastructure is added.** Nothing here needs a security confirmation.
- **Performance:** each record is converted once at loading and once when it is returned, as for the other sources. Lookups by type use a map.
- **Accessibility:** no user interface changes.

## Risks

| Risk | What limits it |
|---|---|
| Real exports differ from the description | Unknown types and bad lines are counted, missing fields are listed, and the document says that no real export was tried |
| A target type for a role has another name | The role is then missing and never guessed. The target stays in `resources[]` and in the original |
| A refused push on the newer platform looks like any failed factor | The document says so. Both event types are linked to T1621, and the reason of the second one tells the analyst to look at the result |
| `SUCCESS` of `user.session.start` does not prove a session | Okta says so in its list. The document and the reason in the pack repeat it |
| A changed shared test hides a fault | AC-21: each one is shown to fail for its fault |
| The stored answers change in more than one entry | `reference-results.test.ts` and the frozen answers fail. Only `list_sources` may differ |

Whether the stored answers of `list_sources` may change is already asked in `requirements-questions.md`, question 1. This design follows its option A and adds no question.

Nothing open
