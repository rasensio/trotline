# Requirements: OCSF event types, schema validation and the AWS mapping

Source: `roadmap-item.md` (PRD requirements NOR-001, NOR-002 and NOR-003, `docs/product/prd.md`, section 7, Stage 1).

**OCSF** (Open Cybersecurity Schema Framework) is an open, vendor-neutral format for security events. Each kind of event is a **class** with a number, such as API Activity (6003). A **mapping** says which OCSF field each AWS log field becomes. This change adds the types, a validator that only tests use, and the mapping document. It converts no real records; the AWS normalizers item does that.

## What happens today

Read in this branch at `c82c064`:

- **Event types are AWS-shaped.** `tools/src/types.ts` defines a CloudTrail event (`:11`), a GuardDuty-style finding (`:58`), a Route 53 DNS query (`:71`), a VPC flow log (`:83`) and an S3 access log (`:100`). There is no OCSF type or schema in the repository.
- **The filters are in two shapes and one tool.** `EventQuery` (`tools/src/types.ts:32`) serves CloudTrail and `LogQuery` (`:115`) serves DNS, flow logs and S3. `list_findings` defines its own filters (`tools/src/tools.ts`), as do `query_state` and `catalog_lookup`.
- **Two tools do not return events.** `query_state` returns a snapshot of users, keys, roles, hosts and buckets. `catalog_lookup` returns techniques.
- **`NOTICE` does not mention OCSF.**

Read in the two evidence bundles, because the mapping has to cope with them:

- **Most S3 access records in the sample have no source address:** 135 of 167 hold `-`. Another 17 have an address but no requester.
- **Failed console sign-ins carry no error code.** All 16 in the demo bundle have only an `errorMessage`, so today's `errorsOnly` filter does not find them.

Read in the OCSF 1.10.0 schema source (tag `1.10`, commit `2d209039d9c476ab76e83fb58b6f99374d40a994` of `ocsf/ocsf-schema`):

- All eight classes exist and none is deprecated. Account Change (3001) and User Access Management (3005) are deprecated since 1.9.0 in favour of User Management (3007).
- Datastore Activity (6005) names AWS S3 in its own description.
- API Activity (6003) and Datastore Activity (6005) require `src_endpoint` and `actor`. User Management (3007) requires `user`, Role Management (3008) requires `iam_role`, and Detection Finding (2004) requires `finding_info`.
- The project has its own `NOTICE` file beside the Apache 2.0 licence.

## User stories

- As an integrator, I want one documented set of event types, so that I know exactly what my log source has to produce.
- As an integrator, I want tests to tell me which field of an event is wrong, so that I can fix a conversion without reading the whole OCSF schema.
- As a maintainer, I want the OCSF version pinned in one place, so that an upgrade is one planned change.
- As a maintainer, I want every AWS field that today's tools use written down with its OCSF place, so that the AWS conversion loses nothing without a recorded reason.

## Acceptance criteria

### Types

- AC-1: Exported types exist under `tools/src/` for these eight classes: API Activity (6003), Authentication (3002), User Management (3007), Role Management (3008), Detection Finding (2004), DNS Activity (4003), Network Activity (4001) and Datastore Activity (6005). `npm run build` fails when code builds one of these events without a field its class requires.
- AC-2: The code under `tools/src/` declares the OCSF version, 1.10.0, in exactly one place. Every event type takes `metadata.version` from it, and a test fails when the pinned schema copy has a different version.
- AC-3: No type, constant or mapping row uses Account Change (3001) or User Access Management (3005).

### Validation, in tests only

- AC-4: WHEN a test validates a valid event of any of the eight classes, THE SYSTEM SHALL accept it. There is at least one such event per class.
- AC-5: IF an event of any of the eight classes lacks a field that the pinned schema requires, THEN THE SYSTEM SHALL reject it and name the path of the field. This is tested for each class.
- AC-6: IF an event has a value of the wrong type, a value outside a schema enumeration, a field the schema does not define, or none of the fields in an "at least one of" rule, THEN THE SYSTEM SHALL reject it and name the path. This applies inside nested objects too.
- AC-7: IF an event has a class outside the eight, a `metadata.version` other than the pinned one, or a `type_uid` or `category_uid` that does not agree with its class and activity, THEN THE SYSTEM SHALL reject it and say why.
- AC-8: WHEN the validator runs, THE SYSTEM SHALL use only the schema copy stored in the repository and make no network call. The copy records its source commit and how to rebuild it.

### Mapping document

