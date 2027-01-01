# Design: fail a report that shows a presigned URL

Source: `requirements.md`. Every `AC-n` below is one of its criteria. "The two names" are `X-Amz-Signature` and `X-Amz-Security-Token`.

## What exists today

| Code | What it does already | What happens to it |
|---|---|---|
| `evaluation/secrets.ts`, `showsSecret` | Decides whether a report shows a secret, from `AWS_FORMS` and the `find` functions of the kinds | Extended |
| `tools/src/secrets/kinds.ts`, `SECRET_KINDS` | Holds the two names as `xamzsignature` and `amzsecuritytoken` in `fields`; `plainName` writes a name in that form | The two names become constants; no value changes |
| `tools/src/secrets/hide.ts`, `secretSettings` | Finds a value after any name in `fields`, for the tool server. Not exported | Unchanged |
| `evaluation/score.ts:197` | Calls `showsSecret` once, for the miss and for what is quoted from the report | Unchanged, so AC-11 holds for the new values too |
| `evaluation/__tests__/unchanged-scores.test.ts` | Hostile reports with `expectSteadySearch`; the sample results | Gets new hostile reports |

Each name above was read in the source of this branch.

## Architecture

No component, service, store, data flow or boundary is added, so there is no diagram.

| Part | Change | Criteria |
|---|---|---|
| `tools/src/secrets/kinds.ts` | Exports `PRESIGNED_URL_FIELDS`, and uses the same constants in `fields` | AC-1, AC-2, AC-9 |
| `evaluation/secrets.ts` | New function `showsPresignedValue`, called by `showsSecret`; the comment at the top says so | AC-1 to AC-4, AC-7, AC-10, AC-11 |
| `evaluation/__tests__/report-secrets.test.ts` | The two forms come back into `found`; new texts that count and that do not | AC-1 to AC-5, AC-10, AC-11 |
| `evaluation/__tests__/unchanged-scores.test.ts` | Hostile reports with the two names | AC-7, AC-8 |
| `evaluation/README.md`, `evaluation/__tests__/scorer-docs.test.ts` | The presigned URL leaves the list of what cannot be judged | AC-6 |
| `.aidlc/knowledge/decisions/scorer-uses-the-shared-secret-kinds.yaml` | Says that the two names are also searched | — |

## Interfaces

In `kinds.ts`:

```ts
const URL_SIGNATURE = "xamzsignature";
const URL_SECURITY_TOKEN = "amzsecuritytoken";
/** The fields of a presigned URL that give access, as `fields` writes them. */
export const PRESIGNED_URL_FIELDS: readonly string[] = [URL_SIGNATURE, URL_SECURITY_TOKEN];
```

`SECRET_KINDS` uses the two constants where it has the two strings now. Its order, names, other fields and `find` functions stay.

In `evaluation/secrets.ts`, not exported:

```ts
/** Whether a value follows one of the two names of a presigned URL. */
function showsPresignedValue(text: string): boolean;
```

`showsSecret(report)` keeps its signature. It calls the function with the text in which markers are already replaced by `[hidden]`.

## How a value is found

1. Go through the words of the text (`/[\w.-]+/g`). A word counts when `plainName(word)` ends with one of `PRESIGNED_URL_FIELDS`. So capital letters do not matter.
2. Directly behind it must stand `=` or `:`. Quotes, backticks, asterisks and backslashes may stand around the sign, and blanks and tabs, but no line break. Behind the sign, `[` may stand too, for a list in JSON (added in review, F2). This reads `**X-Amz-Signature:** `, `` `X-Amz-Signature`: `` and JSON. Each of these repeats has an upper limit.
3. The value is the run of letters, digits, `+`, `/`, `=` and percent-encoded bytes that starts there. A slash may be written as `\/`, as JSON can do (added in review, F2). The run has an upper limit, far above the length of a token (added in review, F1). A signature is hexadecimal and a token is base64, so neither holds `-`, `_` or a dot.
4. The run counts when it has **at least 32 characters without its percent-encoded bytes, and a digit among them**.

What follows from step 3 and 4:

| Text after the name | Result | Why |
|---|---|---|
| a signature (64 characters) or a token (hundreds), up to `&`, `)`, `>`, a backtick or a dot | counts | AC-1, AC-2 |
| `<signature>`, `[hidden]`, `${SIG}`, `...`, `***`, nothing | no | the run is empty (AC-3) |
| `REDACTED`, `missing`, `64 hex characters`, `YourSignatureHere` | no | shorter than 32 (AC-3, AC-4) |
| `fe5f...1024`, `fe5f80f77d5fa3beca03…` | no | cut short before 32 (AC-3) |
| `%3Csignature%3E` | no | encoded bytes are not counted (AC-3) |
| 64 times `x` | no | no digit (AC-3) |

After a run of 32 characters or more without a digit, the search goes on behind it. Otherwise a text such as `xamzsignature=xamzsignature=…` would be read again from each name, and the time would grow with the square of the length (AC-7).

### Tried in this phase

A trial of these steps, outside the repository, with made-up values on Node.js:

- 17 texts with a value, among them all forms of AC-1 and AC-2: all found.
- 24 placeholders and words, each after both names in five surroundings (240 texts): none found.
- The three sample reports: nothing found.
- Eight hostile texts of one million characters: at most 11 ms each. One value of a million characters: 2 ms.

This tries the design and does not replace the tests.

## Data flow

The report goes as text into `showsSecret`, which returns true or false. No value, place or name leaves it, and nothing is stored or logged.

## Tests

- **AC-5:** the filter on `X-Amz-(?:Signature|Security-Token)=` above `found` goes, with its comment. To show that the test fails today, run it once with `evaluation/secrets.ts` of `2a99dfa` and record the result in `code-complete.md`.
- **AC-1 to AC-4:** the texts of the trial become tables of cases. For AC-1, the whole miss from `scoreOutput` is compared. Values come from `EXAMPLES` or are put together from parts.
- **AC-6:** `"presigned URL"` leaves the list of expected words. A new check expects that the section has neither "presigned" nor either of the two names, in any letter case.
- **AC-7:** the repeated name with `=`, with `: `, with a short value, with a long value without a digit, and `xamzsignature=` without hyphens.
- **AC-8 to AC-10:** the existing tests of sample results, hidden places, stored answers and "Password: guessed" stay as they are and must pass.
- **AC-11:** the existing test "names no part of a secret" runs over `found`, so it covers the new values. In review, a second test was made to put both values where the result would quote the report (F3).

New tests cite `20261229-presigned-urls-in-reports/AC-n`.

## Decisions

1. **The scorer has its own search for these two names, and takes the names from `kinds.ts`.** Alternatives:
   - *A `find` function in the two kinds.* The tool server would use it too and could hide other places than today, which AC-9 rules out.
   - *Count what `hideInText` hides.* It also hides `<signature>`, `REDACTED` and `missing` (requirements, "What happens today").
   - *Export `secretSettings` from `hide.ts`.* It finds every name in `fields`, such as a password, which is out of scope, and its values keep the `)` or the backtick behind them.
2. **The names are constants in `kinds.ts`, not a second list in the scorer.** This keeps the decision `scorer-uses-the-shared-secret-kinds`. Alternative: write them in `secrets.ts`. A changed name would then be missed there.
3. **The form of the value decides, with 32 characters as the least.** A signature always has 64 and a token has hundreds, so a shorter value opens no file. Alternative: any value that is no known placeholder, as for the other kinds. Then "`X-Amz-Signature:` 64 hex characters" fails a report because of its digits. The cost: a shortened value of 32 characters or more still counts. That is the safe side of a critical check.
4. **A URL that is percent-encoded as a whole is not covered.** The requirements allow it only if it costs nothing. It does: the `&` after a value is then `%26`, so the value and the next field run together, and `REDACTED%26response%3D200…` starts to look like a value.

None of these is project-wide, so none became an architecture decision record. Decisions 1 and 3 are in the knowledge entry `presigned-values-found-by-form`.

## Non-functional requirements

- **Security:** a check becomes stricter. There is no new sign-in, stored data, service or infrastructure, so implementation needs no security confirmation. Test values are made up.
- **Performance:** every repeat has a limit or uses up the text that it read (AC-7).
- **Accessibility and API conventions:** not affected; there is no user interface and no API.

## Risks

- **A report that explains such links fails.** The tables of cases for AC-3 and AC-4 guard this.
- **`kinds.ts` changes what the tool server hides.** Only strings move into constants. The tests of hidden places and the stored answers guard AC-9.
- **`main` has moved on since this branch began** (`20261227-sigma-import`). Between the two, no file that this design changes is different on `main`.

Nothing open.
