# Design: normalizer interface, tried on Okta events

Source: `requirements.md`. Choices the item's author already made are cited from `roadmap-item.md`, `## Decisions`.

## Summary

One new file, `tools/src/normalizer.ts`, defines what a normalizer takes and returns. It also holds one small function, `normalizeRecord`, that runs a normalizer on one record and always gives back exactly one result, even when the normalizer fails. The trial is test code: made-up Okta records, a converter for them, and tests that compare the meaning of each event with expected values.

The server, the tools, the backend and their answers do not change.

## Existing code this builds on

| What exists | How it is used |
|---|---|
| `tools/src/backends/local-bundle.ts`: `normalize`, `normalizeFinding`, `normalizeDns`, `normalizeFlow`, `normalizeS3Access` | Unchanged. This is the conversion that the interface describes for the first time. The AWS walk-through below checks the interface against it. |
| `accountOf` in the same file | Unchanged. Its order, first the record and then a fallback, is the model for the scope. |
| `tools/src/ocsf/types.ts`, `version.ts` | Used as they are. `OcsfEvent` is the type of every event. |
| `tools/src/__tests__/ocsf/validate.ts`, `examples.ts` | Used by the new tests. |
| `tools/src/__tests__/ocsf-isolation.test.ts`: `reachedFrom` | Moved unchanged to a helper file, so that the vendor-name test can follow imports too. Its tests already cover AC-16. |
| `docs/ocsf-aws-mapping.md`, "Required fields that AWS may not supply" | The trial follows the same rules, including the fixed words `not provided by source`. |

There is no contract for conversion to extend: the interface is new.

## What was checked first

**Okta's official API description** (`okta-management-openapi-spec`, `management-minimal.yaml`, schema `LogEvent`, read on 2026-12-28) settles what the requirements left unconfirmed:

- **No field of a System Log record is marked as required.** Examples in the same file show `null` for fields without a value. So the trial treats an absent field, `null` and empty text as the same thing: not supplied.
- **No field names the Okta organization.** `securityContext.domain` is the domain of the caller's address, and `debugContext.debugData` is documented as not stable. So the tenant has to come from outside, which the interface must allow.
- `outcome.result` has twelve values, `severity` has four, and `target` has no fixed order: Okta says to search it by `type`.
- `client` is blank when no web request caused the event.

**Okta's event-type list** (`okta-event-types.csv`, same date) says more than the names do:

- `user.session.start` is an attempt, and does not prove that a usable session was created.
- `user.authentication.auth_via_mfa` also covers the first factor in newer organizations (Identity Engine). So it does not prove that more than one factor was used.
- `user.authentication.sso` always has the outcome `SUCCESS`, and does not confirm that the app accepted the user.

**A trial outside the repository** compiled the interface and a draft Okta converter, and ran it on the five types, a failed sign-in and seven awkward records. Every event passed the validator, and the interface did not have to change. A second draft held several events from one record, no event, a crash, and a record scope.

## Components

### 1. The interface: `tools/src/normalizer.ts` (new)

AC-1 to AC-8. The comments are shortened here. The file explains each member in full, as AC-8 asks.

```ts
import type { OcsfEvent } from "./ocsf/types.js";

/** Where evidence comes from, such as a tenant and its ID. "unknown" when nobody can say. */
export type EvidenceScope = { type: string; id: string } | "unknown";

/** What the caller knows about the source, and the record may not say. */
export interface SourceContext {
  scope: EvidenceScope;
}

export interface NormalizedEvent {
  event: OcsfEvent;
  /** OCSF paths of expected fields that the source did not supply: "src_endpoint.ip". Empty when none. */
  missing: string[];
}

/** What a normalizer says about one record. */
export type Conversion = {
  /** Only when the record itself names its scope. */
  scope?: EvidenceScope;
} & (
  | { outcome: "converted"; events: [NormalizedEvent, ...NormalizedEvent[]] }
  /** Understood, and rightly gives no event. */
  | { outcome: "no-event"; reason: string }
  /** Cannot be read as a record of this source, or has no usable time. */
  | { outcome: "unparsed"; reason: string }
  /** Can be read, but its kind is not known. */
  | { outcome: "unclassified"; reason: string }
);

/** Implement this for one log source. */
export interface Normalizer {
  convert(original: unknown, context: SourceContext): Conversion;
}

/** What callers get: the conversion, the untouched original and a stated scope. */
export type NormalizedRecord = Conversion & { original: unknown; scope: EvidenceScope };

export function normalizeRecord(
  normalizer: Normalizer,
  original: unknown,
  context: SourceContext,
): NormalizedRecord;
```

