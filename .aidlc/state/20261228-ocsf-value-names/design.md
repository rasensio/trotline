# Design: official names for OCSF numbers

Source: `requirements.md`. "Name" means the official OCSF caption of a number.

## Summary

Each field in `third_party/ocsf/schema.json` that has a list of allowed values (`enum`) gets a second member beside it, `names`, which maps each value to its name. The script that builds the copy writes it. A new test helper lists the names of all numbers in an event, and the Okta trial test compares that list with names written by hand.

The validator, the type generator, `types.ts`, the converter and the server do not change.

## Existing code this builds on

| What exists | What happens to it |
|---|---|
| `tools/src/__tests__/ocsf/build-schema.ts` | Extended. `toAttribute` reads the names that it drops today. The loop over the eight classes adds the names of classes, categories and types. |
| `tools/src/__tests__/ocsf/update.ts` | Unchanged. It builds everything before it writes, so an error in the build writes nothing (AC-4). |
| `tools/src/__tests__/ocsf/generate-types.ts`, `validate.ts` | Unchanged. Both read only `enum`, whose values and order stay the same (AC-9, AC-10). |
| `storedSchema` in `validate.ts` | Used by the new helper to read the copy. |
| `tools/src/__tests__/ocsf-schema.test.ts` | Extended. Its made-up OCSF source has no names for classes and categories yet, so it gets them. |
| `tools/src/__tests__/okta-normalizer.test.ts` | Extended with expected names. |
| `tools/src/__tests__/ocsf-isolation.test.ts` | Its check that the server loads neither the copy nor the validator already covers AC-11, because the helper is in `__tests__` too. Its test of `NOTICE` gets the new statement (AC-5). |

Nothing looks up a name today, so the helper is new.

## What was checked first

A trial in a temporary folder, on the OCSF source at the pinned commit:

- Today's script rebuilds the stored `schema.json` and `types.ts` byte for byte. Any later difference therefore comes from this change.
- With the names added, `types.ts` is still identical. `schema.json` without the names is identical to today's.
- Of the 1,915 allowed values in the copy, 1,869 get a name. The other 46 are all in `observable.type_id`, as the requirements say. No name has spaces around it.
- Among the eight classes, one changes a name it inherits: `rcode_id` 0 is `NoError` in DNS Activity, and `Unknown` in the OCSF dictionary.
- The helper gave the expected names for all seven Okta fixtures. For an account lock with activity 7, it gave `Unlock`.
- Of the existing OCSF and normalizer tests, only 12 in `ocsf-schema.test.ts` failed, because the made-up source has no class names.

## Components

### 1. Names in the schema copy (AC-1 to AC-4)

`Attribute` in `build-schema.ts` gets one member:

```ts
enum?: (number | string)[];
/** The official OCSF name of each value of `enum`. Most values of observable.type_id have none. */
names?: Record<string, string>;
```

In the file:

```json
"enum": [0, 1, 2],
"names": { "0": "Unknown", "1": "Logon", "2": "Logoff" }
```

(Shown on fewer lines than in the file.)

Where each name comes from:

| Field | Name |
|---|---|
| Any field with an enumeration in the source | The `caption` of the value, after inheritance. The existing merge already lets a class override what it inherits. |
| `class_uid` | The `caption` of the class |
| `category_uid` | The `caption` of the category in `categories.json` |
| `type_uid` | `<class name>: <activity name>`, such as `Authentication: Logon` |
| `observable.type_id` | Only the values of its own enumeration, 0 and 99. The collected values get no name. |

One function reads every caption and stops when it is absent, blank or not text:

```ts
/** `what` names the field and the value, for the message. */
function captionOf(definition: unknown, what: string): string
```

Messages: `user_management.activity_id: the value 6 has no caption`, `user_management has no caption`, `category iam has no caption`. The name is stored exactly as the source writes it.

### 2. The stored copy and its documents (AC-1, AC-3, AC-5)

`npm run ocsf:update` writes `schema.json`. Nobody edits it by hand. It grows from 336 KB to about 401 KB.

- `third_party/ocsf/README.md`, "What was changed": the names of enumeration values, classes and categories are kept, and the names of types are put together from them; all other captions, and all descriptions, references and deprecation notes, are removed. Values of `observable.type_id` other than 0 and 99 have no name in the copy.
- `NOTICE`: the sentence "with descriptions and captions removed" says that the names of enumeration values are kept, and that other captions and all descriptions are removed.

### 3. The names in an event (AC-6 to AC-8)

New file `tools/src/__tests__/ocsf/names.ts`:

```ts
/** Stands where the schema copy has no name. No official name looks like this. */
export const NO_NAME = "(no name in the schema copy)";

/**
 * The official name of each number in an event that has a list of allowed values, by path:
 * { "activity_id": "Logon", "auth_factors[0].factor_type_id": "OTP" }.
 * Leaves out category_uid and type_uid, which follow from the class and the activity.
 */
export function namesIn(event: OcsfEvent, schema: OcsfSchema = storedSchema()): Record<string, string>
```

