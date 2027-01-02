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

## F10: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** evaluation/links.ts:47-57 and 86-92, as changed by e31adc7a
- **Issue:** Nothing new. Read `git diff main...HEAD` again in full (5580d798 to ee302984), and the fix alone with `git diff 5b148a98 e31adc7a`. The fix touches one trust boundary, the report as untrusted text. It adds only fixed alternatives and optional groups to the patterns: a plural on each relation, "anyone", "anybody", an optional " else", and "admin" and "administrator" before a name. No unbounded repeat and no nested repeat is added, `OTHER_PHRASE` is still anchored at the start of at most 160 characters, and each clause is read the same fixed number of times as before. The growth tests at 250,000 characters are in the passing run (`npm test` in two shards on b62912ef, both exit 0, 5,502 tests). Names and link words from the key still go through `anyWord`, which escapes them. The fix adds no dependency, credential, real name or real address; `npm audit` reports 0 vulnerabilities. `git diff --stat e31adc7a HEAD` names only `code-review.md.review.md`, so the check results on b62912ef stand for the code at HEAD.
- **Suggestion:** None.
- **Status:** open

## F11: The smaller rollback leaves one sentence of the README false [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20270102-more-ways-to-state-a-link/deployment-record.md, "Rollback"; evaluation/README.md:403-404
- **Issue:** Unconfirmed: traced by reading, not run; after the smaller rollback, `npm run build` and a call of `missingLinks` with the old key and the sentence below settles it. The record says that to take back only the wordings, one reverts `df5bcf0c` and deletes the test block, the import and the two rows "appears in AWS as" and "opened the port" of the README table. The fix e31adc7a added a sentence to the README prose that also rests on a new link word: "An account other than `imogen.tarrant` signed in to AWS as `wx20417`" counts as stated. It counts only through the link word "imogen.tarrant signed in to AWS as wx20417", which `df5bcf0c` added. With the 14 old link words the sentence holds none of them and is missing. The table test reads only rows, so the rehearsal in the scratch clone (tsc exit 0, 400 tests pass) could not see it. After the smaller rollback, the paragraph "Read a report that passed, too" names a sentence as stated that fails. The same sentence in the record's own "Known after the release" has the same dependence.
- **Suggestion:** Add to the rollback sentence that the example "An account other than …" in the README paragraph "Read a report that passed, too" goes as well, or is replaced by one with an old link word, such as "An account other than `imogen.tarrant` is `wx20417` in AWS", which by reading counts with both keys. No test can show this: it is a record, and the prose is not read by a test.
- **Status:** resolved (dce4e858) — the README example is now "An account other than `imogen.tarrant` is `wx20417` in AWS", which counts with the old key and the new one; both were run. No test can show the rollback: it is a record.

## F12: The fix widens `OTHER_PHRASE` with no test [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/links.ts:53-57, hunk of e31adc7a (`OTHER_PHRASE` built from `RELATION`)
- **Issue:** Unconfirmed: traced by reading, not run; the sentences below with the key `WIDE` in `evaluation/__tests__/links.test.ts` and `npm test` settle it. The hunk traces to F2, which named the two lists of relations. It is more than a tidy-up: `OTHER_PHRASE` now also knows "supervisor" and every plural, so "`mira.voss` and `qh3071` report to the same person's supervisor" and "… the same person's managers" go from stated to missing. That direction is right, but no test holds such a sentence. The two older tests of this branch, "qh3071 is mira.voss's colleague." and "qh3071 is mira.voss’s direct manager." (`links.test.ts:192-193`), no longer reach it: `otherPerson` blanks "mira.voss's colleague" first, and the clause returns false at `links.ts:105`. So the relation branch of `OTHER_PHRASE` can be removed and the tests still pass, by reading. `code-complete.md`, "Changed in review", says only that the relations are kept in one list.
- **Suggestion:** Add one sentence that only this branch decides, such as "mira.voss and qh3071 report to the same person's supervisors." with `toBe(true)`, citing `code-review F12`. Or mark this `accepted-risk`: the change only makes more sentences missing, and never makes one stated.
- **Status:** resolved (dce4e858) — three tests, which fail with the older `OTHER_PHRASE`.

