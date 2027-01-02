# Design: shorten very long values in search results

Source: `requirements.md`. Every `AC-n` below is one of its criteria. **Written length** means the number of characters that a value takes in the answer, where one character can take up to six and a hidden secret takes the length of its marker.

## What exists today

Each name below was read in the source of this branch.

| Code | What it does already | What happens to it |
|---|---|---|
| `tools/src/tools.ts`, `json` | The one exit of every answer. Hides secrets in the finished text and counts them | Extended: shortens the events first |
| `tools.ts`, `registerTool`, option `list` | Names the list of events in an answer. Exactly the five search tools set it | Unchanged. It decides which answers are shortened |
| `tools.ts`, `withStatus` | Works out `scopeStatus` from the whole ID, before `json` | Unchanged, so the second half of AC-5 needs no code |
| `tools.ts`, `withListedIds` | Leaves out a long ID in `scopes.found` and gives its length | Unchanged, but takes its words from a shared function |
| `tools/src/secrets/hide.ts`, `walk`, `replace` | Find the secrets in JSON text, join places that overlap, and put markers there | `replace` is split, so that the joined places can be asked for |
| `tools/src/backends/*-shape.ts`, `not-shown.ts` | Make the event from the whole values, with `notShown` and `secretsNotShown` | Unchanged |
| `tools/src/backends/local-bundle.ts` | Filters, orders and groups by the whole values, and holds the originals | Unchanged, so AC-13 and AC-14 need tests only |

Nothing today limits the length of a value, so `shorten.ts` is new.

## Architecture

A new file, `tools/src/shorten.ts`, shortens one finished event. `json` calls it for each event of `list`, before it writes the answer. It goes through the fields that the event has, and holds no list of names. So a field that is added later, by any source, is covered (the third risk in `requirements.md`).

No service, store, data flow or boundary is added, so there is no diagram.

## The rule

1. **The limit** is a written length of 1,024. A value up to that stays as it is, secrets included: the existing step hides those. (AC-11)
2. **A longer text** becomes `[shortened] ` and its beginning, together at most 1,024. A cut never splits a character, an escape or a marker. (AC-1, AC-2, AC-4)
3. **A longer scope ID** is left out whole. In its place stands `[not listed: an ID of <n> characters]`, the words that `scopes.found` uses. (AC-5)
4. **The list `shortened`** at the end of the event has `{ "field": "userAgent", "length": 200000 }` for each such value, and `scope.id` for the ID. `length` is that of the whole value, as the event held it. Without a shortened value there is no list. (AC-4, AC-5, AC-6)
5. **Secrets are found in the whole value**, with its field name, before anything is cut. Those in the shown part become markers and count in `hiddenSecrets`. The kinds of the others are added to `secretsNotShown`. (AC-8, AC-9)
6. **The shown part is then searched alone.** Cut text can look like a secret that the whole text does not hold. While the search finds a place, the value is cut before it. So the last step in `json` finds nothing more there, and the counts are right.

The mark stands at the front. At the end, it could become part of what looks like a secret: in `password=[shortened]` it would be hidden itself.

Example: `{"userAgent":"[shortened] Mozilla/5.0 AAAA…","shortened":[{"field":"userAgent","length":200000}]}`

## Interfaces

```ts
// tools/src/secrets/hide.ts
/** A place that hideInJson hides, in the JSON text. */
export interface HiddenPlace extends Span { kind: string; marker: string }
/** All of them, in order and without overlap. The text must be valid JSON. */
export function secretsInJson(json: string): HiddenPlace[];

// tools/src/shorten.ts
/** The written length up to which a value is whole. */
export const MAX_VALUE = 1024;
export interface Shortened { field: string; length: number }
/** The words in place of an ID that is left out. */
export function leftOutId(length: number): string;
/** `hidden` counts the secrets that are markers already, because the last step does not count those again. */
export function shortenEvent(event: Record<string, unknown>): { event: Record<string, unknown>; hidden: HiddenCounts };
```