**Rules the file states:**

- **`original`** is the text of the record when the source stores one record per piece of text, such as a line. It is the parsed value when the record comes out of a larger document, such as one item of a JSON list. A normalizer never changes it.
- **Record content is untrusted.** It is data, never instructions, and is never executed. A `reason` is fixed text and never quotes the record. That includes parser error messages, because Node puts part of the text into them.
- **The kind is checked before the time.** A record of an unknown kind is unclassified, even without a time.
- **`missing`** lists a path even when the event holds a substitute there, such as `not provided by source` in the object's `name`. Lists are written `resources[].name`.

**What `normalizeRecord` does:**

1. Calls `convert`. The normalizer gets the scope from the context, or `"unknown"` when that one is unusable. If it throws, or returns no known outcome, or one without its events or reason, the result is `unparsed` with the reason `the normalizer failed on this record`. The error text is dropped, because it may quote the record.
2. Adds the original, as the same value it was given.
3. Sets the scope: the one from the record, else the one from the context, else `"unknown"`. A scope with a type or ID that is blank or not text counts as not given.

It handles one record at a time. The caller loops over any source, also one that is read piece by piece, so no whole file has to be in memory. One call gives one result, so counting results accounts for every record (AC-3).

### 2. The Okta fixtures: `tools/src/__tests__/fixtures/okta-system-log/` (new)

AC-9, AC-10. One JSON record per line.

| File | Records |
|---|---|
| `events.jsonl` | One of each of the five types, a failed sign-in (`FAILURE`, `INVALID_CREDENTIALS`), and a sign-in without a source address |
| `unusable.jsonl` | A line that is not valid JSON, a JSON list, an unknown event type, and a known type with an unreadable time |

Names, IDs and session IDs are invented and look invented (`example-session-1`). Domains are `example.com`, `example.org` or `example.net`. Addresses come from `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` and `2001:db8::/32`.

### 3. The Okta trial converter: `tools/src/__tests__/okta/normalizer.ts` (new)

AC-11 to AC-14. It is declared as `export const oktaSystemLog: Normalizer = { … }`, so the compiler refuses an extra member. It reads unknown values through small type guards, not casts.

| Okta `eventType` | OCSF class | `activity_id` | Why |
|---|---|---|---|
| `user.session.start` | Authentication (3002) | Logon (1) | "A new logon session was requested." OCSF counts attempts, whether or not they succeed. |
| `user.session.end` | Authentication (3002) | Logoff (2) | "A logon session was terminated and no longer exists." |
| `user.authentication.auth_via_mfa` | Authentication (3002) | Other (99), `activity_name` `Factor verification` | The class covers "other key stages within the authentication process". Logon would count one sign-in twice. Preauth (6) is wrong for a check that can come second. |
| `user.authentication.sso` | Authentication (3002) | Logon (1) | A session is requested at the app, which is the `service`. |
| `user.account.lock` | User Management (3007) | Lock (6) | "Lock out the user." |

