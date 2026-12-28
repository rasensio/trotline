# Requirements: normalizer interface, tried on Okta events

Source: `roadmap-item.md` (PRD requirements NOR-004 and NOR-011, `docs/product/prd.md`, section 7, Stage 1).

A **normalizer** turns the records of one log source into events in **OCSF** (Open Cybersecurity Schema Framework), the vendor-neutral format this project adopted in the previous item. This change defines what every normalizer must look like, and tries that definition on a few made-up sign-in records from Okta, an identity provider. The running tool does not use the interface yet; the AWS normalizers item does that.

## What happens today

Read on `main` at `f147482`:

- **Conversion is written inside the offline backend, with no shared contract.** `tools/src/backends/local-bundle.ts` has five separate functions: `normalize` for CloudTrail (`:73`), `normalizeFinding` (`:310`), `normalizeDns` (`:326`), `normalizeFlow` (`:345`) and `normalizeS3Access` (`:376`). Each returns its own AWS-shaped type, not OCSF.
- **Unreadable lines vanish.** Both line readers skip a line that is not valid JSON without counting it (`:111`, `:303`).
- **A missing value looks like a real one.** `normalize` turns an absent source address into an empty string (`:79`).
- **The original record is already kept**, in a `raw` field on each converted record.
- **Scope is an AWS account ID or "unknown"** (`tools/src/types.ts:170`).
- **OCSF types exist** for eight classes (`tools/src/ocsf/types.ts`), with a validator that only tests use (`tools/src/__tests__/ocsf/validate.ts`).

Read in Okta's public event-type list on 2026-12-28:

- `user.session.start`, `user.session.end`, `user.authentication.auth_via_mfa`, `user.authentication.sso` and `user.account.lock` all exist.
- A failed sign-in is not an event type of its own. It is `user.session.start` with the outcome `FAILURE`.
- **Unconfirmed:** which fields of a System Log record are optional, and whether any field names the Okta organization. The pages that could be read do not say. The design must check this before the fixtures are written.

## User stories

- As an integrator, I want one documented contract for a log source, so that I know what to write and what to return.
- As an integrator, I want a small worked example from a product other than AWS, so that I can see the contract in use.
- As a maintainer, I want to find out now whether the contract only suits AWS, so that I can change it before the AWS code depends on it.

## Acceptance criteria

### The interface

- AC-1: A normalizer interface is exported from a file under `tools/src/`. Its result for one source record can hold no event, one event or several events, and every event has the type `OcsfEvent`.
- AC-2: IF a record cannot be parsed, THEN THE SYSTEM SHALL let the normalizer report it as unparsed, with a reason. IF a record can be read but its kind is not known, THEN THE SYSTEM SHALL let the normalizer report it as unclassified, with a reason. The two are distinguishable in code, and neither looks like a record that correctly produced no event.
- AC-3: WHEN one record in a set cannot be converted, THE SYSTEM SHALL still convert the others, and account for every input record as converted, deliberately without an event, unparsed or unclassified.
- AC-4: No vendor or vendor product name appears in the interface file or in any file of this project that it imports, in code or comments. A test checks this and fails when such a name is added. The origin and licence notice of the OCSF types, which links to the OCSF repository, is not a vendor name in this sense.
- AC-5: The result can carry the original record unmodified, for a converted record and for one that could not be converted. This includes input that is not valid JSON.
- AC-6: The result can list the expected fields that the source did not supply, each by its OCSF path, separately for each event.
- AC-7: The result can carry the scope of the evidence as a type and an identifier, such as a tenant and its ID. The scope can come from the record or be given to the normalizer from outside, and an unknown scope is stated as unknown, not left empty.
- AC-8: The interface file documents each member well enough to implement it: what it means, when it is absent, and that record content is untrusted.

### The trial on Okta events

