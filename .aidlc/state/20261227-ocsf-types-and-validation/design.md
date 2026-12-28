# Design: OCSF event types, schema validation and the AWS mapping

Source: `requirements.md`. Choices the item's author already made are cited from `roadmap-item.md`, `## Decisions`.

## Summary

A rebuild command reads the OCSF 1.10.0 source and writes two files: a reduced schema copy (`third_party/ocsf/schema.json`) and the TypeScript event types (`tools/src/ocsf/types.ts`). Both come from the same source, so they cannot disagree. A validator that only tests use checks events against the schema copy. The mapping document is written by hand in tables with a fixed layout, and a test reads those tables and compares them with the real tools and the schema.

The tools, the backend and their answers do not change.

## Existing code this builds on

| What exists | How it is used |
|---|---|
| `tools/src/types.ts` | Unchanged. The tools still use these types. There is no OCSF code to extend: the types, the schema copy and the validator are new. |
| `tools/src/tools.ts`, `registerTools` | Unchanged. The mapping test reads each tool's filters from it, through an MCP client. |
| `tools/src/backends/local-bundle.ts`, `normalize*` and `matches` | Unchanged. It decides what today's filters really compare, so the mapping describes this code. |
| `evaluation/reference-results.ts`, `connect` and `runQueries` | Reused by the mapping test to get the filters and the returned fields of all eight tools. |
| `evaluation/__tests__/reference-results.test.ts` | Unchanged. It already covers AC-17. |
| `npm run reference:update` in `package.json` | The pattern for the new command: build, then run a compiled script. |
| `tools/src/__tests__/guides.test.ts` | Unchanged. It checks the links in the new Markdown files. |

## What a trial showed

The extraction and the type generation were tried on the pinned source commit, outside the repository.

- The eight classes reach 160 object types. The reduced schema is about 0.2 MB on one line and 0.3 MB with line breaks, against 1.8 MB for the full source.
- The generated types are about 2,900 lines and compile under `strict`.
- The result was compared, attribute by attribute, with what the official server (`schema.ocsf.io`) gives for 1.10.0: 8 classes and 160 objects, for type, requirement, list or single value, profile, enumeration and "at least one of" rules. It matched except for three things. The first two are rules the rebuild command must add:
  1. The `datetime` profile adds a text field `<name>_dt` beside every timestamp field.
  2. The allowed values of `observable.type_id` are collected from the `observable` numbers on data types, attributes and objects.
  3. The server also adds fields from the Windows, Linux and macOS extensions. The copy leaves them out (decision 4).
- Every OCSF path in "Mapping choices" below exists in the class it is listed for.

## Components

### 1. Version: `tools/src/ocsf/version.ts` (new)

AC-2.

```ts
/** The one OCSF version this project uses. */
export const OCSF_VERSION = "1.10.0";
```

The generated types import it and set `Metadata.version` to `typeof OCSF_VERSION`. A test searches the code under `tools/src/` for the version text and expects this file only. Another compares it with `version` in the schema copy.

### 2. Schema copy: `third_party/ocsf/` (new)

AC-8, AC-16.

| File | Content |
|---|---|
| `schema.json` | The reduced schema, with line breaks so that an upgrade can be read as a diff |
| `LICENSE` | The OCSF copy of the Apache 2.0 licence, unchanged |
| `README.md` | Source, commit, what was changed, and how to rebuild |

```ts
interface OcsfSchema {
  source: { repository: string; commit: string };
  version: string;
  types: Record<string, { type?: string; regex?: string; range?: [number, number]; max_len?: number; values?: unknown[] }>;
  classes: Record<string, { name: string; category_uid: number } & Shape>; // key: class_uid
  objects: Record<string, Shape>;
}
interface Shape {
  constraints?: { at_least_one?: string[]; just_one?: string[] };
  attributes: Record<string, Attribute>;
}
interface Attribute {
  type: string; // a data type or an object name
  requirement: "required" | "recommended" | "optional";
  is_array?: true;
  profile?: string; // present only when the event lists this profile
  enum?: (number | string)[];
}
```

Descriptions and captions are left out. They are most of the size, no check needs them, and some name vendors.

