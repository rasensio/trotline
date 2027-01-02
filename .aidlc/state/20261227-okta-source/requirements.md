# Requirements: support Okta System Log exports

Source: `roadmap-item.md` (PRD requirements SRC-001 and SRC-002, `docs/product/prd.md:233-234`).

Okta is a service that companies use for sign-in. Its **System Log** records who signed in, and who changed a user, a role or an application. This change lets an investigation read exported System Log files. It adds three things:

1. A **normalizer**, which converts each Okta record to OCSF, the common event format of this project.
2. A **mapping pack**, which says which Okta events suggest which attack techniques.
3. A **field-mapping document**, which says where each Okta field goes.

It is also a test: the project claims that a new source needs only its own files. Each place where that is not true is written down as a **design fault**.

## What happens today

Read in this branch at `0d43caa`, which is level with `main`.

- **Okta is not a source.** `SCOPED_SOURCES` names seven sources (`tools/src/types.ts:19`), and a manifest that names `okta` is refused.
- **An Okta normalizer exists, but only as test code.** `tools/src/__tests__/okta/normalizer.ts` knows five event types: four for sign-ins and one for an account lock. Its tests and seven synthetic records are in the same folder tree. The item does not mention it.
- **Registration is two places in the server and one in the catalog:** the list of names in `tools/src/types.ts:19`, an entry in `tools/src/backends/sources.ts`, and a line in `catalog/packs.ts`. The comment in `sources.ts` says that no tool has to change.
- **Two things already speak against the claim:**
  - Registering a second source in a copy made 30 tests in 10 files fail, and the type check of two test files. This was measured for `.aidlc/roadmap/inbox/20270101-new-source-fails-tests.md` and not repeated here.
  - The code that writes an OCSF event as an answer names its source as `ocsf` in fixed text (`tools/src/backends/ocsf-shape.ts:238`). Another source cannot use it unchanged.

## User stories

- As an incident analyst, I want to load an Okta export, so that I can investigate an incident that starts at the identity provider.
- As an incident analyst, I want events that the tool does not know to be counted, so that I do not take a gap for a quiet log.
- As a maintainer, I want every change outside the source's own files to be listed, so that I know what still ties the project to AWS.

## Acceptance criteria

### Conversion

- AC-1: An Okta normalizer under `tools/src/` implements the `Normalizer` interface and converts at least the event types in the table below. Each name is in Okta's published list of event types.

| Family | Event types |
|---|---|
| Sign-in | `user.session.start`, `user.session.end`, `user.session.access_admin_app`, `user.authentication.auth`, `user.authentication.sso` |
| Multi-factor | `user.authentication.auth_via_mfa`, `user.mfa.okta_verify.deny_push`, `user.mfa.attempt_bypass`, `user.mfa.factor.activate`, `user.mfa.factor.update`, `user.mfa.factor.deactivate`, `user.mfa.factor.reset_all` |
| User | `user.lifecycle.create`, `user.lifecycle.activate`, `user.lifecycle.deactivate`, `user.lifecycle.suspend`, `user.lifecycle.unsuspend`, `user.lifecycle.delete.initiated`, `user.lifecycle.delete.completed`, `user.account.lock`, `user.account.unlock`, `user.account.unlock_by_admin`, `user.account.update_profile`, `group.user_membership.add`, `group.user_membership.remove` |
| Credential | `user.account.reset_password`, `user.account.update_password`, `system.api_token.create`, `system.api_token.revoke` |
| Role | `user.account.privilege.grant`, `user.account.privilege.revoke`, `group.privilege.grant`, `group.privilege.revoke`, `iam.role.create`, `iam.role.update`, `iam.role.delete`, `iam.resourceset.bindings.add`, `iam.resourceset.bindings.delete` |
| Application | `application.lifecycle.create`, `application.lifecycle.update`, `application.lifecycle.deactivate`, `application.user_membership.add`, `application.user_membership.remove`, `app.oauth2.client.lifecycle.create` |

- AC-2: WHEN the tests convert a synthetic record of each event type in AC-1, THE SYSTEM SHALL produce one event that passes the validator for the pinned OCSF schema, with the class, activity, status and field values that `docs/ocsf-okta-mapping.md` states. The expected values are written by hand, and include the official OCSF name of each number.
- AC-3: WHEN Okta reports the outcome `FAILURE` or `DENY`, THE SYSTEM SHALL give the event the OCSF status Failure. An outcome that says neither success nor failure keeps its own word and counts as neither.
- AC-4: WHEN an event changes a user, a role or an application, THE SYSTEM SHALL keep who acted apart from what was changed. IF the record does not name one of them, THEN THE SYSTEM SHALL list it as missing and never fill it from the other.
- AC-5: IF a field that the document calls expected is absent, null, blank or of the wrong type, THEN THE SYSTEM SHALL still give a valid event and list the field as missing.
- AC-6: IF a record is not a JSON object or has no usable time, THEN THE SYSTEM SHALL report it as `unparsed`. IF its event type is missing or not known, THEN THE SYSTEM SHALL report it as `unclassified`. The reason never quotes the record.

