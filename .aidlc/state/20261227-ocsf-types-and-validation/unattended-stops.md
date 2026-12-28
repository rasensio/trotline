# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. S3 access logs use Datastore Activity — s3-class

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "The document confirms or replaces Datastore Activity (6005) for S3 access, with the reason."
**Decided:** confirmed 6005, for every S3 server access log record, including bucket-level requests.
**Type:** interpretation
**Why:** the OCSF 1.10.0 description of the class names AWS S3. File Hosting Activity (6006) requires a `file`, which bucket-level requests do not have. To switch, change the class in the mapping document and the type; no record is converted yet.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. CloudTrail S3 data events and IAM reads stay API Activity — cloudtrail-classes

**Source:** `docs/product/prd.md`, section 6, Event classes in scope
**Instruction:** "Administrative and API calls | API Activity (6003) | CloudTrail"
**Decided:** only console sign-ins, and changes to users, their credentials and roles, leave API Activity. CloudTrail's own S3 data events and read-only IAM calls stay in it.
**Type:** interpretation
**Why:** the PRD gives Datastore Activity to S3 server access logs and User Management to changes. To switch, change the class rule in the mapping document; no record is converted yet.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. "One place" means one place in the code — version-one-place

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "with version 1.10.0 declared in exactly one place"
**Decided:** one declaration under `tools/src/`. The schema copy, `NOTICE` and the mapping document may also name the version, and a test compares the schema copy with the declaration.
**Type:** interpretation
**Why:** the schema carries its own version, and attribution has to say what was copied.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 5. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 6. Missing identities get the words "not provided by source" — missing-required-text

**Source:** `requirements.md`, AC-14
**Instruction:** "It covers the S3 records with no source address or requester, and never suggests an invented value."
**Decided:** where OCSF requires an object that identifies someone or something and the AWS record does not, its `name` holds the fixed words `not provided by source`. No address or account is filled in.
**Type:** interpretation
**Why:** OCSF refuses the event without the object, NOR-002 needs every sample event to validate, and NOR-007 in `docs/product/prd.md` uses these words for this gap. To switch, change the required-field tables in the mapping document; no record is converted yet.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 7. IAM changes are sorted by two lists of event names — iam-class-lists

**Source:** `requirements.md`, AC-11 and Decisions
**Instruction:** "changes to users and their credentials are User Management, changes to roles are Role Management, and everything else is API Activity"
**Decided:** the document lists the user calls and the role calls by name. Changes to groups, managed policies and instance profiles, and `AssumeRole`, stay in API Activity.
**Type:** interpretation
**Why:** those calls change neither a user nor a role. An unlisted call becomes API Activity, which stays valid and searchable. To switch, move a name between the lists.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 8. OCSF platform extensions are left out — ocsf-extensions

**Source:** `requirements.md`, AC-6 and Non-functional requirements
**Instruction:** "a field the schema does not define" and "The stored copy holds only what the eight classes need."
**Decided:** the schema copy holds the core schema without the Windows, Linux and macOS extensions, so their fields are refused as unknown.
**Type:** interpretation
**Why:** the extensions are separate from the core schema and no source in scope uses them. To switch, extend `buildSchema` and rebuild.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 9. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.