### 3. Rebuild command (new)

AC-8.

- `npm run ocsf:update -- <folder>`, where the folder is a git checkout of `ocsf/ocsf-schema` at the wanted commit. The command makes no network call. The README gives the clone and checkout commands.
- It stops with a clear message, and writes nothing, when the folder is not a clean git checkout or its version differs from `OCSF_VERSION`. An upgrade is therefore: change the constant, run the command, fix what the compiler and tests report.
- Code, in `tools/src/__tests__/ocsf/`:
  - `build-schema.ts`: `buildSchema(folder: string, commit: string): OcsfSchema`. It applies `extends`, `$include` of profiles, dictionary defaults and enumeration merging, the two rules from the trial, and the fixed `class_uid`, `category_uid` and `type_uid` values of each class. It throws on an attribute or type it does not know, so that a new schema feature is never dropped silently.
  - `generate-types.ts`: `generateTypes(schema: OcsfSchema): string`.
  - `update.ts`: the command.
- Keys are written in a fixed order, so a rebuild from the same commit gives identical files.
- Everything is under `__tests__` because only development uses it. Vitest runs only `*.test.ts`, so these helper files are not mistaken for tests.

### 4. Event types: `tools/src/ocsf/types.ts` (new, generated)

AC-1, AC-2, AC-3.

- One interface per class (`ApiActivity`, `Authentication`, `UserManagement`, `RoleManagement`, `DetectionFinding`, `DnsActivity`, `NetworkActivity`, `DatastoreActivity`), one per object, and the union `OcsfEvent`.
- A field is mandatory when the schema requires it. A field that is required only under a profile, such as `cloud`, is optional in the type and checked by the validator.
- Enumerations become unions of their values. `class_uid`, `category_uid` and `type_uid` accept only the values of their class.
- The header says the file is generated, from what, under which licence, and how to rebuild it.
- A test runs `generateTypes` on the stored schema and expects the committed file, so a hand edit fails.
- "Build fails without a required field" is tested in a file that `npm run build` compiles: for each class, a valid example with one required field removed, marked `@ts-expect-error`. If the type stopped requiring the field, the unused marker would itself fail the build.
- TypeScript cannot express the "at least one of" rules in a readable way, so only the validator checks them.

### 5. Validator: `tools/src/__tests__/ocsf/validate.ts` (new)

AC-4 to AC-8, AC-18.

```ts
export interface Problem {
  path: string; // "src_endpoint.ip", "resources[0].name"; "" for the event itself
  message: string;
}
/** An empty list means the event is valid. */
export function validateEvent(event: unknown, schema?: OcsfSchema): Problem[];
```

It reads the stored schema once, from disk. Checks, in order:

1. The event is an object and `class_uid` is one of the eight. If not, that is the only problem reported.
2. `metadata.version` equals the pinned version.
3. `category_uid` belongs to the class, and `type_uid` is `class_uid * 100 + activity_id`. The message gives the expected number.
4. Walk the event and every nested object:
   - a field the schema does not define, or whose profile is not in `metadata.profiles`. The message tells these two apart;
   - a missing required field, including those of the listed profiles;
   - a wrong type, including a single value where a list is expected and the reverse, and `null`;
   - a value outside the enumeration, or one that breaks the pattern, range or length of its data type;
   - none of the fields in an "at least one of" rule, or not exactly one in a "just one" rule.
5. An unknown name in `metadata.profiles` is a problem too, because it would hide the fields it was meant to allow.

It reports every problem, not only the first. Names are looked up as own properties only, so an event with a key such as `constructor` is treated as an unknown field. `unmapped` accepts any content, as in OCSF.

### 6. Tests: `tools/src/__tests__/`

