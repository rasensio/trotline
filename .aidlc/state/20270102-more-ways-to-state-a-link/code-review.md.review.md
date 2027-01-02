---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** evaluation/links.ts, evaluation/answer-keys/wexcombe-incident.json
- **Issue:** Nothing to report. Read `git diff main...HEAD` (5580d798 to 5b148a98) in full. Two trust boundaries are touched. (1) The report, which is untrusted text: the new pattern of `otherPerson` (`evaluation/links.ts:82-88`) has only bounded repeats (`{1,30}`, `{1,20}`, optional groups), its lookbehind is bounded, and each clause is read a fixed number of times more (`replace` once, `test` twice per name), so the time stays in step with the length. Eleven new growth tests at 250,000 characters are in the passing `npm test` run (5b148a98, exit 0). (2) The answer key, which builds patterns: the names and the 15 new link words, with their brackets and equals signs, go through `anyWord`, which escapes them (`evaluation/techniques.ts:18-21`). No subprocess, query, file path, deserialization, authentication or secret is touched. The diff adds no credential, real name or real address, and no dependency; `npm audit` reports 0 vulnerabilities. A report that passes without stating the link is a correctness matter and is under the adversarial lens.
- **Suggestion:** None.
- **Status:** open

## F2: New link words let unlisted ways to name another person pass, which were missing on main [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/links.ts:47-50 (`RELATION`, `SOMEBODY_ELSE`, `ROLE`), with the link words of df5bcf0c
- **Issue:** Unconfirmed: traced by reading the patterns, not run; adding the sentences below to the AC-5 test in `evaluation/__tests__/wexcombe-incident.test.ts` and running `npm test` settles it. AC-5 says that a link word about another person, "named only by their relation to one of the two names", counts as missing. The tested sentences do. These close variants match nothing in `otherPerson`, hold no word of denial, and hold the new link word "imogen.tarrant signed in to AWS as wx20417" unbroken, so they count as stated. On main they were missing, because the key had no such word:
  - "One of the colleagues of `imogen.tarrant` signed in to AWS as `wx20417`." `RELATION of` needs the singular.
  - "Someone else than `imogen.tarrant` signed in to AWS as `wx20417`." and "Anyone other than …". `SOMEBODY_ELSE` needs "someone" or "somebody" directly before "other than", "than" or "besides".
  - "An account other than `imogen.tarrant` signed in to AWS as `wx20417`." Only person, user, employee and identity are accepted before "other than", although `ROLE` knows seven nouns.
  - "A colleague of the Okta admin `imogen.tarrant` signed in to AWS as `wx20417`." `ROLE` takes one free word and then a listed noun.
  - "A colleague of Ms. `imogen.tarrant` is `wx20417` in AWS." The full stop ends the sentence, and the rest is read alone.

  The same holds with "appears in AWS as", "maps to", "corresponds to" and "=". The design and the README name the list as incomplete, so this is the accepted risk in its nearest form, not a new kind. The relation words are also kept twice, in `RELATION` and in `OTHER_PHRASE` (`evaluation/links.ts:53`), and already differ by "supervisor".
- **Suggestion:** Take "other than", "besides", "apart from" and "except" before `ROLE` and a name as the signal, whatever noun stands before them. Allow "else" after "someone" and "somebody", add "anyone" and "anybody", and allow a plural "s" on each relation. Add a test for each. Or mark this `accepted-risk` and add one of these sentences to the README paragraph "Read a report that passed, too", so that the limit is shown with a sentence that passes.
- **Status:** resolved (e31adc7a) — four of the six kinds of sentence. "An account other than" still counts, because "the same person used an account other than …" can be a fair statement; the title "Ms." ends a sentence as on main. The README and the release plan name the limit.

## F3: In a table row, another person in one cell and a link word in another cell count as stated [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/links.ts:94-101 (`isStated`, the check per clause)
- **Issue:** Unconfirmed: traced by reading, not run; a test with the row below and `npm test` settles it. `SENTENCE_END` cuts a row at each `|`, and the new check looks at one part at a time. For "| a colleague of `imogen.tarrant` | `wx20417` | same person |", the first cell loses its name and states nothing, but the cell " same person " holds no name, so the check does not apply, and the link word counts. The row is stated. "| `mira.voss` | `qh3071` | same person | High |" must pass in the same way (`links.test.ts:36`), so the cause is the design's choice of one clause (decision 3). This row counted on main too, so nothing got worse. AC-5 speaks of a sentence, so the criterion as written is met, but the README says that link words do not count when "the same clause … is about another person", and a reader will not take a table row for several clauses.
- **Suggestion:** For a row, apply the check to the whole row: when any cell names one of the two only by a relation and no cell holds that name alone, the row states nothing. Add the row above as a test. Or mark this `accepted-risk` and add the row to the README table as a sentence that counts, under "Read a report that passed, too".
- **Status:** accepted-risk — it counted on main too, and the check of one clause is the design's decision 3. The README and the release plan name it since e31adc7a.