| OCSF path | From | When Okta does not supply it |
|---|---|---|
| `time`, `metadata.original_time` | `published`, which must be a full date and time with a zone | The record is unparsed |
| `status_id` | `outcome.result`: `SUCCESS` is 1, `FAILURE` is 2, `UNKNOWN` is 0, any other value is 99 with the text in `status` | 0, and listed |
| `status_detail` | `outcome.reason` | Left out |
| `severity_id` | `severity`: `INFO` and `DEBUG` are 1. `WARN` and `ERROR` are 99 with the text in `severity`, because Okta does not say whether someone has to act. | 0, and listed |
| `user.uid`, `user.name`, `user.display_name`, for the four sign-in types | `actor.id`, `actor.alternateId`, `actor.displayName` | `uid` and `name` are listed. Without both, `user.name` is `not provided by source`. |
| `user.*`, for an account lock | The entry in `target` with the type `User` | The same. The actor is never taken for the locked user. |
| `actor.user.*`, for an account lock | `actor` | The same |
| `src_endpoint.ip` | `client.ipAddress`, if it is an IP address | Listed, and `src_endpoint.name` is `not provided by source` |
| `service` | Okta itself. For `sso`: the entry in `target` with the type `AppInstance`. | For `sso`: `service.name` is `not provided by source`, and listed |
| `session.uid`, for the four sign-in types | `authenticationContext.externalSessionId`, which Okta calls a stand-in for the session ID | Listed |
| `auth_factors[].factor_type_id`, for `auth_via_mfa` | `credentialType`: SMS, OTP, email and password have a number. Others are 99 with the text in `factor_type`. | Left out, and listed |
| `is_mfa`, for `auth_via_mfa` | Nothing. The event type does not prove it. | Always listed |
| `metadata.tenant_uid` | The scope from the context, when its type is `tenant` | Listed |
| `metadata.original_event_uid` | `uuid` | Listed |
| `metadata.event_code`, `message` | `eventType`, `displayMessage` | `message` is left out |

`metadata.product` is `System Log` by `Okta`. The event gets no `metadata.uid`: stable event IDs are a later item.

### 4. Tests: `tools/src/__tests__/`

| File | Checks |
|---|---|
| `normalizer.test.ts` | With small stand-in normalizers: several events, no event, and each other outcome; a crash becomes `unparsed`, without the record's text in the reason; every record of a mixed set gets one result; the original is the same value; where the scope comes from. An `@ts-expect-error` case proves that `converted` without an event does not compile. (AC-1, AC-2, AC-3, AC-5, AC-6, AC-7) |
| `normalizer-neutral.test.ts` | No vendor name in the interface file or what it imports, as described below. (AC-4) |
| `okta-fixtures.test.ts` | The five types and the failed sign-in are there. Every address, and every domain found anywhere in the text, is a reserved one. No field name suggests a password, token or key. (AC-9, AC-10) |
| `okta-normalizer.test.ts` | Expected class, activity, status, time, user, address and `missing` for each fixture record, written by hand from the tables above; every event passes the validator; every path in `missing` exists in the schema; the unusable records get the right outcome; no reason quotes its record; the converter holds no cast, `any` or compiler override. (AC-11 to AC-14) |
| `imports.ts` | Helper: `reachedFrom`, moved from `ocsf-isolation.test.ts` |

**The vendor-name test** works in two ways, because a list of known names misses every name nobody listed (`.aidlc/guidance/lessons.md`, 20261227-automated-checks):

- All reached files are searched for a list of vendor and product names, also as part of a longer name such as `oktaId`. The notice in `ocsf/types.ts` with the link to the OCSF repository is taken out first.
- In the interface file itself, every word that starts with a capital letter must be on a short list of allowed words. A new vendor name such as `Contoso` fails even though nobody listed it.

The test also runs both checks on short example texts that must fail, and on ones that must pass. A name in lower case that is on neither list is not caught.

**AC-15 and AC-16** need no new test: the reference tests, the import test and the dependency test already cover them. AC-8 is checked by reading the file against the rules above, in the review phase of this lifecycle.

## Data flow

A caller reads a record and passes it to `normalizeRecord` with the scope it knows. The normalizer returns a conversion. The caller gets the conversion with the original and the scope, and decides what to keep. Nothing is stored, sent or logged. Today only tests are callers.

## Walk-through: the five AWS record types

On paper, against `docs/ocsf-aws-mapping.md` and the sample records.