It goes through the event along the schema, starting from the class in `class_uid`. Paths look like those of the validator. It skips fields that the schema does not know, because the validator reports them. Lookups use own names only, as in `validate.ts`. An unknown class gives `{ class_uid: NO_NAME }`.

It returns every number that has a name, not only those a test asks for. So a test cannot forget one: when a converter starts to fill another numbered field, the comparison fails until someone writes its name.

### 4. The Okta trial test (AC-6 to AC-8)

Every row of the two tables of converted events gets `names`, written by hand. Example for the account lock:

```ts
names: { class_uid: "User Management", activity_id: "Lock", severity_id: "Other", status_id: "Success" },
```

- The first table holds the seven fixtures, and the second holds the records with other content. Rows of the second table state only some numbers, but give all names, so one comparison serves both tables. A shared constant holds the names of a plain successful sign-in, and rows replace what differs.
- The test compares `namesIn(event)` with `names` after it compares the event itself, and **before** it calls the validator. A wrong activity often makes the type number wrong too. The validator would then stop the test with a message about the type, without showing the names (AC-7).
- The comment in the converter that cites the OCSF source for activity 6 stays. It also quotes the description, which the copy does not hold.

## Data flow

OCSF checkout → `buildSchema` (merge, then read the names) → `schema.json` → `storedSchema` → `namesIn(event)` → compared with the names in the test. The type generator reads the same schema and ignores the names.

## Decisions

1. **Names stand beside `enum`, not in place of it.** Turning `enum` into a map from value to name would save about 36 KB (365 KB in total). Rejected: the validator, the type generator and the mapping test all read `enum` as a list, and values would lose the difference between a number and a text. Beside it, AC-9 and AC-10 hold because the code they are about does not change.
2. **The layout stays one value per line.** Shorter lines would make the file smaller, but every line of the file would change now, and a later OCSF update would be harder to review.
3. **The helper returns all names of an event, rather than looking up one number.** A lookup per number (`nameOf(class, field, value)`) is shorter, but a test could leave out a number unnoticed.
4. **A missing name is a fixed text, not an error.** The comparison then fails (AC-8), and still shows the expected and the actual names. This matters when the class is wrong: activity 6 has no name in Detection Finding, and an error there would hide that the class is the mistake.

## Tests

| Criterion | Test |
|---|---|
| AC-1 | `ocsf-schema.test.ts`, made-up source: names from the dictionary, the parent and the class, and a class that overrides an inherited name. Stored copy: every allowed value has a name, except the collected values of `observable.type_id`, which are listed as the only gap. A few names written by hand: activity 2 in classes 6003 (`Read`) and 6005 (`Update`), activity 6 in 3007 (`Lock`), `rcode_id` 0 in 4003 (`NoError`). |
| AC-2 | Made-up source and stored copy: the names of class, category and type. |
| AC-3 | By hand, because it needs the OCSF source: run the update on the pinned commit and see no difference in `git diff`. |
| AC-4 | Made-up source: an enumeration value without a caption, with a blank one, with one that is not text; a class and a category without one. Each checks the message. One case through `updateOcsf` checks that no file is written. |
| AC-5 | The statements in `README.md` and `NOTICE` are checked as text. |
| AC-6 | The two tables in `okta-normalizer.test.ts`. |
| AC-7 | `namesIn` on a lock with activity 7 gives `Unlock`. The testing phase also changes each kind of number in a temporary copy, in the converter and the expected event together. |
| AC-8 | `namesIn` with a copy of the schema from which one name is removed gives `NO_NAME`; so does an unknown class. |
| AC-9, AC-10 | Existing tests of the validator and the types, unchanged. By hand: the new `schema.json` without `names` equals the old one. |
| AC-11 | Existing test in `ocsf-isolation.test.ts`. |

Tests of `namesIn` go in a new file, `tools/src/__tests__/ocsf-names.test.ts`. They also cover a list, a nested object and a field that the schema does not know.

## Non-functional requirements

- **Security:** no new input reaches the server. The update still reads only a local checkout. Names are written with `JSON.stringify` and never reach `types.ts`, so a name in the source cannot become code. No authentication, stored personal data, credential or infrastructure is involved, so no security confirmation is needed.
- **Vendor neutrality:** names such as `AWS IAM User` stay in `schema.json`. The existing vendor-name test covers `normalizer.ts` and `types.ts`, which do not change.
- **Performance:** the file is 65 KB larger and is read once per test file. The Docker image does not hold it.
- **Compatibility:** no dependency and no new language feature.
- **Accessibility:** no user interface.

## Risks

| Risk | What limits it |
|---|---|
| The expected names are copied from the output, so a wrong one is confirmed | They are written from the meaning in the name of each row, such as "a sign-out: Authentication, Logoff". The changes on purpose in the testing phase show that a wrong number fails. |
| A later OCSF version has a value without a name, and the update stops | Intended (AC-4). The message names the field and the value. |
| Editing the made-up source weakens an existing test | Only captions are added to it. The existing expectations stay as they are. |

Nothing open.
