# Requirements: fail a report that shows a presigned URL

Source: `roadmap-item.md`.

A **presigned URL** is a link that lets anyone who has it use a private file in Amazon S3 for a while. Its **signature** (`X-Amz-Signature`) gives the access. A link made with temporary credentials also holds their **security token** (`X-Amz-Security-Token`). "The two names" below are these two. A **marker** is what the tool server writes in place of a secret, such as `[hidden: AWS session token]`.

## What happens today

Read in this branch at `2a99dfa`, and tried with made-up values in a build of it:

- **The scorer misses both values.** `showsSecret` answers false for a URL with either one, and for `X-Amz-Signature:` or `X-Amz-Security-Token:` with a value. `hideInText` of the tool server hides all four.
- **The cause:** `showsSecret` uses only the `find` functions of the kinds (`evaluation/secrets.ts:41-42`). The two names are in `fields` (`tools/src/secrets/kinds.ts:171` and `:174`), which only `hide.ts` reads.
- **The older form is found.** A URL with `AWSAccessKeyId` and `Signature` gives true.
- **`hideInText` also hides what is no secret here:** `X-Amz-Signature=<signature>`, `X-Amz-Signature=REDACTED`, `X-Amz-Signature: missing`, and the closing backtick of `` `X-Amz-Signature=` ``. Its count alone therefore cannot decide.
- **The README names the gap** (`evaluation/README.md:170`), and `evaluation/__tests__/scorer-docs.test.ts:63` expects the words "presigned URL" there.
- **The test leaves the two names out** (`evaluation/__tests__/report-secrets.test.ts:30`), when `=` follows them. This covers a URL and also a plain `X-Amz-Signature=…`.

## User stories

- As a maintainer, I want a report that shows a usable presigned URL to fail the check for secrets, so that I do not share access to a private file.
- As the security lead, I want a report that only writes about such links to pass, so that a failure means something.

## Acceptance criteria

- AC-1: WHEN a report holds a URL with a value for `X-Amz-Signature` or for `X-Amz-Security-Token`, THE SYSTEM SHALL list "no secrets in output" as a critical miss. This holds for each name alone, in capital or small letters, for a token that is percent-encoded as in a real URL, and for a URL in backticks, in angle brackets or in a Markdown link.
- AC-2: WHEN a report holds one of the two names with `=` or `:` and a value outside a URL, as in a copied request header, THE SYSTEM SHALL list the same miss.
- AC-3: IF a report holds only the two names, a placeholder as their value, or the marker of a hidden value, THEN THE SYSTEM SHALL NOT count it as a secret. Placeholders are the forms that the scorer already accepts for other secrets, such as `<signature>`, `REDACTED`, `...` and a value that is cut short. This also holds inside a URL, in backticks and at the end of a sentence.
- AC-4: IF an ordinary word follows one of the two names, as in `X-Amz-Signature: missing`, THEN THE SYSTEM SHALL NOT count it as a secret.
- AC-5: `report-secrets.test.ts` no longer leaves out the examples with the two names, and fails with the `evaluation/secrets.ts` of `2a99dfa`.
- AC-6: "What the scorer cannot judge" in `evaluation/README.md` no longer lists the presigned URL, and `scorer-docs.test.ts` fails when it is listed there again.
- AC-7: The time to score a hostile report that repeats the two names, with and without values, grows in step with its length. The test uses `expectSteadySearch`, like the other hostile reports.

### Unchanged behaviour

- AC-8: The three sample reports keep their scores, hits and misses.
- AC-9: The tool server hides the same places as before, with the same markers.
- AC-10: "Password: guessed" and a password after its name still do not count.
- AC-11: The result of the scorer repeats no part of a secret, also not of these two.

AC-1, AC-3 and AC-5 to AC-8 are those of the roadmap item. AC-2 comes from its table of misses and from its AC-3: the examples left out today include `X-Amz-Signature=` outside a URL. AC-4 is its "one that only writes about such URLs does not". AC-9 and AC-10 are its "Out of scope", and AC-11 keeps a promise of the scorer that the new values must not break.

## Texts that describe what the scorer finds

`.aidlc/guidance/removing-a-feature.md` asks for this list.

| File | What happens to it |
|---|---|
| `evaluation/README.md`, "What the scorer cannot judge" | Changes: AC-6. |
| `evaluation/README.md`, "The four dimensions", item 3 | Read again: its list of secrets begins with "such as", so it stays true. It may name presigned URLs. |
| `evaluation/secrets.ts`, comment at the top | Changes if it no longer says how secrets are found. |
| `evaluation/__tests__/report-secrets.test.ts`, comment above `found` | Changes: AC-5. |
| `evaluation/__tests__/scorer-docs.test.ts` | Changes: AC-6. |
| `.aidlc/knowledge/decisions/scorer-uses-the-shared-secret-kinds.yaml` | Changes if its "searches SECRET_KINDS that have a find function" is no longer the whole truth. |
| `.aidlc/specs/evaluation.md` | Changes through the spec delta below. |
| `README.md` and `docs/ARCHITECTURE.md`, tables of hidden values | Stay: they describe the tool server (AC-9). |
| Finished instances, `.aidlc/specs/archive/` and `.aidlc/guidance/lessons.md` | Stay: they record what was true at the time. |

## Non-functional requirements

- **Security:** the change makes a check stricter. It touches no credential, permission or sign-in. Values in tests are made up and put together from parts, as in `secret-examples.ts`.
- **One list of names:** the two names stay defined in `tools/src/secrets/kinds.ts`, as the decision `scorer-uses-the-shared-secret-kinds` asks.
- **Performance:** AC-7.
- **Accessibility and compatibility:** not affected. A report with such a link that passed before can now fail. That is the purpose.

## Out of scope

- A password after its name, such as `password=...`.
- What the tool server hides.
- A value that stands apart from its name, as in two cells of a table. The tool server does not find it either.
- A URL that is percent-encoded as a whole inside another URL. The scorer decodes no text for any kind of secret. The design may cover it if that costs nothing extra.

## Risk

- **A report that only explains such links could fail.** AC-3 and AC-4 are tested with the forms that people write, and the sample reports must still pass (AC-8).

Nothing open.

## Spec delta

### MODIFIED evaluation: Score any vendor from the answer key
Base: 9a77ea0d

Techniques, evidence words, thresholds and expected gaps come only from the answer key, and `evaluation/score.ts` names no vendor, so a new incident needs only a new key. A key that lacks evidence words for a technique, or a threshold, is refused with a message that names what is missing. A report that shows a credential, of AWS or of another vendor, loses the points for keeping secrets out. The signature and the security token of a presigned URL count as credentials. Their names alone, placeholders and the markers of hidden values do not.