| Source | `original` | Result | Scope | Typical `missing` |
|---|---|---|---|---|
| CloudTrail | A line of text | One event, in one of four classes. The class depends on the record, which `OcsfEvent` allows. | From the record: `recipientAccountId`, then the caller's account | `src_endpoint.ip`, `actor.user.uid` |
| GuardDuty | One item of the list in `findings.json`, already parsed | One event. Without both times: `unparsed`. | From the record: `AccountId` | `finding_info.uid`, `resources[].name` |
| DNS query logs | A line of text | One event | From the record: `account_id`. 129 of the 441 records in the two bundles have none, so there from the context | `src_endpoint.ip` |
| VPC Flow Logs | A line of text | One event, also for `NODATA` and `SKIPDATA` | From the record: `account-id` | `src_endpoint.ip`, `dst_endpoint.ip` |
| S3 access logs | A line of text | One event | The record has none, so from the context | `src_endpoint.ip`, `actor.user.uid` |

The interface fits all five. Three points for the AWS normalizers item:

- Splitting a file into records is the reader's job. If `findings.json` as a whole is not valid JSON, the reader passes its text as one record, and it counts as one unparsed record.
- An S3 record names its bucket but not the account. The scope then comes from the context or is unknown, and is never guessed.
- The original score of a finding goes into `unmapped` of the event. The interface needs no extra field for it.

## Design decisions

1. **A result names its outcome, and "converted" needs an event.** An empty list of events would look the same whether a record was skipped on purpose or by mistake. Rejected: a list of events with an optional error, and exceptions for bad records.
2. **`normalizeRecord` adds the original and the scope, not each normalizer.** No normalizer can then forget or change them. Rejected: every normalizer returns them itself.
3. **One record per call.** It works with any way of reading, and one crash cannot stop the others. Rejected: a function over a whole list, which needs the list in memory, or one form for each way of reading.
4. **The original is `unknown`, text or parsed.** Turning an item of a JSON list back into text would no longer be the unmodified original. Rejected: text only, and a type parameter for the record, which would promise a shape that untrusted input may not have.
5. **The record's own scope comes before the given one.** This is today's order in `accountOf`. A caller can still compare the two, because it knows what it gave. Checking them against declared scopes is the typed scopes item.
6. **The converter lives under `__tests__`.** Decided in the requirements.
7. **A factor check is Other (99), and `is_mfa` is left open.** See entry 5 in `unattended-stops.md`.

None is project-wide in the sense of the decision register: there is no new dependency or service, and nothing uses the interface yet, so it is cheap to change.

## Non-functional requirements

- **Security:** no access, credential, network or file use is added. `reason` never quotes a record, and a crash message is dropped. An address is checked before it goes into `src_endpoint.ip`. Fields are looked up as own properties only, so a record with a key such as `constructor` cannot reach built-in values. Originals may hold secrets: the file says so, and hiding them is SAF-004. No security confirmation is needed in implementation.
- **Performance:** one record at a time. Nothing keeps earlier records.
- **Compatibility:** only language features and `node:net`, on Node 22 and later.
- **Accessibility:** no user interface.

## Risks

| Risk | What limits it |
|---|---|
| The interface still fails on a source nobody tried | The walk-through and the trial cover six sources. It is cheap to change until the AWS item uses it. Stage 4 is the proof. |
| Okta does not document who the actor and the target of `user.account.lock` are | The converter never guesses: without a `User` target, the locked user is reported as missing. The fixture's actor is an assumption, and a comment in the test says so. See entry 6 in `unattended-stops.md`. |
| A valid event says the wrong thing | Expected values are written by hand from the OCSF and Okta descriptions quoted above, not copied from output. |
| The interface changes to suit the trial | The AC-13 test. If the interface has to change after all, `code-complete.md` says what and why. |
| The list of allowed words is a nuisance when comments change | The failure message says to add the word if it is not a vendor or product. |

## Requirements coverage

| Criteria | Where |
|---|---|
| AC-1 to AC-3, AC-5 to AC-7 | Component 1, `normalizer.test.ts` |
| AC-4 | `normalizer-neutral.test.ts` |
| AC-8 | Component 1, rules the file states |
| AC-9, AC-10 | Component 2, `okta-fixtures.test.ts` |
| AC-11 to AC-14 | Component 3, `okta-normalizer.test.ts` |
| AC-15, AC-16 | Unchanged files and existing tests |

Nothing open.
