# Design: find the techniques of an Okta event in the form the tool asks for

Source: `requirements.md`. One function in `catalog/load.ts` and one description in `tools/src/tools.ts` change what a client gets. The rest is tests and text.

## Overview

1. **Each link of the Okta pack is indexed under two keys:** the event type, and the event type with `Okta:` before it. The lookup itself does not change. (AC-1, AC-3, AC-4, AC-5)
2. **The description of `event` has an example for AWS and one for Okta,** without naming a vendor. (AC-2)
3. **Every text that describes the lookup is read and corrected.** (AC-6 to AC-9)

## Existing code this builds on

| Need | Existing code | Use |
|---|---|---|
| The links by event | `linksByEvent` in `loadCatalog`, `catalog/load.ts:92-101` | Extended: a link can have more than one key |
| How two names of an event are compared | `eventKey`, `catalog/load.ts:52` | As it is. Each key goes through it |
| The answer for an event | `lookUpEvent`, `catalog/lookup.ts:109` | Not changed. `catalog_lookup` and `catalog:list` both use it, so they agree |
| The events of a technique | `eventsByTechnique`, `catalog/load.ts:93` | Not changed: still one event for each link, as the pack writes it |
| The service of an Okta event | `FIELDS.service` in `tools/src/backends/okta-shape.ts:47` | Not changed. A test compares it with the new key |
| No vendor in the tools | `vendorsIn` in `tools/src/__tests__/vendor-names.ts`, used by `neutral-tools.test.ts` | Not changed. It limits the description (decision 2) |

No new component, file or dependency is needed.

## The index (AC-1, AC-3, AC-4, AC-5, AC-10, AC-12)

In `catalog/load.ts`:

```ts
/**
 * The service that an agent sees before an event, by source, when the pack does not write it. The
 * events of CloudTrail already have theirs.
 */
const SERVICES = new Map([["okta", "Okta"]]);

/** The keys that find a link: its event as the pack writes it, and with the service before it. */
export function keysOf({ source, event }: MappingEntry): string[] {
  const service = SERVICES.get(source);
  return [event, ...(service ? [`${service}:${event.trim()}`] : [])].map(eventKey);
}
```

The loop over the links in `loadCatalog` runs its part for `linksByEvent` once for each key. The line for `eventsByTechnique` stays outside, once for each link.

| Asked | Why the answer is right |
|---|---|
| `Okta:user.session.start`, in any letter case, with blanks around it | It is a key of the same links |
| `Okta:user.authentication.sso`, which has no link | It is no key, so `noMapping` |
| `Okta:iam:CreateUser` | The source of that link is `cloudTrail`, so it has no such key |
| `iam:user.session.start`, `Okta:Okta:user.session.start` | Never written as a key |
| `CreateUser` | As before, no key |
| A link from a Sigma rule that is not reviewed | Left out before the index is made, so it gets no key |

Nothing has to be rejected: only names that were made from a pack can be found.

**Other readers of `linksByEvent`:** `vendor-names.ts` puts the events of all links into a set, and `mapping-packs-review.test.ts` looks at keys that start with `example:`. More keys change neither.

## The description (AC-2, AC-13)

```
Service and operation of a recorded event, e.g. signin:ConsoleLogin. An event type with dots also works alone, e.g. user.session.start
```

- It is true for both. The first form works for AWS and, from now on, for Okta. No event of the AWS pack has a dot, so the second sentence promises nothing about `CreateUser`. The operations of S3 access logs have dots, such as `REST.GET.OBJECT`, but no pack links them in any form.
- "API call" becomes "event", because an Okta event is not a call.
- The name, type and optional state of the argument stay. In the description of the tool, "recorded API call" becomes "recorded event" for the same reason (code-review F3).

## Texts (AC-6, AC-7, AC-9)

| File | Change |
|---|---|
| `docs/ocsf-okta-mapping.md`, "Techniques" | Both forms work, with an example of each. `user.authentication.sso` is looked up by its type, because its service is the name of the application. It has no link today |
| `docs/ocsf-okta-mapping.md`, "Ties that needed no change" | The last item is removed: it is no longer a tie |
| `workflow/README.md`, "The catalog" | "resolves observed events of AWS CloudTrail and the Okta System Log to techniques" |
| `catalog/README.md`, field `event` | After "There are no patterns or wildcards": an event of `okta` is also found with `Okta:` before it. The entry has the event type alone. The sentence that `mapping-packs.test.ts` expects stays |
| `catalog/README.md`, "What a lookup answers" | The row for an event also names `user.session.start` and `Okta:user.session.start` |
| `catalog/README.md`, names that differ from the TTC | "a lookup compares whole names" is about AWS events and stays true. Read again in its context |
| Comments in `catalog/load.ts`, `lookup.ts`, `types.ts`, `list.ts` | `linksByEvent` says that an event can have two keys. `lookUpEvent` and `MappingEntry.event` say how an Okta event is matched. The usage in `list.ts` stays if it is still true |
| `.aidlc/knowledge/modules/okta-pack.yaml` | How an Okta event is matched, through `aidlc knowledge update` |