### Use in an investigation

- AC-7: WHEN the manifest of a bundle gives a file the source `okta`, THE SYSTEM SHALL load it with one System Log record per line. The bundle needs no AWS file.
- AC-8: WHEN Okta records are loaded, THE SYSTEM SHALL return them from `evidence_search` and `evidence_aggregate` with the source `okta`. The filters for class, actor, operation, source address, time and `errorsOnly` find them. The operation is the Okta event type, unchanged.
- AC-9: WHEN a file holds records of unknown types, unreadable lines or records without a usable time, THE SYSTEM SHALL count each of them in `list_sources` and in `coverage`. A test compares the sum with the number of lines, so that no record is lost without a count.
- AC-10: WHEN a record is returned, THE SYSTEM SHALL give it the scope that the manifest states for its file. `SEC_ACCEPT_UNKNOWN_SCOPE` accepts `okta`.
- AC-11: What protects evidence today also holds for Okta: known secrets are hidden in every answer, the untrusted mark is there, `get_original` returns the exact line except for hidden secrets, and IDs stay the same when the bundle is loaded again. Tests plant a known kind of secret and an instruction in Okta fields that a user can choose, such as the user agent and the display name.

### Techniques

- AC-12: A mapping pack for Okta under `catalog/packs/` passes the pack checks, and each entry has a reason and a reference. It links at least these events, which a stolen-identity incident is likely to need: `user.session.start`, `user.account.lock`, `user.mfa.okta_verify.deny_push`, `user.mfa.factor.activate`, `user.mfa.factor.deactivate`, `user.mfa.factor.reset_all`, `user.lifecycle.create`, `user.account.privilege.grant`, `group.privilege.grant` and `system.api_token.create`.
- AC-13: `docs/ocsf-okta-mapping.md` lists each event type of AC-1 that the pack does not link, with the reason.
- AC-14: WHEN `catalog_lookup` is asked for a linked Okta event, THE SYSTEM SHALL return its techniques. For an unlinked one it says that there is no mapping and that this does not mean that the event is harmless.

### Documents

- AC-15: `docs/ocsf-okta-mapping.md` gives the OCSF class and activity of each event type, and a row for each field of Okta's documented log record: an OCSF path, or the reason for having none. `npm test` fails when a path is not in the pinned schema, when a field of the test data has no row, or when the document and the normalizer disagree on the event types.
- AC-16: The document says how to get a file with one record per line, from an export that is one JSON list too. It says that the test data follows Okta's public documentation, and that no real export was tried.

### The source changes only its own files

- AC-17: Outside `.aidlc/`, the pull request changes only:
  - the source's own files: its code, its pack, its document and its tests, including the trial normalizer that they replace;
  - its test data;
  - its registration, in the three places under "What happens today".

  Every other changed file is listed in `docs/ocsf-okta-mapping.md` under "Design faults", with what was changed and why it could not be avoided. The list is compared with the files of the pull request.
- AC-18: No list entry of AC-17 is a change to the names, arguments or descriptions of the tools, the fields of an answer, the OCSF types, the `Normalizer` interface or the system prompt. A change that needs one of these is not made: it stops the work.
- AC-19: Test data is synthetic. Names and IDs are fictional, mail addresses use `example.com`, `example.org` or `example.net`, and network addresses come from the ranges reserved for documentation. A test checks the addresses.

### Unchanged behaviour

- AC-20: The bundles under `evidence/` are not changed and give the same answers as before from every tool. The one exception is that `list_sources` has one more entry, `okta`, with the state `absent`.
- AC-21: A shared test that is changed because one more source exists still fails for the fault it was written for. This is shown once for each changed test by putting the fault in a copy.
- AC-22: The server makes no network call, offers the same ten read-only tools, and needs no new package. `npm run build` and `npm test` pass without a network connection.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-11 |
| AC-2 | AC-12 to AC-14 |
| AC-3 | AC-15, AC-16 |
| AC-4 | AC-17, AC-18, AC-21 |
| AC-5 | AC-19 |

AC-20 and AC-22 protect what works today.

## Decisions

- **The source is Okta System Log.** Decided in `roadmap-item.md`, `## Decisions` (D-2).

The others are explained in `unattended-stops.md`, with how to switch.

- **The event types are those in AC-1.** The item names only families. Entry 2.
- **The pack covers the steps of a stolen-identity incident**, because the test incident is not written yet. Entry 3.
- **Shared tests that fail only because a source was added are corrected here** and listed as design faults. Entry 4.
- **Only a manifest can name an Okta file, with one record per line.** Entry 5.