## F4: The partial rollback in the deployment record names a revert that will not apply cleanly [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20270102-more-ways-to-state-a-link/deployment-record.md, "Rollback"
- **Issue:** Unconfirmed: not run, and the record itself says the revert was not rehearsed; `git revert --no-commit df5bcf0c b9ecab4e` on a scratch branch settles it. The record says: "To take back only the wordings, revert `df5bcf0c` and `b9ecab4e` together with the new rows in `evaluation/README.md`". A later commit, c13f3daf, added five comment lines inside the block that b9ecab4e added to `evaluation/__tests__/wexcombe-incident.test.ts` (`git diff c13f3daf~1 c13f3daf` shows them at the tests for AC-1 to AC-4 and AC-6). A revert of b9ecab4e has to delete lines that were changed since, so git reports a conflict. c13f3daf cannot be reverted whole instead, because it also holds the state of the testing phase. The rest of the claim holds by reading: the two new "Stated" rows must go because the table test reads them, and the "A colleague of" row stays right with the old key.
- **Suggestion:** Correct the sentence: the revert of b9ecab4e conflicts in `wexcombe-incident.test.ts`, and is resolved by deleting the whole block `describe("the ways to state the link", …)` and the import of `expectSteadySearch`. Or rehearse it once on a scratch branch and write down what was done. No test can show this: it is a record, and the check needs the history.
- **Status:** resolved (e31adc7a) — no test can show it: it is a record. The new steps were tried in a copy of the branch, where the build and both test files passed.

## F5: The one cost that the README and the pull request text name has no test [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/README.md:396-398; deployment-record.md and code-complete.md, "Text for the pull request"
- **Issue:** The README, the pull request text and unattended stop 6 all say that "The manager of `imogen.tarrant` confirmed that she and `wx20417` are the same person" now counts as missing. By reading the code this is true: "manager of imogen.tarrant" is blanked, the name is gone from the clause, and `isStated` returns false at `links.ts:101`. But no test holds this sentence or any sentence with a pronoun. The nearest tests repeat the name ("mira.voss's manager confirmed that mira.voss and qh3071 …", `links.test.ts:244`) and must count. The README table test reads only rows that begin with a quotation mark, so this prose is unchecked. If the check is later narrowed, as stop 6 offers ("apply the check only to link words that begin with a name"), three documents go wrong without a failing test.
- **Suggestion:** Add the sentence to the README table as "Missing: the first name stands only in 'the manager of'", where the existing test checks it against the scorer, or add it to the AC-5 tests in `wexcombe-incident.test.ts` with `toBe(true)`.
- **Status:** resolved (e31adc7a) — the sentence is a row of the README table, which a test checks, and a test in links.test.ts.

## F6: A hunk in the knowledge entry traces to no task [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/knowledge/modules/required-link-check.yaml, hunk at lines 3-15 (`confidence`, `metadata`)
- **Issue:** T4 asks to correct this entry, and the new description traces to it. The same hunk raises `confidence` from 0.95 to 1 and adds `metadata: {}`. No task, criterion or design section asks for either. They may come from `aidlc knowledge update`, but no record says so. A confidence of 1 also claims more than the description supports: it says the file "holds only" words of denial and doubt and words for another person, while `links.ts` also holds the words of `OTHER_PHRASE` ("agent", "provider", "role") and of `PROVEN`. Every other hunk of the change traces: `links.ts` and `links.test.ts` to T1, the key to T2, `wexcombe-incident.test.ts` to T3 (its five comments from c13f3daf name criteria for the testing gate), `README.md` to T4, the records to T5 and the phases, and the two new decision entries to the design, "Decisions".
- **Suggestion:** Set `confidence` back to 0.95 and drop `metadata: {}`, or add one line to `code-complete.md` saying that the command wrote both. No test can show this: it changes no behaviour.
- **Status:** resolved (e31adc7a) — no test can show it: it changes no behaviour. The confidence is 0.95 again. `aidlc knowledge update` writes `metadata: {}`, so that line stays.

## F7: The finding in test-results.md is judged: a doubt after the action does not need a change [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** .aidlc/state/20270102-more-ways-to-state-a-link/test-results.md, "Finding"
- **Issue:** `test-results.md` leaves it to the review whether "`imogen.tarrant` (`wx20417` in AWS) opened the port (unverified)" may count as stated. It may. The doubt stands on the action, the requirements put "a doubt about something else in the same sentence" out of scope, and a doubt directly after the bracket is still caught by `DENIED_AFTER` ("… (`wx20417` in AWS) is unconfirmed", "… cannot be confirmed"). The deployment record lists it under "Known after the release". The other claims of the records were checked against the diff and hold: 15 link words added and the 14 old ones first and in order; df5bcf0c changes only the key and says what was wrong; the test files have added lines only; 5 keys and 7 samples exist for "35 of 35"; 73 new tests in `links.test.ts` fail with the old scorer (72 sentences less the 4 with "different", plus 5); 25 tests fail with the old key (10, 5 and 9, and the README table); the workflow is named "Build and test"; 5,462 tests in 129 files match the check results on 5b148a98. The README section was checked line by line against `links.ts` and is true, apart from what F3 and F5 say. Every criterion AC-1 to AC-12 has its test or its recorded check.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing to report. Checked against: `secure-defaults`, `accessibility` (the README table keeps its header row and says "Stated" or "Missing" in words), `api-conventions` (no API is touched), `lessons-digest` (no entries), and `changing-or-removing-a-feature` (the requirements list the files that describe the check; `evaluation/README.md`, `.aidlc/specs/evaluation.md`, the bundle README and the knowledge entries `required-link-check` and `doubted-link-counts-as-missing` were read and stay true; `docs/ARCHITECTURE.md` does not list wordings in the part read). There is no `.aidlc/context/constitution.md`. The decision register needs no entry: no dependency, service or stated constraint changes, and ADR-0001 is not touched. The style guide holds: 2-space indentation, camelCase, constants as in the rest of `links.ts`. Neutrality holds: `links.ts` names no real vendor or person, and its comments use the invented names of the tests.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The check results say that `aidlc compliance list` shows none, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
