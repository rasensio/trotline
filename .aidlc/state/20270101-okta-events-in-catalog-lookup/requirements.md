# Requirements: find the techniques of an Okta event in the form the tool asks for

Source: `roadmap-item.md`.

`catalog_lookup` tells the agent to give an event as service and operation. For Okta this form finds nothing, and the answer looks like a real "no technique is known". After this change, an Okta event is found both with and without `Okta:` before it.

## What happens today

Checked on this branch at `dad9d9b`, before any change.

| `event` | Techniques |
|---|---|
| `user.session.start` | T1078.004, T1110 |
| `Okta:user.session.start` | None, with `noMapping` |
| `user.mfa.factor.reset_all` | T1556.006 |
| `okta:user.mfa.factor.reset_all` | None, with `noMapping` |
| `iam:CreateUser` | T1136.003 |
| `Okta:iam:CreateUser` | None, with `noMapping` |
| `CreateUser` | None, with `noMapping` |

- **The whole text is compared.** `lookUpEvent` (`catalog/lookup.ts:109`) looks up what `eventKey` returns (`catalog/load.ts:52`): the text without blanks around it, in lower case.
- **The description asks for the form that fails.** The argument `event` is "Service and operation of a recorded API call, e.g. signin:ConsoleLogin" (`tools/src/tools.ts:617`).
- **The agent sees `Okta` as the service** of every Okta event (`tools/src/backends/okta-shape.ts:47`) except `user.authentication.sso`, where it is the name of the application (`:67-72`).
- **The Okta pack has 22 links from 21 event types** (`catalog/packs/okta.json`). Every event of the AWS pack has a service before a colon, and none has the service `okta`.
- **A test expects the failure:** `tools/src/__tests__/okta-pack.test.ts:87-91`.

Unconfirmed: whether an agent really asks in this form. Nobody has tried it.

## User stories

- As an incident analyst, I want the agent to find the known techniques of an Okta event, so that a link that exists is not reported as missing.
- As an agent that follows the tool description, I want the form it describes to work for Okta as it does for AWS, so that "no mapping" means that there is no link.
- As a maintainer, I want the documents to say which forms work, so that nobody relies on the old limit.

## Acceptance criteria

- AC-1: WHEN `catalog_lookup` is asked for `Okta:<event type>`, for any event type in `catalog/packs/okta.json`, THE SYSTEM SHALL return the same techniques as for the event type alone, without `noMapping`. Letter case, and blanks around the whole text, do not matter in either form.
- AC-2: The description of the argument `event` is true for AWS and for Okta. It says that an event is given as service and operation, and has an example of each. Each example, given as it is written there, returns at least one technique.
- AC-3: WHEN `catalog_lookup` is asked for `Okta:<event type>` and no pack links that event type, THE SYSTEM SHALL return no technique and the same `noMapping` text as today.
- AC-4: IF `Okta:` stands before an event that is not in the Okta pack, such as `Okta:iam:CreateUser`, or another service stands before an Okta event type, such as `iam:user.session.start`, THEN THE SYSTEM SHALL return no technique, with `noMapping`.
- AC-5: WHEN `npm run catalog:list -- --event` is given either form, THE SYSTEM SHALL print the same techniques as `catalog_lookup` returns.
- AC-6: `docs/ocsf-okta-mapping.md` says under "Techniques" that both forms work, and that `user.authentication.sso` is looked up by its type. Its section "Ties that needed no change" no longer says that `Okta:user.session.start` gives `noMapping`.
- AC-7: `workflow/README.md` no longer says that the catalog resolves only CloudTrail events. It names events of AWS CloudTrail and of the Okta System Log.
- AC-8: The test in `okta-pack.test.ts` that expects `noMapping` for `Okta:user.session.start` expects the techniques instead.
- AC-9: No file in "Files that describe the lookup" says something about the form of an event that is no longer true.

### Unchanged behaviour