## Non-functional requirements

- **Security:** log content is untrusted data. It is never followed as instructions, and no reason or error quotes it. No credential, sign-in or connection to Okta is added. The review phase looks at AC-4, AC-10 and AC-11.
- **Secrets:** only the known kinds of secret are hidden, as for other sources. A token in a format of Okta's own is not recognised. The document says so.
- **Performance:** the file is read in parts like other logs. The limits for 500,000 events are not measured again for Okta.
- **Accessibility:** no user interface changes.

## Out of scope

- A connection to a live Okta organisation.
- The test incident (`20261227-non-aws-incident`) and the guide for adding a source (`20261227-add-a-source-guide`).
- Other Okta events, such as changes to policies, network zones and identity providers, and the detections of Okta's own threat products. They are counted as of an unknown kind.
- Okta's CSV export, and a snapshot of Okta users and roles for `inventory_search`.
- Advice for the agent on reading Okta logs, and hiding further kinds of secret.
- Matching an Okta user to a user of another product.

## Risks

- **Real exports can differ from the documentation.** Unknown types are counted (AC-9), and AC-16 says that no real export was tried.
- **A valid event can say the wrong thing.** The validator cannot tell. AC-2 compares values written by hand from the descriptions of Okta and OCSF.
- **Okta's newer and older platforms record the same action differently.** A refused push is `user.mfa.okta_verify.deny_push` on the older one, and a failed general event on the newer one. The design states which records the normalizer tells apart.
- **Changing shared tests could hide a real fault.** AC-21 checks each one.
- **The stored answers of `list_sources` change.** A person approves changed stored answers before they are merged. This is the open decision below.

## Open decision

One, in `requirements-questions.md`: whether the stored answers may change as AC-20 says. The recommended option was taken without a person, and the pull request waits for the answer.

## Spec delta

### MODIFIED event-format: Define events in one OCSF version
Base: d6cef7e8

The code defines types for eight OCSF 1.10.0 classes: API Activity (6003), Authentication (3002), User Management (3007), Role Management (3008), Detection Finding (2004), DNS Activity (4003), Network Activity (4001) and Datastore Activity (6005). The version is declared once in the code. The deprecated classes 3001 and 3005 are not used. The server converts AWS and Okta evidence to these types, but the tools do not return them yet.

### MODIFIED event-format: Convert source records through one normalizer interface
Base: 04d4ec60

The code exports one vendor-neutral interface for turning source records into OCSF events. A record gives zero or more events, or is reported as unparsed or unclassified with a reason. The result can also carry the original record, the fields the source did not supply, and the scope of the evidence. The running server uses it for all AWS and Okta evidence.

### ADDED event-format: Convert exported Okta records to OCSF

A normalizer converts Okta System Log records about sign-ins, multi-factor checks, users, credentials, roles and applications as `docs/ocsf-okta-mapping.md` describes. Each becomes one event that is valid against the pinned schema. The outcomes `FAILURE` and `DENY` become the status Failure. Who acted is kept apart from who or what was changed. A record of another event type is reported as unclassified, and one without a usable time gives no event.

### ADDED event-format: Document how Okta fields map to OCSF

`docs/ocsf-okta-mapping.md` gives the OCSF class and activity for each supported Okta event type, and an OCSF path or a reason for having none for each field of the log record. It also lists every change outside the source's own files that adding Okta needed. `npm test` fails when a path does not exist in the pinned schema, when a field of the test data has no row, or when the event types differ from those of the code.

### ADDED evidence-access: Load Okta System Log files

A file that the manifest gives the source `okta` holds one Okta System Log record per line. `evidence_search` and `evidence_aggregate` find its events, with the Okta event type as the operation. Records of unknown types, unreadable lines and records without a usable time are counted. The records have the scope that the manifest states for the file. Without a manifest, no Okta file is loaded.

### MODIFIED technique-catalog: Link events to techniques in mapping packs
Base: 22d888eb

The links from events to techniques are in mapping packs in `catalog/`. A source has one pack, and can have a second one for its links from Sigma rules. Each entry has a source, an event match, a technique, a reason and a reference. An event is matched by its whole name, without regard to letter case. A new pack needs at most one line that registers it. The AWS pack holds the links of the Threat Technique Catalog for AWS, with current technique IDs. Where that catalog names an event differently from CloudTrail, the pack has the name that CloudTrail records. For three of these names, AWS does not fully confirm the new one, and the list of names says so. Names that could not be confirmed are listed as such. The Okta pack holds links for Okta System Log events. An entry from a Sigma rule also has the rule's ID, title, author and licence, and no lookup uses it until it is marked as reviewed.