`json` adds the counts of all events to those of `hideInJson`. A value with at most 31 characters is never looked at: the longest marker has 33 characters, so it stays within the limit even when each character is a secret of its own.

## Data flow

Backend (whole values: filter, order, event) → `withStatus` (status from the whole ID) → `json`: `shortenEvent` for each event → `written` → `hideInJson`, counts added → answer.

## Texts

**Tool descriptions (AC-7).** A new constant `SHORTENED` follows `NOT_SHOWN` in the five tools, and names no vendor:

> A very long value is shortened: `shortened` names the field and gives the full length, and only this list proves it. The shown part is not a value for an exact filter; filters compare with the whole value. A scope ID that is too long is left out whole, as `scope.id`. get_original returns the whole record.

In `NOT_SHOWN`, `secretsNotShown` also covers the left-out part of a shortened value.

**Documents (AC-10).**

- `docs/ARCHITECTURE.md`, "Compact results": a new point for the limit. A lower `limit` helps when many events are each a little long, and one value can no longer make an answer too long. "Hiding secrets": `secretsNotShown` also covers the left-out part.
- `docs/ocsf-aws-mapping.md`: the exact rule in "What an event leaves out", a row in "Answers that changed to be compact", and `shortened[].field` and `shortened[].length` in the six tables that have a row for `notShown`.
- `README.md`, the paragraph about `secretsNotShown`: the left-out part too.

`workflow/system-prompt.md` stays as it is, as the requirements say.

## Design decisions

1. **Shorten at the exit, not in each source.** Three files make events, and a new source adds another. One place cannot be forgotten, and the filters never see a shortened value. Rejected: a limit in `withGaps` or in each shape.
2. **One limit of 1,024 for everything, the scope ID included.** AC-11 rules out the 256 that `scopes.found` uses. Twelve values of this length stay far below 50,000. Rejected: a limit for the whole event, because what is shown of one field would then depend on the others.
3. **Find secrets before the cut, and cut the hidden text.** Rejected: cutting first, which splits a secret. Rejected too: ending the shown part at the first secret, because an attacker could then hide the rest with `password=x`.
4. **The mark at the front**, for the reason above. Rejected: no mark, because a person who quotes the value would not see that it is a part.

None of these is project-wide, so the decision register gets no entry.

## Non-functional requirements

- **Security:** the names in `shortened` are keys of the event, which this project writes. `logValues` is added after this step, as today. No sign-in, permission, credential or stored data is involved.
- **Performance:** only returned events are shortened, at most 1,000. A long value is searched for secrets once, as today, and the last step then reads only its short form. The second search reads at most about 1,024 characters.
- **Accessibility:** nothing visual changes.

## Tried in this phase

A trial of this design in a copy outside the repository, with made-up values:

| Check | Result |
|---|---|
| 200,000 characters in each field of one record in turn, for 12 records: each AWS source, Okta and six OCSF classes, in every search tool that reads them, at `limit` 1 | Longest answer 3,220 characters. At most 1,245 more than with a short value |
| The same in every field that can be shortened at once, with a character that takes six | Longest answer 12,501 characters, with 11 shortened values (CloudTrail) |
| Every example in `secret-examples.ts`, at each position around the cut: 6,509 answers | No part of a secret shown, and every kind counted or named exactly once |
| The whole test suite | All 5,292 tests pass, with the stored answers unchanged |

Without step 6, `hiddenSecrets` was one too high in 4 of 2,193 answers. The trial did not cover AC-3 with many events, AC-6, AC-13 and AC-14. It does not replace the tests.

## Risks

- **A shortened value hides evidence.** `shortened` says so, and filters still search the whole value. Tests cover both.
- **A harmless text at the cut looks like a secret.** Then a little less is shown. `length` is still right.
- **A new field holds text inside a list or an object.** `shortenEvent` reads texts of the event itself and `scope.id`, which is all that events have today. A test goes through the answers and fails when any text in an event is longer than the limit.

Nothing open