## F13: The limit of table cells, which the README now states, has no test [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/README.md:404-405; deployment-record.md, "Known after the release"
- **Issue:** The fix for F3 was to name the limit: the README and the release plan now say that a row with "a colleague of `imogen.tarrant`" in one cell and "same person" in another counts as stated. By reading the code this is true: the row is cut at each `|`, the first cell returns false, and the cell " same person " holds no name, so its link word counts and nothing after it denies it. But the claim stands in prose, not in the table, and no test holds such a row. This is what F5 found for the sentence about the manager, which then got a row and a test. If the check is later applied to a whole row, as F3 suggested, two documents go wrong without a failing test. The other new limit is pinned well enough: "The same person used an account other than mira.voss in Fernhost: qh3071." must count (`links.test.ts`, "leaves a link stated in similar words").
- **Suggestion:** Add a test in `links.test.ts` with "| a colleague of mira.voss | qh3071 | same person |" and `toBe(false)`, with a comment that the README names this limit and citing `code-review F13`. Or mark this `accepted-risk`.
- **Status:** resolved (dce4e858) — a test holds the table row, and the sentence with "an account other than" too.

## F14: The resolved findings hold, and the accepted risk is fair [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** F2 to F6, against e31adc7a
- **Issue:** Each earlier status was checked against the commit it names.
  - **F2, resolved, holds.** The plural relations, "anyone", "anybody", "someone else" and "admin" are in `links.ts:47-51`. The test "is not that person, in other words" holds 36 sentences and cites `code-review F2`; the check results say that 29 of the new tests failed before the fix. By reading, the other 7 passed before too: the 4 with "the administrator", which the free word of `ROLE` already took, and 3 with "One of mira.voss's colleagues" that hold no link word unbroken. Three more sentences pin what must still count. The two kinds left open are named with a reason, and the reasons are true: "the same person used an account other than …" is tested as stated, and "A colleague of Ms. `imogen.tarrant` is `wx20417` in AWS" counted on main through the old link word "imogen.tarrant is wx20417". With the new link words the "Ms." form passes in more wordings than on main; the README says "not every one" without this example. The status text, with its count of four of six, agrees with the code.
  - **F3, accepted-risk, is fair.** It is minor, the row counted on main, and the README and the release plan name it. See F13 for the missing test of that claim.
  - **F4, resolved, holds.** The record no longer reverts `b9ecab4e`. The new steps were rehearsed in a scratch clone (tsc exit 0; `links.test.ts` and `wexcombe-incident.test.ts`, 400 tests, pass). No test can show a record, as the status says. See F11 for what the rehearsal could not see.
  - **F5, resolved, holds.** The sentence is a row of the README table, which the table test reads, and a test in `links.test.ts` citing `code-review F5`. It passed before the fix too, as the check results say, because the finding was a missing test and not wrong behaviour.
  - **F6, resolved, holds.** `git diff main...HEAD` shows `confidence: 0.95` unchanged from main. `metadata: {}` stays, with the reason in the status.

  The whole change was read again. Every hunk of e31adc7a traces to a finding: `links.ts` and the new tests to F2 and F5, the README to F2, F3 and F5, the two records to F2 to F5, the knowledge entry to F6. The claims of the records were checked against the code and hold, apart from F11: 15 link words were added to 14; the pull request text is the same in `code-complete.md` and `deployment-record.md`; "Changed in review" describes the fix and says that the design and the counts above it describe the code before; 5,462 tests plus the 40 new ones are the 5,502 of the check results. The README section was read line by line against `links.ts` and is true. One more limit of the same kind as the named ones was traced and is no worse than on main: a second mention of the name in the same clause, as in "`imogen.tarrant` was on leave, and a colleague of `imogen.tarrant` and `wx20417` are the same person", keeps the name in the clause, so "same person" counts. It counted on main, and the tests require its fair twin, "A colleague of mira.voss saw that mira.voss and qh3071 are the same person." The link words that hold a name are not open to this, because the blanked name breaks them.
- **Suggestion:** None.
- **Status:** open

## F15: No findings — project rules, re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing new. Checked again against `secure-defaults`, `accessibility` (the new row of the README table says "Missing" in words, and the header row is kept), `api-conventions` (no API is touched), `lessons-digest` (no entries) and `changing-or-removing-a-feature`: after the fix, the other texts that describe the check were read for the corrected statements. The knowledge entries `other-person-blanked-in-clause` and `required-link-check` stay true, `design.md` describes the patterns before the review and `code-complete.md` says so, and the pull request text names no pattern. There is no `.aidlc/context/constitution.md`. The decision register needs no entry: the fix adds no dependency, service or constraint, and ADR-0001 is not touched. The style guide holds in the fix: 2-space indentation, camelCase, constants as in the rest of `links.ts`. Neutrality holds: `links.ts` still names no vendor and no person.
- **Suggestion:** None.
- **Status:** open

## F16: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The fresh check results say that `aidlc compliance list` shows none, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