Every other file in "Files that describe the lookup" is read in full, and changed only when a statement about the form of an event is untrue.

## Data flow

Packs → `loadCatalog` makes the keys once, at the first lookup → `lookUpEvent` finds the links by one key → answer. `query.event` repeats the text that was asked. Nothing is stored or sent.

## Tests

| Criterion | Test |
|---|---|
| AC-1 | `okta-pack.test.ts`: for each event type of the pack, the answers for the type, `Okta:<type>`, and both in other letter case with blanks around them are equal, apart from `query` |
| AC-1 | `okta-pack.test.ts`: `evidence_search` reads the made-up records in `fixtures/okta-system-log`. For each event whose type is linked, `<service>:<operation>` from the answer gives the techniques of the type. This fails when the service is renamed in only one place |
| AC-2 | `okta-pack.test.ts`: takes the examples after "e.g." out of the description that a client gets, expects exactly the two, and looks up each. `neutral-tools.test.ts` stays as it is |
| AC-3 | `okta-pack.test.ts`: each converted type without a link, with `Okta:` before it, gives the same `noMapping` as without it |
| AC-4 | `okta-pack.test.ts`: `Okta:` before each event of the AWS pack, and `iam:` before each type of the Okta pack, give `noMapping` |
| AC-5 | `catalog-list.test.ts`: both forms are added to its list of events |
| AC-6, AC-7 | `okta-pack.test.ts`: the two documents have the new statements and not the old ones |
| AC-8 | `okta-pack.test.ts`: the test of code-review F9 expects the techniques |
| AC-9 | Reading in full. The files read are listed in `code-complete.md`. A search for the old wording is only a safety net |
| AC-10 | `catalog-lookup.test.ts` compares the answer for each AWS event today, and has `CreateUser`. Not changed |
| AC-11 | `reference-results.test.ts` and the tests of the `before-*` folders. Not changed, and no stored file differs in the branch |
| AC-12 | `okta-pack.test.ts`: no event in `otherEvents` of a technique in the Okta pack starts with `Okta:`, and each is there once |
| AC-13 | `query.event` in the tests of AC-1. The tests of the tool list and of the answers stay |
| AC-14 | `catalog-lookup.test.ts` has the values that are no text. `okta-pack.test.ts` adds `Okta:`, `Okta: user.session.start`, `Okta:Okta:user.session.start`, `Okta:__proto__`, `Okta:user.*` and a very long text |

## What was tried

On 2027-01-01, in a copy of `catalog/` outside the repository, with a draft of `keysOf`:

- For every event of the AWS pack, the answer was the same as before, with and without its service. With `Okta:` before it there was no mapping.
- For every event type of the Okta pack, the three forms gave the answer that the type alone gave before. With `iam:` before it there was no mapping.
- The answer for every active technique ID was the same as before.
- The index grew from 150 to 171 keys, one for each of the 21 event types.

The test suite was not run on the draft.

## Decisions

1. **The index gets a second key; the lookup does not remove `Okta:` from the question.**
   - *Removing it in `lookUpEvent`* would need a check of each link's source afterwards, or `Okta:iam:CreateUser` would be found. With keys, a wrong form cannot be found at all, and one question stays one lookup.
   - *Writing `Okta:` into the pack* would change `otherEvents`, which AC-12 rules out.
   - *Ignoring any service before an event type with dots* would accept `iam:user.session.start`, which AC-4 rules out.
2. **The example for Okta in the description is `user.session.start`, without the service.** The spec says that no tool names a vendor ("Name no vendor in the tools" in `.aidlc/specs/evidence-access.md`), and `neutral-tools.test.ts` fails for the word "Okta". AC-2 asks for an example of each, and that each works as written. It does not ask that the example has the service. An exception in that test was rejected, because it would weaken an agreed rule.
3. **The name of the service is written in `catalog/load.ts`, not imported from the code for Okta.** The catalog loads nothing from `tools/`. A test compares the two instead.

None of them binds the whole project, so none goes to the decision register. ADR-0001 is not touched.

## Non-functional requirements

- **Security:** the event is only compared with the keys of a `Map`, so names such as `__proto__` find nothing. It is never a pattern, path or command. No sign-in, permission, credential or outside service is involved, so no security confirmation is needed.
- **Performance:** 21 more keys, made once. A question is still one lookup by key.
- **Compatibility:** the event type alone gives the same answer as before.
- **Accessibility:** no user interface. The documents keep their headings and tables.

## Risks

- **The service of Okta events is renamed later,** and the form that the agent sees fails again. The test with `evidence_search` then fails.
- **The next source has the same problem.** Its pack then needs a line in `SERVICES`. The comment there says what it is for, and a test fails without it (code-review F4).
- **The agent asks in yet another form,** such as with a blank after the colon. It gets `noMapping`, as today. Whether agents do this has not been tried, and the requirements leave it out.

No architecture diagram: no service, store, data flow or boundary changes.

## Open decisions

Nothing open
