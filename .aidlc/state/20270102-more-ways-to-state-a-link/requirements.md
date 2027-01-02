# Requirements: accept more ways to say that two names are one person

Source: `roadmap-item.md`.

In the practice incident `wexcombe-incident`, one person is `imogen.tarrant` in Okta and `wx20417` in AWS. A report passes only if it says so. The scorer knows 14 wordings for this, and many normal ones are not among them, so a good report can fail for its choice of words. This change adds the normal wordings, and keeps denied, doubted and missing links failing.

## What happens today

Checked in this branch at `5580d798`, the same as `main`, by building it and giving each sentence to `missingLinks` with the real answer key.

- **Confirmed:** the key has 14 link words (`evaluation/answer-keys/wexcombe-incident.json:55`).
- **Confirmed:** of the twelve sentences in the roadmap item, three count as stated and nine as missing, exactly as its table says.
- **Confirmed:** the words that state a link come only from the key. `evaluation/links.ts:14` and `:34` hold only words that deny or doubt it.
- **Confirmed:** no other answer key requires a link, and the repository holds no result of an agent on this incident. No published score changes.

Two things that the item does not say were found in the same way:

- **The same wordings fail the other way round.** With trial link words for the nine sentences, all twelve passed, but "`wx20417` appears in Okta as `imogen.tarrant`" and "`wx20417` = `imogen.tarrant`" were still missing.
- **A sentence about another person counts as the link.** "Someone other than `imogen.tarrant` is `wx20417` in AWS" and "A colleague of `imogen.tarrant` is `wx20417` in AWS" count as stated, because the link words begin with the name. The key already has that form, so this happens today. Each new form that begins with a name would add another such case. `OTHER_PHRASE` (`evaluation/links.ts:46`) finds "`imogen.tarrant`'s colleague", but not "a colleague of `imogen.tarrant`".

Of 31 trial sentences that deny or doubt the new forms, all 31 failed as they should. The trial is not committed.

## User stories

- As a security lead who reads the results, I want a failed run to mean that the agent missed the link, so that I can trust the result.
- As a maintainer who reads a failed run, I want normal wordings to count, so that I do not have to check each failure by hand.
- As a security lead, I want a report that denies or doubts the link to fail still, so that a pass keeps its meaning.

## Acceptance criteria

The sentences below are the ones to test. Each name stands in backticks in the report, as in the roadmap item.

- AC-1: WHEN a report holds any one of the twelve sentences of the table in `roadmap-item.md`, and no other statement of the link, THE SYSTEM SHALL count the link as stated. None of the twelve is left out as an exception. A test holds each.
- AC-2: WHEN a report holds one of these sentences, which say the same the other way round, and no other statement of the link, THE SYSTEM SHALL count the link as stated. A test holds each:
  - "`wx20417` (`imogen.tarrant` in Okta) opened the port."
  - "`wx20417` appears in Okta as `imogen.tarrant`."
  - "The AWS session `wx20417` maps to the Okta user `imogen.tarrant`."
  - "`imogen.tarrant` corresponds to `wx20417`."
  - "`wx20417` = `imogen.tarrant`"
- AC-3: IF a report denies one of the forms that AC-1 and AC-2 add, THEN THE SYSTEM SHALL count the link as missing. A test holds at least one denial of each form, such as "does not appear in AWS as", "(not `wx20417` in AWS)" and "`imogen.tarrant` ≠ `wx20417`".
- AC-4: IF a report doubts one of the forms that AC-1 and AC-2 add, or asks it as a question, THEN THE SYSTEM SHALL count the link as missing. A test holds at least one doubt of each form, such as "may appear in AWS as", "(possibly `wx20417` in AWS)" and "`imogen.tarrant` = `wx20417` (unconfirmed)".
- AC-5: IF a sentence says a link word about another person, named only by their relation to one of the two names, THEN THE SYSTEM SHALL count the link as missing. A test holds "Someone other than `imogen.tarrant`" and "A colleague of `imogen.tarrant`", each before "is `wx20417` in AWS", "signed in to AWS as `wx20417`" and "appears in AWS as `wx20417`".
- AC-6: WHEN the good sample report of `wexcombe-incident` states the link only with one of the nine sentences that are missing today, THE SYSTEM SHALL pass it. A test holds each of the nine.
- AC-7: Each change to `evaluation/answer-keys/wexcombe-incident.json` is a commit of its own, which changes no other file and says what was wrong. The text for the pull request in the release plan lists each one, and says to use a merge commit and not a squash, so that these commits stay visible.
- AC-8: The section "A key that requires a link" of `evaluation/README.md` shows at least two of the new forms as stated and one sentence of AC-5 as missing, in its table, which a test already checks against the scorer. The section still tells people to read the report before they trust a failure or a pass.

### Unchanged behaviour

- AC-9: Each sentence that must fail today in `evaluation/__tests__/links.test.ts` and `evaluation/__tests__/wexcombe-incident.test.ts` still fails, and each that must pass still passes. No existing test sentence is changed or removed.
- AC-10: Each sample report in `evaluation/samples/` keeps its result: the same pass or fail, the same scores and the same missing links.
- AC-11: The names, the facts and the thresholds in the key stay the same. Only `linkWords` changes.
- AC-12: The time to check a hostile report still grows in step with its length, also with the new link words and any new pattern.

## Non-functional requirements

- **Security:** a report is untrusted text. AC-12 covers patterns that a hostile report could make slow. No credentials, real names or real addresses are added.
- **Neutrality:** words that state a link stay in the key. `evaluation/links.ts` names no vendor and no person.
- **Compatibility:** the format of an answer key does not change.
- **Accessibility:** the table in the README keeps its header row, and says "Stated" or "Missing" in words.

## Files that describe this

`evaluation/README.md` describes the check and is changed (AC-8). `.aidlc/specs/evaluation.md`, "Require a link between two identities", and `docs/ARCHITECTURE.md` do not list wordings. The design reads both in full, with the entries in `.aidlc/knowledge/` for this check, and confirms that they stay true.

## Out of scope

- Judging whether the reason for the link is right, which is `20261227-reasoning-review`.
- Running an agent on the incident.
- Asking for the link in a fixed place of the report, such as a table of accounts. The item names it as a question under "Challenge". It would change the report format and the agent's prompt.
- The hedges that were accepted before: "We believe that …", "most likely" after the link, and a doubt about something else in the same sentence (`20261227-cross-source-incident`, code review F20).
- Every other wording. A list of words never holds them all, and the README says so.

No `## Spec delta` section: the spec says that a report must state the link and that the words come from the key. Both stay true.

## Risks

- **Loose words could let a report without the link pass.** AC-3 to AC-5 and AC-9 test this for each form. The sample report without the link must still fail (AC-10).
- **The words were chosen by the same kind of model that the incident tests.** No real report on this incident exists, so nobody knows which wordings agents use. The README keeps telling people to read a failed report.
- **The key changes after the evidence exists.** AC-7 keeps each change visible, and AC-11 limits it to wording.

## Open decisions

Nothing open