- AC-9: Synthetic Okta System Log fixtures under `tools/src/__tests__/fixtures/` cover at least these five event types: `user.session.start`, `user.session.end`, `user.authentication.auth_via_mfa`, `user.authentication.sso` and `user.account.lock`. They include a failed sign-in as well as a successful one.
- AC-10: The fixtures hold fictional identifiers only: reserved example domains, documentation address ranges and invented IDs. They hold no token, password or other credential. A test checks the domains and addresses.
- AC-11: WHEN the tests convert the fixtures, THE SYSTEM SHALL produce at least one event for each record of the five types, and every event passes the validator for the pinned OCSF schema.
- AC-12: The converted events mean what the records say. Tests compare the class, activity, outcome, time, user and source address with expected values for each event type, and the failed sign-in is a failure in OCSF too.
- AC-13: The trial normalizer implements the interface as exported, with no type cast, extension or Okta-only member.
- AC-14: The trial uses each part of the interface at least once: a record that is not valid JSON, an unknown event type, a record without a source address that is listed as missing, a tenant scope, and the original record.

### Unchanged behaviour

- AC-15: The stored reference results for both AWS bundles still match, and no file under `evaluation/reference-results/` or `evidence/` changes.
- AC-16: The running server does not load the interface's Okta trial or its fixtures, and the runtime `dependencies` in `package.json` do not change.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-4, AC-8 |
| AC-2 | AC-9, AC-10 |
| AC-3 | AC-11 to AC-13 |
| AC-4 | AC-5 to AC-7, AC-14 |

## Decisions

- **Okta System Log is the first non-AWS source** (`roadmap-item.md`, `## Decisions`).
- **The Okta converter is test code.** It lives under `tools/src/__tests__/`, because a real Okta source is Stage 4 and out of scope here. See entry 2 in `unattended-stops.md`.
- **"Five event types" means five different Okta `eventType` values.** The failed sign-in comes on top of the five. See entry 3 in `unattended-stops.md`.
- **An account lock is one of the five.** It is not a sign-in, and its OCSF class should differ from the others, so it tests the interface on more than one class. The design confirms the class of each type against the OCSF descriptions. See entry 3 in `unattended-stops.md`.

## Non-functional requirements

- **Security:** log content is data, never instructions, and is never executed. Reasons for unparsed and unclassified records do not quote the record, because it may hold a secret or planted text. Originals are carried as they are; hiding secrets in them is a later item (SAF-004), so nothing here sends them to a tool result. No access, credential or network use is added.
- **Compatibility:** build and tests pass on Linux with Node 22 and on macOS.
- **Performance:** the interface must not force a whole file into memory at once, because a later item targets 500,000 events (NFR-001). Nothing is measured here.
- **Accessibility:** no user interface changes.

## Out of scope

- A complete Okta source, its mapping pack and its mapping document (Stage 4).
- Moving AWS onto the interface, and any change to a tool, filter or result.
- Choosing stable event IDs, looking up originals, and showing gaps and counts to the analyst (evidence honesty item).
- The list of allowed scope types and the check against declared scopes (typed scopes item, Stage 2).
- Registering sources and reading files that already contain OCSF (Stage 4).

## Risks

- **The interface fits Okta and AWS sign-ins but not other AWS records.** The design walks through all five AWS record types on paper before the interface is fixed.
- **Made-up records differ from real exports.** They follow Okta's public documentation. This trial can disprove the interface but cannot prove it; Stage 4 is the proof.
- **The interface is bent to pass the trial.** AC-13 forbids workarounds. If the interface has to change after the Okta converter is started, the implementation record says what changed and why.
- **A valid event says the wrong thing.** The validator cannot tell. AC-12 compares meaning, with expected values taken from the OCSF descriptions.

Nothing open.

## Spec delta

### ADDED event-format: Convert source records through one normalizer interface

The code exports one vendor-neutral interface for turning source records into OCSF events. A record gives zero or more events, or is reported as unparsed or unclassified with a reason. The result can also carry the original record, the fields the source did not supply, and the scope of the evidence. Tests try the interface on synthetic Okta System Log records. The running server does not use it yet.