- AC-9: `docs/ocsf-aws-mapping.md` has a row for every filter of the eight tools and every field they return. Each row gives the OCSF path or a reason for having none. IF a filter or returned field has no row, THEN `npm test` SHALL fail and name it.
- AC-10: Every OCSF path in the document exists in the pinned schema for the class it is listed under. A test checks this.
- AC-11: The document names one class for each AWS event type: each CloudTrail event name in the two evidence bundles, and GuardDuty findings, DNS queries, flow logs and S3 access logs. It states the rule that decides the class for any other CloudTrail event.
- AC-12: CloudTrail events are spread over four classes, but one filter must search them all. For each CloudTrail filter and grouping mode, the document gives the OCSF path in every class that CloudTrail events can become.
- AC-13: The document confirms Datastore Activity (6005) for S3 server access logs and gives the reason.
- AC-14: For each class, the document says what fills each field that OCSF requires when the AWS record does not have it. It covers the S3 records with no source address or requester, and never suggests an invented value.
- AC-15: Where OCSF would give a different filter result from today, the document says so. It covers at least failed console sign-ins under `errorsOnly`, and events with no `readOnly` value under `mutatingOnly`.

### Licence

- AC-16: `NOTICE` attributes the bundled OCSF content: its source, copyright line, Apache 2.0 licence, the text of the OCSF `NOTICE` file, and a statement of any change made to the content. A copy of the Apache 2.0 licence is in the repository.

### Unchanged behaviour

- AC-17: The stored reference results for both bundles still match, and no file under `evaluation/reference-results/` or `evidence/` changes.
- AC-18: The running server does not load the validator or the schema copy, and the runtime `dependencies` in `package.json` do not change.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-2 |
| AC-2 | AC-4 to AC-8, AC-18 |
| AC-3 | AC-9 to AC-12, AC-14, AC-15 |
| AC-4 | AC-3, AC-13 |
| AC-5 | AC-16 |

## Decisions

- **OCSF 1.10.0** (`roadmap-item.md`, `## Decisions`).
- **Validation runs in tests only** (`roadmap-item.md`, `## Decisions`).
- **S3 server access logs use Datastore Activity (6005).** The schema describes the class with AWS S3 as an example. The alternative, File Hosting Activity (6006), is described for file-sharing services such as SharePoint and Box, and requires a `file`, which bucket-level requests do not have. See entry 2 in `unattended-stops.md`.
- **CloudTrail events follow the PRD's class table** (`docs/product/prd.md`, section 6): console sign-ins are Authentication, changes to users and their credentials are User Management, changes to roles are Role Management, and everything else is API Activity. That includes CloudTrail's own S3 data events and read-only IAM calls. See entry 3 in `unattended-stops.md`.
- **"One place" for the version means one place in the code.** The schema copy, `NOTICE` and the document also have to name it. See entry 4 in `unattended-stops.md`.

## Non-functional requirements

- **Vendor neutrality:** the event types and the validator name no vendor. AWS names belong in the mapping document (`docs/product/prd.md`, section 5, principle 3).
- **Security:** no access, credential or network use is added. Example events use fictional identifiers and documentation address ranges, and contain no credentials. The mapping document reminds readers that log content is untrusted.
- **Compatibility:** build and tests pass on Linux with Node 22 and on macOS. Today's types stay, because the tools still use them.
- **Size:** the full schema source is about 1.8 MB. The stored copy holds only what the eight classes need.
- **Accessibility:** the document uses real headings and tables with header rows, and does not rely on colour.

## Out of scope

- Converting real records, and changing any tool, filter or result (AWS normalizers item).
- The normalizer interface (its own item).
- Incident Finding (2005), which arrives in Stage 6.
- Keeping originals, reporting missing fields at run time, and hiding secrets (later Stage 1 items). The document only says where such data belongs.
- The table that converts GuardDuty scores to OCSF severity levels for users (TOL-007, Stage 2). The document maps the field and keeps the original score.
- `docs/ARCHITECTURE.md`, which the item `20261227-correct-tool-docs` is changing now.

## Risks

- **A wrong class means redoing the mapping.** AC-10 to AC-15 check the choices against the schema and the real records before any conversion is written.
- **The validator accepts what OCSF would refuse.** AC-5 to AC-7 test each kind of rule with an event that must fail.
- **The mapping goes out of date when a tool changes.** The test in AC-9 fails when a filter or field has no row.

Nothing open.

## Spec delta

### ADDED event-format: Define events in one OCSF version

The code defines types for eight OCSF 1.10.0 classes: API Activity (6003), Authentication (3002), User Management (3007), Role Management (3008), Detection Finding (2004), DNS Activity (4003), Network Activity (4001) and Datastore Activity (6005). The version is declared once in the code. The deprecated classes 3001 and 3005 are not used. The tools do not return these types yet.

### ADDED event-format: Validate events against the pinned schema in tests

Tests can check an event against a copy of the OCSF schema stored in the repository, without a network call. An invalid event is rejected with the path of the problem. The running server loads neither the validator nor the schema copy.

### ADDED event-format: Document how AWS fields map to OCSF

`docs/ocsf-aws-mapping.md` gives the OCSF class for each AWS event type, and an OCSF path or a reason for having none for every tool filter and returned field. `npm test` fails when a filter or returned field has no row, or when a path does not exist in the pinned schema.