| File | Checks |
|---|---|
| `ocsf-types.test.ts` | Version in one place and equal to the schema's; generated types up to date; no 3001 or 3005; the `@ts-expect-error` cases (AC-1, AC-2, AC-3) |
| `ocsf-validate.test.ts` | A valid example per class; for each class, every required field removed in turn; one failing event for each other rule, also inside nested objects and lists (AC-4 to AC-8) |
| `ocsf-schema.test.ts` | `buildSchema` on a small made-up schema folder: inheritance, profiles, enumeration merging, `_dt` fields, observable types, unknown attributes; the command refuses a wrong version (AC-8) |
| `ocsf-mapping.test.ts` | The mapping document, as described in component 7 (AC-9 to AC-15) |
| `ocsf-isolation.test.ts` | Following imports from `tools/src/index.ts` reaches nothing under `__tests__` or `third_party`; runtime `dependencies` are the same list as today; the validator and what it imports use no network module or `fetch` (AC-8, AC-18); `NOTICE` and the licence copy (AC-16) |

`ocsf/examples.ts` holds the valid events, typed with the generated types. They use fictional names, documentation address ranges and no credentials.

### 7. Mapping document: `docs/ocsf-aws-mapping.md` (new)

AC-3, AC-9 to AC-15.

Sections, in this order:

1. **How to read this page**: what OCSF is, how paths are written, and that text inside logs is untrusted.
2. **Which class each event gets**: a table of event types, the rule for CloudTrail, and every event name in the two bundles.
3. **Profiles**: which OCSF profiles each class uses.
4. **One section per tool**, or per group of tools that share fields: a table of filters and a table of returned fields.
5. **Required fields that AWS may not supply**: one table per class.
6. **Where results would differ from today**.

Layout that the test relies on: a heading names its tools in code marks. The first column holds the filter or field name in code marks. A column that holds paths has the class in its header, for example "API Activity (6003)". A cell holds paths in code marks, or "None", and a "Notes" column then holds the reason. Lists are written `resources[].type`.

The test:

- reads the filters from the input schema of each tool, and the returned fields from the answers to the reference queries. Fields that appear only in some situations (`coverage`, `available` with `note`, and the `error` of `catalog_lookup`) come from calls with a small stand-in backend. Content under `raw` and `attributes` is free-form and counts as one field;
- fails and names each filter or field without a row, each row without a filter or field, and each "None" without a reason;
- follows each path in the schema copy for the class in the column header, and checks that a path which needs a profile names one listed for that class;
- checks that every CloudTrail event name in the bundles has exactly one class, one of the eight;
- checks that each class's table of required fields has a row for every field the schema requires, including its "at least one of" rule and its profiles.

### 8. Licence and small edits

AC-16.

- `NOTICE`: a section "Open Cybersecurity Schema Framework (OCSF)" with the source and commit, the text of the OCSF `NOTICE` file, the licence and where its copy is, which files derive from it (`third_party/ocsf/schema.json`, `tools/src/ocsf/types.ts`), and the changes made: reduced to eight classes, descriptions and captions removed, inheritance resolved, and types generated.
- `Dockerfile` and `.dockerignore`: copy `third_party/ocsf/LICENSE` into the image. The image contains the compiled type declarations, which derive from OCSF. Nothing else changes there, and the schema copy stays out of the image.
- `README.md`: one line in the project layout and one link to the mapping document.
- `package.json`: the `ocsf:update` script only.

## Mapping choices

These decide the content of the document. Today's behaviour is from `tools/src/backends/local-bundle.ts`.

### Class of each CloudTrail event

The first rule that fits decides:

1. `ConsoleLogin` from `signin.amazonaws.com`: Authentication (3002).
2. From `iam.amazonaws.com`, a name on the user list: User Management (3007). The list holds the calls that create, change or delete a user, its password, access keys, other credentials, MFA devices, policies, permissions boundary, tags or group membership.
3. From `iam.amazonaws.com`, a name on the role list: Role Management (3008). The same kinds of change, for a role, including its trust policy and service-linked roles.
4. Everything else: API Activity (6003). That includes read-only IAM calls, changes to groups, managed policies and instance profiles, `AssumeRole`, and S3 data events.

The document prints both lists in full. Implementation checks them against the IAM API reference. The class depends only on the source and name of the event, so a refused attempt gets the same class as a successful one.

### CloudTrail filters and grouping

