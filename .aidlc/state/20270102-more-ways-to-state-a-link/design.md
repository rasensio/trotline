# Design: accept more ways to say that two names are one person

## Overview

Two small changes, and the tests and text for them:

1. **The key** gets 15 more link words, one for each new form (one form has two, for two kinds of apostrophe).
2. **The scorer** stops taking a sentence about another person, such as "A colleague of `imogen.tarrant` is `wx20417` in AWS", for the link.

The format of the key, the scores and the command stay the same. No service, store, data flow or boundary changes, so there is no architecture diagram.

The design was tried in a copy of the repository outside this worktree, which is not committed. "In the trial" below means that copy.

## Existing code this builds on

Each name was checked in the source on this branch.

| Code | What it does today | Change |
|---|---|---|
| `evaluation/answer-keys/wexcombe-incident.json`, `requiredLinks[0].linkWords` | 14 link words | 15 more at the end |
| `evaluation/links.ts`, `isStated` and `missingLinks` | find a link word in a clause that nothing denies or doubts | leave out a person who is named only by a relation |
| `evaluation/links.ts`, `OTHER_PHRASE` | refuses a link word that "'s colleague" or "agent" follows | none |
| `evaluation/techniques.ts`, `anyWord` | turns words into one pattern, with every sign escaped | none, used once more |
| `evaluation/passages.ts`, `passageTextsOf` | splits the report and takes the backticks out | none |
| `evaluation/__tests__/links.test.ts` | tests with invented vendors, and the time for hostile reports | more sentences and texts |
| `evaluation/__tests__/wexcombe-incident.test.ts` | tests with the real key, the samples and the README table | more sentences |
| `evaluation/README.md`, "A key that requires a link" | the table and the limits | more rows, and the limits corrected |

No new file is needed.

## The link words (AC-1, AC-2, AC-6, AC-11)

These are added after "AWS identity of imogen.tarrant", in this order:

| Link word | Form |
|---|---|
| `same individual` | both are the same individual |
| `imogen.tarrant (wx20417 in AWS)` | name in brackets |
| `wx20417 (imogen.tarrant in Okta)` | the other way round |
| `wx20417 (imogen.tarrant's AWS session)` | with `'` |
| `wx20417 (imogen.tarrant’s AWS session)` | with `’` |
| `imogen.tarrant appears in AWS as wx20417` | appears as |
| `wx20417 appears in Okta as imogen.tarrant` | the other way round |
| `imogen.tarrant signed in to AWS as wx20417` | signed in as |
| `imogen.tarrant maps to the AWS session wx20417` | maps to |
| `wx20417 maps to the Okta user imogen.tarrant` | the other way round |
| `wx20417 corresponds to imogen.tarrant` | corresponds to |
| `imogen.tarrant corresponds to wx20417` | the other way round |
| `imogen.tarrant = wx20417` | equals |
| `wx20417 = imogen.tarrant` | the other way round |
| `AWS principal of imogen.tarrant` | principal of |

- **All but two hold both names.** So "signed in to AWS as" alone states nothing, and a sentence about `callum.reyes` cannot match. `same individual` and `AWS principal of imogen.tarrant` follow the words that the key has already, such as `same person` and `AWS identity of imogen.tarrant`.
- **The closing bracket is a part of the word.** So "(`wx20417` in AWS, unconfirmed)" and "(`wx20417` in AWS?)" do not match at all. Without it, "`wx20417` (`imogen.tarrant` in Okta is a colleague)" counted as stated in the trial.
- Nothing else in the key changes.

## A person named only by a relation (AC-5)

`evaluation/links.ts` gets one function and one more check in `isStated`:

```ts
/** Finds somebody who is named only by their relation to one of these names. */
function otherPerson(names: string[]): RegExp;

function isStated(passage: string, linkWords: RegExp, names: RegExp[], other: RegExp): boolean;
```

`otherPerson` finds these, in any letter case:

- **a relation before the name:** "colleague of", "co-worker of", "teammate of", "manager of", "supervisor of", "boss of", "assistant of", "deputy of", "successor of", "predecessor of"
- **somebody else before the name:** "someone", "somebody", or "a", "an", "another" or "different" with "person", "user", "employee" or "identity"; then "other than", "than" or "besides"
- **a relation after the name:** "`imogen.tarrant`'s colleague", with the same relations and at most one word between

Before the name there can be a role, such as "the user" or "the Okta user". The pattern takes any one word there, so it names no vendor.

In each clause, `isStated` then does this:

1. It replaces what `otherPerson` finds with blanks of the same length, so that every place stays right.
2. When one of the two names stood in the clause and is now gone, the clause is about somebody else. It states no link.
3. Otherwise it goes on as today, with the blanked text.

So "A colleague of `imogen.tarrant` and `wx20417` are the same person" is missing too, while "`wx20417` is `imogen.tarrant` in Okta, and a colleague of `imogen.tarrant` is `callum.reyes`" is stated. The check looks at one clause and not at the passage. Otherwise "The manager of `imogen.tarrant` confirmed the travel. `wx20417` began 3 seconds later, so both are the same person" would stop counting, which it does today.

The comment at the top of the file says that its words only deny or doubt. It gets the words about another person added.

**One cost:** "The manager of `imogen.tarrant` confirmed that she and `wx20417` are the same person" counts today and will be missing, when nothing else in the report states the link. The README says so.

## Denied and doubted forms (AC-3, AC-4)

`evaluation/links.ts` needs no new word of denial or doubt. In the trial, 41 sentences that deny, doubt or ask the new forms all counted as missing. Three things make this work:

- The words with both names match only when nothing stands between: "does not appear in AWS as", "(not `wx20417` in AWS)" and "≠" do not match.
- Words before the link word, such as "It is unclear whether", are found by `DENIED`.
- Words after it, such as "(unconfirmed)" and "| no |", are found by `DENIED_AFTER`, and a question mark by `QUESTION`.

## Data flow

Report → passages without Markdown → sentences → clauses → **people named by a relation are blanked** → link words of the key are searched → denied or doubted ones are left out → `missingLinks` → pass or fail. Only the step in bold is new.

## Tests

- **`links.test.ts`**, with the invented vendors: the sentences of AC-5 and of the other relations, each before several link words; the sentences that must still count beside such a relation; and hostile texts for the new pattern: many relations without a name, many names with "'s", and many whole relations (AC-5, AC-12).
- **`wexcombe-incident.test.ts`**, with the real key:
  - each of the 12 and the 5 sentences alone is stated (AC-1, AC-2)
  - at least one denial and one doubt of each of the 14 new forms is missing (AC-3, AC-4)
  - the six sentences of AC-5 are missing
  - the good report with only one of the nine sentences passes with 100 (AC-6)
  - hostile texts with the new link words of the key (AC-12)
- **The existing tests stay as they are** (AC-9). `git diff` on both files must show added lines only, apart from an import. They hold the results of the samples too (AC-10).
- **The key** (AC-7, AC-11): `git show --stat` of its commit names one file, and a comparison of the two versions as JSON without `linkWords` shows no difference. This is done once by hand and written into `code-complete.md`, because a test would need the history.

In the trial, the whole of both existing test files passed with both changes, and so did the sentences above. With only the key changed, all 33 sentences about another person that the change is for counted as stated.

## Text (AC-8)

`evaluation/README.md`, "A key that requires a link":

- New rows in the table: "`imogen.tarrant` appears in AWS as `wx20417`" and "`wx20417` (`imogen.tarrant` in Okta) opened the port" as "Stated", and "A colleague of `imogen.tarrant` is `wx20417` in AWS" as "Missing: this is about another person". The existing test reads each row that begins with a quotation mark.
- "It also cannot tell whom the link words are about" is no longer true as it stands. It becomes: the scorer knows a few ways to speak of another person, such as "a colleague of", and not every one. The sentence about two other names stays, because it stays true.
- The paragraph "Read the report before you trust this failure" keeps its advice and names the cost above.

Step 6 of "Adding a scenario", on choosing link words, gets one sentence: write a word with both names where you can, in both directions.

`.aidlc/knowledge/modules/required-link-check.yaml` says that the file holds only words of denial and doubt. The implementation corrects it with `aidlc knowledge update`.

Read in full, and still true: `.aidlc/specs/evaluation.md` and `docs/ARCHITECTURE.md`. The second does not mention the check. The decisions `doubted-link-counts-as-missing` and `required-link-beside-the-scores` stay true as well.

## Decisions

1. **The new words name both people, and are not general phrases.** Alternative: general words such as "appears in AWS as". They are shorter, but a sentence about somebody else in the same passage would match, and the list would still not be complete.
2. **The scorer leaves out people named by a relation, and the key does not.** Alternative: take the words that begin with a name out of the key. That would fail fair sentences that pass today and break AC-1. Alternative: look only at what stands right before a link word. That is a little simpler, but "A colleague of `imogen.tarrant` and `wx20417` are the same person" would still pass, against AC-5.
3. **The check looks at one clause.** Alternative: the whole passage. It would fail reports that pass today for a remark in another sentence.
4. **Only the forms of AC-1 and AC-2 are added.** "`imogen.tarrant` (`wx20417`)" and "maps to `wx20417`" without "the AWS session" are other wordings, which the requirements leave out of scope.
5. **One commit for the key.** All new words correct one mistake: normal wordings were missing. The commit says so and lists the forms.

None of these binds the whole project, so the decision register gets no entry. `ADR-0001` is not touched. Decisions 1 to 3 are in the knowledge graph as `link-words-name-both-people` and `other-person-blanked-in-clause`.

## Non-functional requirements

- **Security:** the report is untrusted. Every repeat in the new pattern has a fixed limit, the names of the key are escaped by `anyWord`, and each clause is read a fixed number of times. In the trial, nine hostile texts of 250,000 characters grew in step with their length. No sign-in, credential, stored data, outside service or infrastructure is involved, so no security confirmation is needed.
- **Neutrality:** `evaluation/links.ts` names no vendor and no person. Its comments use "Quillbase", as the tests do.
- **Accessibility:** the table keeps its header row, and each result is a word.
- **Compatibility:** `AnswerKey`, `RequiredLink` and the exported `missingLinks` keep their types.

## Risks

- **A way to speak of another person that the list does not have.** "A person who works with `imogen.tarrant` is `wx20417` in AWS" still counts. The README says that the list is not complete, and keeps telling people to read a report that passed.
- **A fair report fails for a remark about a manager.** Only when the same clause holds the link and names her in no other way. The README names it.
- **A word with a fixed order misses small changes**, such as "signed in to the AWS account as". This is out of scope, and a failed run names the missing link.

## Acceptance criteria

| Criterion | Where |
|---|---|
| AC-1, AC-2 | The link words |
| AC-3, AC-4 | Denied and doubted forms |
| AC-5 | A person named only by a relation |
| AC-6 | The link words; Tests |
| AC-7 | Decision 5; Tests; T2 and T5 in `tasks.md` |
| AC-8 | Text |
| AC-9, AC-10 | Tests |
| AC-11 | The link words; Tests |
| AC-12 | Non-functional requirements; Tests |

## Open decisions

Nothing open
