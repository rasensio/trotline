# Design: hide a secret whose name has Markdown around it

Source: `requirements.md`. Every `AC-n` below is one of its criteria. `V` is a made-up value. **Signs** are the bold and backtick signs of Markdown. A **marked name** is a name with such signs around it.

## What exists today

Each name below was read in the source of this branch.

| Code | What it does already | What happens to it |
|---|---|---|
| `tools/src/secrets/hide.ts`, `secretSettings` | Goes through the words of a text, and finds the value after each name in `fields` | Extended |
| `hide.ts`, `BEFORE_VALUE` | One pattern for all that stands between a name and its value | Split into two, with the signs between them |
| `hide.ts`, `quotedAt`, `wordAt`, `NOT_A_SECRET`, `NO_TEXT` | Read the value, and say what is no secret | Unchanged, used for marked names too |
| `hide.ts`, `search`, `walk`, `decode` | Call `secretSettings` for plain text, fields of JSON, and decoded text | Unchanged, so AC-5 and the JSON half of AC-1 need no code |
| `tools/src/secrets/kinds.ts` | The names and the `find` functions | Unchanged |
| `evaluation/secrets.ts` | The scorer. It imports `MARKER` and the list of kinds, not `secretSettings` | Unchanged, so AC-12 holds |
| `secret-examples.ts`, `hide-text.test.ts`, `hide-json.test.ts` | Examples, harmless texts, and hostile texts with `expectSteadySearch` | Extended |

## Architecture

All code changes are in `hide.ts`. No component, service, store, data flow or boundary is added, so there is no diagram. `hideInText` and `hideInJson` keep their signatures, and text goes in and comes out as before.

## How a value is found

For each word of the text, as today. New steps are 1 to 3 and 5.

1. **Before `=` or `:`**, up to three signs may stand behind the name and its quote: `**`, `***`, `__` or one to three backticks. They need no opening sign, because nothing else is written there. `__name__` is one word already, and counts as marked too. (AC-1, AC-2)
2. **Behind `=` or `:`**, a sign is skipped only when it **closes one that was opened before the name on the same line**, and was not closed in step 1. So `**name:** V` is read, and `password=** next` is not touched. (AC-1, AC-2, AC-3, AC-8)
3. **A value in backticks** after a marked name is read up to the closing backtick on the same line, like a value in quotes. The closing backtick must not be followed by a letter, a digit or a backtick; otherwise the value is read as a word, so that no part of it stays. (AC-4)
4. **What is no secret** is decided as today. `null`, `true` and `false` in backticks stay as well. (AC-9)
5. **After a marked name, a value without quotes of at most 200 characters is read again for names.** In `**Login password:** password: V`, the first value is the word `password:`, and `V` must still be hidden, as it is today.

A name without `=` or `:` is never looked at, as today (AC-10).

### When a sign is open

The last run of the same sign before the name, on its line, decides. It is open when all of these hold:

- it has two or three asterisks, exactly two underscores, or one to three backticks;
- no blank follows it;
- it stands directly before the name, or what stands before it is no letter, digit, `_`, `.`, `!`, `?`, `)`, `]`, `}` or `%`.

`__` between two letters, as in `a__b`, is no sign. The closing sign must be as long as the opening one.

The signs are read once from left to right, next to the words. So the time stays in step with the length (AC-6).

| Text | Result | Why |
|---|---|---|
| `**Admin password:** V` | `V` hidden | the `**` before "Admin" is open |
| ``**`name`:** V``, ``**`name:`** V`` | `V` hidden | each sign closes once |
| `` `name`:`V` `` | `V` hidden | the first pair is closed, so the third backtick opens the value |
| `password=**** user=bob` | stays | nothing is open, and `****` is a masked value |
| `**note** password=** next` | stays | the last `**` has a blank behind it |
| `**password=**** user=bob` | stays | one `**` closes, and the other is a masked value |

## Interfaces

Inside `hide.ts`, not exported:

```ts
/** From a name to its `=` or `:`. The group holds the signs that close here. */
const TO_SIGN = /(?:\\{0,63}["'])?((?:\*{2,3}|__|`{1,3}){0,3})[ \t]{0,20}(?:=>?|:=?)/y;
/** The second half of the old BEFORE_VALUE. */
const TO_VALUE = /\s{0,20}(?=\\{0,63}["'])|[ \t]{0,20}/y;
const MARKS = /\n|\*+|`+|_{2,}/g;
const CODE = /`{1,3}([^`\n]+)`{1,3}(?![A-Za-z0-9`])/y;
const MOST_READ_AGAIN = 200;

/**
 * Returns where the text goes on behind the signs that close at `from`. `closed` holds the signs that
 * closed before `=` or `:`. Names must be asked in order, because the text before them is read once.
 */
function closingMarks(text: string): (nameStart: number, closed: string, from: number) => number;
/** The text in backticks that starts here. */
function codeAt(text: string, from: number): Quoted | undefined;
```

`secretSettings` keeps its signature. An option without `=` or `:` (`AFTER_OPTION`) takes its old path.

## Tried in this phase

A trial of these steps, outside the repository, on Node.js 24, with made-up values:

- 12 names in 456 forms, each with the values that fit, in plain text, in a field of JSON, with JSON escapes and percent-encoded: all hidden, and a second run changed nothing. `null`, a marker, `****`, an ARN and `HIDDEN_DUE_TO_SECURITY_REASONS` stayed.
- The existing tests `hide-*.test.ts`, `reference-results.test.ts`, `report-secrets.test.ts` and `unchanged-scores.test.ts`: all pass.
- More than 20 hostile pieces, each in four arrangements, in text and JSON, with `expectSteadySearch`: all pass.
- 1.5 million random texts of signs, names and values, compared with today's code: no value that is hidden today became readable, and texts without signs came out the same. An earlier version without step 5 failed this, which is why step 5 exists.

This tries the design and does not replace the tests.

## Tests

- **AC-1 to AC-5:** a new file `tools/src/__tests__/hide-markdown-names.test.ts`. It builds names from `fields` of `SECRET_KINDS`, puts them in tables of forms, and compares the whole text and the counts, with `hideInText` and `hideInJson`. Values are shorter than 40 characters.
- **AC-4:** values with several words in both quotes and in backticks, and a value with a backtick inside.
- **Step 5:** `**Password:** password: V`, `**Password:** password = V` and `` `password:` --password V ``.
- **AC-6:** new pieces in `NEAR` in `hide-text.test.ts`, and the same pieces in "hostile JSON" in `hide-json.test.ts`: each form of a name, each sign alone, `**password:** ` followed by a backtick, and `**password:**password:`.
- **AC-7:** the existing examples and texts stay as they are.
- **AC-8 and AC-10:** new texts in `HARMLESS`, which both test files use.
- **AC-9:** values that are no secret, in the forms of AC-1, also in backticks.
- **AC-11:** `reference-results.test.ts` passes, and `git diff` shows no change in `evaluation/reference-results/`.
- **AC-12:** `report-secrets.test.ts` gets `**password:** V` and `` `password`: V `` among the texts that do not count, if they are not there.

New tests cite `20270101-secrets-after-markdown-names/AC-n`.

## Texts

`docs/ARCHITECTURE.md`, "Hiding secrets": the sentence "Names count in any letter case…" also names bold and backticks. The comments in `hide.ts` say what may stand between a name and its value. `kinds.ts` says nothing about that, so its comments stay. The other files stay, as `requirements.md` lists.

## Decisions

1. **A sign behind `=` or `:` is skipped only when it was opened before the name.** Alternatives:
   - *Skip every asterisk there, as the scorer does.* `password=**** user=bob` would lose `user=bob`, which AC-8 rules out.
   - *Skip them only when a blank follows.* `password=** next` would lose `next`.
   - *Count whether the number of signs is odd.* One stray backtick earlier on the line, as in "don`t", would leave the secret readable.
2. **The change is in the search for names, not a `find` function in `kinds.ts`.** A `find` would repeat the names and the rules for values, and the scorer would use it, which AC-12 rules out.
3. **Markdown is not removed from the text before the search.** That would be one more copy of each text to search, and it would also remove the asterisks of masked values.
4. **Italic is not covered.** A single `*` is also a wildcard and a bullet, so `*.example.com password=* next` would lose a word. The requirements allow italic only if it costs nothing.
5. **Backticks around a value count only after a marked name.** After a plain name they stay part of the value, as today, because the item is about names.

None of these is project-wide, so none became an entry in the decision register. ADR-0001 is not touched. Decision 1 is in the knowledge entry `closing-signs-need-an-opening-one`.

## Non-functional requirements

- **Security:** a protection becomes stricter. There is no new sign-in, stored data, credential, service or infrastructure, so implementation needs no security confirmation. Test values are made up and put together from parts.
- **Performance:** every new repeat has a limit, or uses up the text that it read. Reading again (step 5) is limited to 200 characters.
- **Accessibility and API conventions:** not affected; there is no user interface and no API.

## Risks

- **A value that is hidden today becomes readable.** Step 5 and its tests guard this, together with the tests of AC-7.
- **Evidence that is no secret is hidden.** `HARMLESS` guards the known forms. A path such as `**/*.ts` before `password=** next` on the same line looks like an open sign, and `next` is then hidden. That is rare, and it errs on the safe side.
- **Signs that are themselves written as escapes, such as `\u002a`, get a marker of their own** next to the one for the value. The value is hidden. Common JSON writers do not escape these signs.
- **`main` has moved on since this branch began.** It changed other parts of `docs/ARCHITECTURE.md`, `hide-answers.test.ts` and `.aidlc/specs/evidence-access.md`, but not `hide.ts`, `kinds.ts` or the other tests named here.

Nothing open.