| Today | API Activity (6003) | Authentication (3002) | User Management (3007) and Role Management (3008) |
|---|---|---|---|
| `since`, `until`, `eventTime` | `time` | `time` | `time` |
| `eventName` | `api.operation` | `api.operation` | `api.operation` |
| `eventSource` | `api.service.name` | `api.service.name` | `api.service.name` |
| `principal` | `actor.user.uid` | `user.uid` | `actor.user.uid` |
| `accessKeyId` | `actor.user.credential_uid` | `user.credential_uid` | `actor.user.credential_uid` |
| `sourceIP` | `src_endpoint.ip`, `src_endpoint.svc_name` | same | same |
| `region` | `cloud.region` | `cloud.region` | `cloud.region` |
| `userAgent` | `http_request.user_agent` | same | same |
| `errorCode` | `status_code` | `status_code` | `status_code` |
| `errorsOnly` | `status_id` | `status_id` | `status_id` |
| `mutatingOnly`, `readOnly` | `class_uid`, `activity_id` | same | same |

- All four classes use the `cloud` profile. It is what gives Authentication, User Management and Role Management their `api` and `cloud` fields, so most filters read the same path in every class. `principal` and `accessKeyId` differ for sign-ins only, because there the person signing in is the `user`.
- `user.uid` holds the ARN; the schema gives "AWS user ARN" as an example. `principal` falls back to other identifiers today when there is no ARN. The document gives the OCSF place for each fallback.
- `sourceIPAddress` can hold a service name instead of an address. That goes to `src_endpoint.svc_name`, because `ip` accepts addresses only.
- `activity_id` follows `readOnly` first and the event name second, so it never contradicts `readOnly`: Read or List when true. When false, API Activity follows the verb: Create, Update, Delete or Other. User Management and Role Management use the value the document lists for each call, because Create and Delete there mean the user or role itself (corrected in review, F13). With no `readOnly` value it is Unknown (0). The numbers 2 and 5 mean Read and List in API Activity only, so `mutatingOnly` needs `class_uid` as well (corrected in review, `code-review.md.review.md` F2).
- `eventCategory` has no OCSF field. The value stays in `unmapped`, and the document gives the reason.

### Other sources

| Source | Main choices |
|---|---|
| GuardDuty (2004) | `finding_info.uid`, `.types[]`, `.title`, `.desc`, `.created_time`; region in `cloud.region`; resource type in `resources[].type`. The score has no exact field: `severity_id` holds a level, and the original number stays in `unmapped`. `vendor_attributes` is not used, because the schema reserves it for corrections by a later system. |
| DNS (4003) | `query.hostname`, `query.type`, `rcode_id` and `rcode`; source address in `src_endpoint.ip`, instance in `src_endpoint.instance_uid`. Activity is Traffic (6), because one record holds the question and the answer. |
| Flow logs (4001) | `src_endpoint`, `dst_endpoint`, `connection_info.protocol_num`, `traffic.packets`, `traffic.bytes`; ACCEPT and REJECT in `action_id` (`security_control` profile); the network interface in `device.interface_uid` (`host` profile), because a flow record does not say which side the interface is on. |
| S3 access logs (6005) | `databucket.name`, object key in `databucket.file.path`, requester in `actor.user.uid`, operation in `api.operation`, `http_response.code`, `http_response.length`, `status_code`. Bucket-level requests have no `databucket.file`. |
| `query_state`, `catalog_lookup` | None. They return a snapshot and catalogue entries, not events. |
| All sources | `raw` belongs in `raw_data`. The later item on originals decides how it is kept. |

### Required fields that AWS does not supply

- **Numbers with an Unknown value** use it: `severity_id` 0 for logs that carry no severity, `connection_info.direction_id` 0, `device.type_id` 0.
- **Values that follow from the source** are filled: `cloud.provider`, `metadata.product`, `databucket.type_id`.
- **Text that identifies someone or something** and is missing gets the fixed words `not provided by source` in the object's `name` field, and nothing else. Example: an S3 record whose address is `-` gets `src_endpoint.name`, and no `src_endpoint.ip`. A missing requester gets `actor.user.name`. An IAM change that does not name its user or role gets `user.name` or `iam_role.name`. The words come from NOR-007 in `docs/product/prd.md`. They state the gap and cannot be mistaken for an address or an account.
- **A missing or unreadable time** has no substitute. The record cannot become an event, and is counted under NOR-008.