- AC-10: For every event in `catalog/packs/aws.json`, the answer is the same as before. An AWS operation without its service, such as `CreateUser`, still has no mapping.
- AC-11: The stored answers in `evaluation/reference-results/` and the frozen answers in the `evaluation/before-*` folders are the same as before.
- AC-12: The answers by technique ID and by tactic are the same as before. The events of Okta in `otherEvents` are still written as the pack has them, without `Okta:`.
- AC-13: The names, arguments and required inputs of the tools, and the fields of an answer, are the same as before. `query.event` repeats the text that was asked.
- AC-14: IF the event is hostile or malformed, THEN THE SYSTEM SHALL answer as today: a text that is not linked gives `noMapping`, and a value that is no text is refused without a stack trace.

## Files that describe the lookup

Each is read in full during implementation, as `.aidlc/guidance/changing-or-removing-a-feature.md` asks. "Change" means that a statement there is or becomes untrue.

| File | Expected |
|---|---|
| `tools/src/tools.ts` | Change: the description of `event` (AC-2) |
| `docs/ocsf-okta-mapping.md` | Change (AC-6) |
| `workflow/README.md` | Change (AC-7) |
| `catalog/README.md` | Change where it says that the whole name is compared, and in the table of lookups |
| Comments in `catalog/lookup.ts`, `catalog/load.ts`, `catalog/types.ts`, `catalog/list.ts` | Change where they say how an event is matched |
| `tools/src/__tests__/okta-pack.test.ts` | Change (AC-8) |
| `.aidlc/specs/technique-catalog.md` | Through the spec delta below |
| `.aidlc/knowledge/modules/technique-catalog.yaml`, `okta-pack.yaml` | Read; add how an Okta event is matched if useful |
| `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `docs/product/manual.html` | Read; no change expected |
| `workflow/guidance/aws.md` | Read; no change expected. It gives the form for AWS events, and is returned only with AWS evidence |
| `workflow/system-prompt.md`, `adapters/claude-code/prompt-preamble.md` and the generated `adapters/claude-code/prompt.md` | Read; no change expected. They name no form |

## How the item's criteria are covered

| Item | Here |
|---|---|
| AC-1 | AC-1, AC-3, AC-4, AC-5 |
| AC-2 | AC-2 |
| AC-3 | AC-10 to AC-14 |
| AC-4 | AC-6 to AC-9 |

## Non-functional requirements

- **Security:** the event is untrusted text. It is only compared with known names, and is never used as a pattern, a path or a command (AC-14). No sign-in, permission or secret is touched.
- **Performance:** one lookup stays a lookup by key and does not search the packs.
- **Compatibility:** everyone who asks with the event type alone gets the same answer as today.
- **Accessibility:** no user interface changes.

## Out of scope

- New links, and changes to a pack's events or techniques.
- Advice for the agent on reading Okta logs.
- Single sign-on events with the name of the application before them. `user.authentication.sso` has no link today, so no technique is missed.
- AWS operations without their service.
- Trying whether an agent asks in this form.

## Risks

- **An AWS answer could change.** AC-10 compares every event of the AWS pack, and AC-11 the stored answers.
- **A wrong service could be accepted,** so that a made-up event looks known. AC-4 rules it out.

## Spec delta

### MODIFIED technique-catalog: Link events to techniques in mapping packs
Base: 8cfd0516

The links from events to techniques are in mapping packs in `catalog/`. A source has one pack, and can have a second one for its links from Sigma rules. Each entry has a source, an event match, a technique, a reason and a reference. An event is matched by its whole name, without regard to letter case. An event of the Okta pack is found by its event type alone and also with `Okta:` before it, which is how the description of `catalog_lookup` asks for it. A new pack needs at most one line that registers it, and one that names the service of its events when they are written without it. The AWS pack holds the links of the Threat Technique Catalog for AWS, with current technique IDs. Where that catalog names an event differently from CloudTrail, the pack has the name that CloudTrail records. For three of these names, AWS does not fully confirm the new one, and the list of names says so. Names that could not be confirmed are listed as such. The Okta pack holds links for Okta System Log events. An entry from a Sigma rule also has the rule's ID, title, author and licence, and no lookup uses it until it is marked as reviewed.

## Open decisions

Nothing open
