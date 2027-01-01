# Requirements: hide a secret whose name has Markdown around it

Source: `roadmap-item.md`.

The tool server replaces a secret with a **marker**, such as `[hidden: password or secret]`, before text goes to the AI. It finds many secrets by the **name** in front of the value. The names are the `fields` of `SECRET_KINDS` in `tools/src/secrets/kinds.ts`, such as `password`. **Bold** is a name between `**` or between `__`, the two ways Markdown writes it. `V` below stands for a made-up value.

## What happens today

Read on `main` at `2021d83`, and tried with made-up values in a build of it, with `hideInText` and with `hideInJson` for a text in a field. Both gave the same result for every form:

- **The item's table is right.** `**name:** V`, `**name**: V`, `` `name`: V `` and `` `name`= V `` are not hidden for 7 of the 9 names in `fields`. `X-Amz-Security-Token` is one of the 7, now tried with `hideInJson` too.
- **The cause is right.** `BEFORE_VALUE` (`tools/src/secrets/hide.ts:67`) allows only quotes and blanks between a name and `=` or `:`, and after it only blanks.
- **Two names are hidden in these forms,** because `kinds.ts` also has a `find` function for the AWS secret key and the AWS session token. It needs a value of at least 40 characters. Shorter values are not found that way.
- **Three forms that the table does not list are missed too:** `` `name:` V ``, a name in bold and in backticks together, such as `` **`name`:** V ``, and `__name:__ V`. In the first and the last, the marker replaces the closing signs and the value stays readable: `` `password:` V `` becomes `` `password:[hidden: password or secret] V ``.
- **These are hidden already:** `__name__: V`, `**name=**V`, and `**name: V**` or `` `name: V` ``, where the signs are around name and value together.
- **Asterisks can also be a masked value.** `password=**** user=bob` and `password=** next` stay as they are today. A search that skips every asterisk after `=` would hide `user=bob` and `next`.
- **The near matches are in two places.** The texts that must stay readable are `HARMLESS` in `tools/src/__tests__/secret-examples.ts`, which `hide-text.test.ts` and `hide-json.test.ts` use. The list `NEAR` in `hide-text.test.ts` is for the time of a search.

## User stories

- As an analyst, I want a password in a ticket or a description to be hidden also when its name is in bold or written as code, so that it does not reach the model provider.
- As an analyst, I want text that holds no secret to stay readable, so that I do not lose evidence.

## Acceptance criteria

- AC-1: WHEN a text holds a name from `fields` in one of the forms `**name:** V`, `**name**: V`, `` `name`: V `` or `` `name`= V ``, THE SYSTEM SHALL replace the value with the marker that it uses after the plain name. This holds for every name in `fields`, for a value shorter than 40 characters, in plain text and in the text of a field of a JSON record. The test takes the names from `SECRET_KINDS`, so that a new name is covered too.
- AC-2: WHEN the name is in bold or in backticks in another way, THE SYSTEM SHALL hide the value in the same way. These ways are: `=` in place of `:`, the `=` or `:` before or after the closing signs, no blank before the value, `__` in place of `**`, and bold and backticks together.
- AC-3: WHEN the name is the last word of a phrase in bold or in backticks, as in `**Admin password:** V`, THE SYSTEM SHALL hide the value.
- AC-4: WHEN the value after such a name is in quotes or in backticks, THE SYSTEM SHALL hide all of it, also when a value in quotes has several words.
- AC-5: WHEN one of the forms of AC-1 is written with JSON escapes or percent-encoding, THE SYSTEM SHALL hide the value as it does for a plain name.
- AC-6: The time to search one million characters that repeat a name with these signs, or the signs alone, grows in step with the length. The test uses `expectSteadySearch`, for plain text and for JSON.

### Unchanged behaviour

- AC-7: Every example in `EXAMPLES` is hidden with the same marker, and every text in `HARMLESS` stays as it is, in plain text and in JSON.
- AC-8: IF a masked value of asterisks follows a name, THEN THE SYSTEM SHALL leave it and the words after it as they are. This holds for `password=**** user=bob`, `password: **** next` and `password=** next`.
- AC-9: IF a value that is no secret follows a name in bold or in backticks, THEN THE SYSTEM SHALL leave it as it is. Such values are those that stay after a plain name: `null`, a marker, `****` and an ARN.
- AC-10: IF a name in bold or in backticks has no `=` or `:`, as in "the **password** policy" or a cell of a table, THEN THE SYSTEM SHALL leave the text as it is.
- AC-11: The files in `evaluation/reference-results/` do not change, and the test that compares them passes.
- AC-12: The scorer gives the same answer as before for a report with a password after its name, in bold or not: it does not count.

AC-1 and AC-5 are AC-1 of the roadmap item. AC-2 to AC-4 follow from its "What success looks like": "also hidden when the name is in bold or in backticks". AC-6 is its AC-4, AC-7 to AC-10 are its AC-2, AC-11 is its AC-3, and AC-12 is from its "Out of scope".

## Texts that describe what is hidden

`.aidlc/guidance/removing-a-feature.md` asks for this list.

| File | What happens to it |
|---|---|
| `README.md`, "Hidden secrets" | Stays. It says that the value of such a name is hidden, which becomes true for these forms. |
| `docs/ARCHITECTURE.md`, "Hiding secrets" | Changes. The sentence "Names count in any letter case, with or without `_`, `-` and dots" also names bold and backticks. The table stays. |
| `tools/src/secrets/hide.ts` and `kinds.ts`, comments | Change where they say what may stand between a name and its value. |
| `.aidlc/knowledge/modules/hidden-secrets.yaml` | Stays: it names no form. |
| `.aidlc/specs/evidence-access.md` | Changes through the spec delta below. |
| `workflow/system-prompt.md`, `adapters/claude-code/prompt.md` (built from it), `docs/workflow-safeguards.md`, `docs/ocsf-aws-mapping.md`, `workflow/README.md`, `adapters/claude-code/README.md` and the descriptions in `tools/src/tools.ts` | Stay: they speak of known kinds of secret and name no form. Added in review (code-review F7). |
| `docs/product/` | Stays: `prd.md` and `architecture.html` name no form, and `manual.html` does not speak of secrets. Added in review. |
| `evaluation/secrets.ts` and `evaluation/README.md` | Stay: they describe the scorer (AC-12). |
| Finished instances, `.aidlc/specs/archive/` and `.aidlc/guidance/lessons.md` | Stay: they record what was true at the time. |

## Non-functional requirements

- **Security:** the change makes a protection stricter. It touches no credential, permission or sign-in. Values in tests are made up and put together from parts, as in `secret-examples.ts`. The review phase checks the change for security before it is released.
- **Performance:** AC-6. Log text is untrusted, so each new repeat in a pattern has a limit.
- **Accessibility and compatibility:** not affected. An answer can hold more markers than before, and `hiddenSecrets` counts them.

## Out of scope

- New kinds of secret and new names.
- What the scorer counts.
- An option without `=` or `:`, such as `` `--password` V ``. The item covers names with `=` or `:`, and "use `--password` to sign in" would lose a word.
- A name and a value in two cells of a table.
- The name of a JSON field that itself holds Markdown, such as `{"**password**": "V"}`.
- Italic, such as `*name:* V`, and other Markdown or HTML. The design may cover italic if that costs nothing extra.

## Risk

- **Words that are no secret can be hidden.** `**Password:** guessed` will lose "guessed", as `Password: guessed` does today. In the same way, "set `password=` in the file" will lose "in", where it loses the closing backtick today. This is the price of the same rule for both. AC-7 to AC-10 test the limits.

Nothing open.

## Spec delta

### MODIFIED evidence-access: Hide known secrets in every tool result
Base: 4884f3af

Every tool result, including original records and errors, has known kinds of secret replaced by a marker that names the kind: AWS secret keys and session tokens, signatures of presigned URLs, private keys, bearer tokens and basic sign-ins, passwords in URLs, named passwords and secrets, and GitHub and Slack tokens. A secret that is found by the name before `=` or `:` is also found when that name is in bold or in backticks, as in Markdown. A separate field counts what was hidden, and is left out when nothing was. Access key IDs, user names and addresses are kept, because they are evidence. Secrets of other formats are not found. The evidence files are not changed, and filters read the original values.