IAM calls that act on the caller when no user is named, such as `ChangePassword`, use the caller as the `user`. AWS documents that rule, so it is not a guess.

### Where results would differ

- `errorsOnly` with `status_id` 2 also finds the 16 failed console sign-ins in the demo bundle.
- `mutatingOnly` keeps events with no `readOnly` value in both modes today. In OCSF they have activity Unknown, so a filter must keep Unknown in both modes to give the same result.
- `sourceIP: "-"` finds S3 records without an address today. It would find none.
- `minSeverity` compares scores. Levels are coarser, so equal results need the original number until TOL-007.
- Formats change: times become milliseconds, `rcode` becomes `NoError` instead of `NOERROR`, and protocol and HTTP status become numbers.

## Data flow

Development: OCSF checkout, then `buildSchema`, then `schema.json`, then `generateTypes`, then `types.ts`.

Tests: an example event and `schema.json` go to `validateEvent`, which returns a list of problems. The mapping document, the tool answers and `schema.json` go to the mapping test.

Running server: unchanged. It loads none of this.

There is no change diagram: no service, store or data flow of the running system is added.

## Design decisions

1. **Generate the types from the schema.** Alternative: write by hand only the fields the mapping needs, about 250 lines. Hand-written types would refuse valid OCSF fields from other sources, could disagree with the schema, and would make each upgrade a manual comparison. The cost is a long file that nobody edits.
2. **Write a small validator.** Alternative: convert OCSF to JSON Schema and add a validation library. That adds a development dependency and a conversion step, and the version, `type_uid` and profile rules would still need own code.
3. **Reduce the schema from the project's source files, not from the web server.** The requirements pin a source commit, which can be checked and rebuilt offline. The server was used only for the comparison in the trial.
4. **Leave out the Windows, Linux and macOS extensions.** They are separate from the core schema, and no source in scope needs them. An event that uses one is refused as an unknown field. To add one, extend `buildSchema` and rebuild.
5. **Keep the OCSF material in `third_party/ocsf/`.** Its licence differs from the project's, so it stays in one labelled folder. The code in `tools/src/` then also states the version exactly once.
6. **Name missing identities with the words `not provided by source`.** Alternatives: leave the field out, which makes the event invalid and conflicts with NOR-002; copy the `-` from the log, which NOR-007 excludes because it reads as an empty value.
7. **Keep the mapping as a document that a test reads.** Alternative: a data file that generates the document. The item asks for a document, and no code uses the mapping yet.

## Non-functional requirements

- **Security:** no authentication, credential, stored personal data, external service or infrastructure is involved, so no security confirmation is needed. The rebuild command reads a local folder, runs `git` with a fixed argument list and no shell, and writes two fixed files. Schema patterns run only on test data. Example events contain no secrets. The mapping page repeats that log content is untrusted.
- **Vendor neutrality:** the generated types carry no captions, so they name no vendor. AWS names appear only in the mapping document and its test.
- **Compatibility:** no new package. File paths are built from the test file's location, as existing tests do.
- **Speed:** the mapping test runs the reference queries once. The validator reads the schema once.
- **Accessibility:** the document uses headings in order, tables with header rows and plain words such as "None". It uses no colour and no images.

## Risks

| Risk | What reduces it |
|---|---|
| The reduced schema loses a rule | The trial comparison with the official server; `buildSchema` throws on anything unknown; its own tests cover the two added rules. Implementation repeats the comparison once and records the result in `code-complete.md`. It is not part of `npm test`, which stays offline. |
| The validator accepts an invalid event | Every required field of every class is removed in turn, and each other rule has an event that must fail. |
| The mapping test passes because it found no tables | It checks minimum numbers of tools, rows and paths before comparing. |
| The IAM lists miss a call | Such a call becomes API Activity, which is still valid and searchable by name. |
| Another branch changes a tool or `README.md` first | The mapping test names the missing row; the `README.md` edit is two lines. |

Nothing open.
