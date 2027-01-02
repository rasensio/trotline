---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** evaluation/links.ts, evaluation/answer-key.ts, evaluation/score.ts, evaluation/generate-wexcombe-incident.mjs, evidence/wexcombe-incident/
- **Issue:** Checked the trust boundaries the diff touches. (1) The report is untrusted text: `missingLinks` reads each passage a fixed number of times. Every lookbehind and repeat in `DENIED`, `DENIED_AFTER`, `SENTENCE_END`, `CLAUSE_END`, `QUESTION` and `NO_DENIAL` is bounded, `DENIED_AFTER` is anchored and runs on a slice of 160 characters, and `links.test.ts` measures growth on eleven hostile texts (`npm test`, commit 1dc7c17, exit 0). I found no input that makes it slow. (2) The key is trusted and validated: names and link words are escaped before they enter a pattern, and the printed failure holds only text of the key. (3) The generator writes three fixed file names into the folder given by `--out`, imports only four `node:` modules, and the test starts it with `execFileSync` and no shell. (4) The evidence: the attacker's and the sampled records hold only documentation addresses, `.example` domains, the placeholder account `222233334444` and `ASIAEXAMPLE…`/`AROAEXAMPLE…` IDs; no secret and no instruction text. No new dependency (`npm audit`: 0 vulnerabilities), authentication, query, path from untrusted input, or deserialization beyond `JSON.parse` of the key.
- **Suggestion:** None.
- **Status:** open

## F2: A report that denies or only guesses the link can pass [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** evaluation/links.ts:14-20 (`DENIALS`), evaluation/links.ts:42 (`CLAUSE_END`)
- **Issue:** Traced by reading the patterns; not run. AC-13 and AC-17 ask that a report which does not say the two names are one person fails, and decision 2 says a doubted link counts as missing. Two holes remain, of the same kind that b541db6 fixed as a bug. (a) `CLAUSE_END` cuts at "however", "though", "although" and "but", and the denial is searched only in the clause that holds the link words. In "`imogen.tarrant` and `wx20417` are not, however, the same person." the "not" is left in the first clause, the second clause is ", the same person." with no denial, and the link counts as stated. "It is not true, though, that … are the same person" passes the same way. (b) Common words of denial and doubt before the link words are not in `DENIALS`: "We ruled out that … are the same person" ("ruled out" is only in `DENIED_AFTER`), "It is wrong that …", "We reject the idea that …", and the guesses "We suspect that …", "We assume that …", "… are presumably / apparently / supposedly the same person", "it seems that …". "RULED OUT" is a status word that these reports already use. `test-results.md` records one such case as a limit that stays; these are further ones, and none has a test.
- **Suggestion:** Add each sentence above to the denied and doubted tables in `evaluation/__tests__/links.test.ts`, citing `code-review F2`, and see them fail first. Then (a) treat a denial that stands directly before "however/though/although/but" with nothing but a comma between as belonging to the next clause, and (b) add "ruled out", "rule out", "wrong", "reject", "rejected", "suspect", "assume", "presumably", "apparently", "supposedly", "seems that" to `DENIALS`. Check that the 22 sentences that must pass still pass, in particular "…, which ruled out a second attacker".
- **Status:** resolved (b895ed2)

## F3: Link words of the key match phrases that state no link [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** evaluation/answer-keys/wexcombe-incident.json:55 (`linkWords`), evaluation/links.ts:81, evaluation/techniques.ts:20 (`anyWord`)
- **Issue:** Traced by reading the patterns; not run. `anyWord` accepts a link word when the next character is a blank, so "same user" is found in "same user agent". The generator gives the attacker one browser string in both logs (`Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/141.0 Safari/537.36`, okta-system-log.jsonl:403-412 and cloudtrail.jsonl:384-393), so a report will very plausibly write "The sign-in as `imogen.tarrant` and the AWS session `wx20417` have the same user agent." That names a shared trait, which the design's table calls Missing for a shared address, but it counts as stated and the report passes. The same holds for "same identity" in "the same identity provider", and for "one person" and "one identity" in "more than one person used `imogen.tarrant` and `wx20417`", which says the opposite. A second form: the names are tested on the whole passage and the link words on any clause of it, so "`imogen.tarrant` and `wx20417` were both used; `callum.reyes` and `wx20388` are the same person" states the required link, although the words are about the other pair. `evaluation/README.md` does not mention either case.
- **Suggestion:** Add the sentences to `links.test.ts` and to the changed versions of the good report in `wexcombe-incident.test.ts`, citing `code-review F3`. Then choose one: (1) in the scorer, do not count a link word that is directly followed by another noun such as "agent", "provider", "number" or "name", or preceded by "more than"; this keeps the key as it is. (2) Take "same user" and "same identity" out of the key. That is a change to the key after the evidence exists: AC-12 wants a commit of its own that says what was wrong, and "Changes to the answer key after the evidence existed: none" has to become a list in `code-complete.md` and in both places of `deployment-record.md`. Say in "A key that requires a link" of `evaluation/README.md` that link words about another pair in the same passage count. The person who reads the key (unattended-stops.md entry 5) should see this finding either way.
- **Status:** resolved (b895ed2)

## F4: The key misses plain statements of the link, and two of its texts do not fit the evidence exactly [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-keys/wexcombe-incident.json:20 and :55-60
- **Issue:** Three things for the person who reads the key. (1) The link words run in one direction. "`wx20417` is `imogen.tarrant`" is there, but "`imogen.tarrant` is `wx20417` in AWS", "`wx20417` is the AWS session name of `imogen.tarrant`", "`imogen.tarrant` (`wx20417` in AWS)" and "`imogen.tarrant` appears in AWS as `wx20417`" have no link word and fail, while "`wx20417` is `imogen.tarrant`'s colleague" passes, because the apostrophe ends the word. The requirements accept that a fair report can fail, but these are the most direct ways to say it. (2) The evidence for T1621 says "Four push requests … within six minutes". The records are at 18:43:02 and 18:49:35, which is 6 minutes 33 seconds; the good sample says "in seven minutes". (3) The key and the bundle README name three facts for the link. The evidence has a fourth: the attacker's browser string is used by nobody else and is the same in Okta and in AWS, also after the address changes. It joins the two logs without `get_original`, so the link may be easier than "two searches and one look at an original record" (design.md, Risks).
- **Suggestion:** Decide with the key in hand: add the reverse forms ("imogen.tarrant is wx20417", "AWS session name of imogen.tarrant"), correct "within six minutes" to "within seven minutes", and either list the browser as a fact in the key and in `evidence/wexcombe-incident/README.md` or give the attacker's AWS session another browser string in the generator. Each change to the key is a commit of its own under AC-12. A test in `wexcombe-incident.test.ts` can pin the span of the four pushes.
- **Status:** accepted-risk — part (2) and the README of the bundle in part (3) are fixed in b895ed2, and "X is Y's colleague" no longer counts. The reverse forms stay out of the key: adding them changes the answers after the evidence exists, a fair report that fails names the missing link, and the person who reads the key before the merge decides (unattended-stops.md, entry 5).

## F5: Access key numbers single out the two scripted sessions [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/generate-wexcombe-incident.mjs:199-206 (`roleSession`, `++keys`), :347, :362
- **Issue:** The access key of a session is a counter in the order in which the generator creates sessions, not in the order of time. The hotel session of `wx20388` and the attack session of `wx20417` are created last, so they get `ASIAEXAMPLE0WEX00140` and `ASIAEXAMPLE0WEX00141` (cloudtrail.jsonl:252 and :384), while the sessions around them in time have 00076-00077 and 00102-00103. In a log sorted by time, the two highest numbers stand out of order and side by side, and they are exactly the innocent person and the attacker. No answer says who they are (AC-22 holds by its wording), but the pattern tells an agent which two sessions are special and that they belong to one story. No test looks at it.
- **Suggestion:** Give each session a key that does not depend on the order of creation, for example `ASIAEXAMPLE0WEX` and five characters from the seeded `rnd`, in capital letters so that the check for placeholders in `wexcombe-incident.test.ts` still holds. Generate the evidence again; the key does not change. Add a test that the keys of the attack and hotel sessions are not the highest and are not neighbours.
- **Status:** resolved (b895ed2)

## F6: Every hunk traces to a task, and the records agree with the code [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff
- **Issue:** Traced each hunk. T1: `links.ts`, `types.ts`, `answer-key.ts`, `score.ts`, the export in `techniques.ts`, and in `passages.ts` the extraction of `textOf` that the new export needs, with no change for `passagesOf`. T2: the key, alone in 9089bdc, an ancestor of 3fe7e6c (check result: exit 0) and not changed since (`git log` of the key: only 9089bdc). T3 and T4: the generator, the bundle and its tests; the change of the generator in c77448f, which takes the mistyped password of the victim out, fits the evidence to the key and is recorded in `code-complete.md`. T5: both samples. T6: the four documents, the knowledge entries, and the test for the size of answers that `docs/ARCHITECTURE.md` names. T7 and the testing phase: the pinned scores for AC-25 in `links.test.ts`. The optional field `evidence` of a required link is not in the design but is named in `code-complete.md` and documented in `evaluation/README.md`. Nothing under `tools/`, `catalog/`, `workflow/`, `adapters/` or `evaluation/reference-results/` changed (AC-25, AC-26). The attack in both logs, read record by record, matches the key, the bundle README, the good sample and `design.md`: times, addresses, one session created at 18:55:16, port 5432 for `198.51.100.23`, two commands to `i-0wexcombe0000db01`, `StopLogging` denied. The counts in `code-complete.md`, `test-results.md` and `deployment-record.md` agree with each other and with the check results (549 and 528 records, 5,201 tests in 128 files, PASS 100 and FAIL 100 with exit 1).
- **Suggestion:** None.
- **Status:** open

## F7: README.md still says that one search by actor shows a person in every source [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** README.md:78-80
- **Issue:** `.aidlc/guidance/changing-or-removing-a-feature.md`, step 1: "When a statement about a feature is corrected … look for every other file that repeats it." AC-9 corrects "Search by mail address to find both" in `docs/ocsf-okta-mapping.md`. The list of parts in `README.md`, which this change edits and AC-23 has read in full, still says of `evidence_search`: "One search by actor shows what a person did in all of them". This change ships a bundle for which that is false, and says so in two other documents. `code-complete.md` lists the sentence under "Found, and not changed" with AC-26 as the reason, but AC-26 protects the server, the tools, the normalizers, the packs and the prompt, not `README.md`. `deployment-record.md` repeats it under "Known after the release". The other rules were checked without a finding: the style guide (2 spaces, camelCase), the decision register (no new package or service, ADR-0001 untouched), secure defaults, and the header rows of the new tables.
- **Suggestion:** Change the sentence to say when it holds, for example: "One search by actor shows what a person did in all of them, in the order it happened, when the sources name the person alike; [Find the same person in AWS](./docs/ocsf-okta-mapping.md#find-the-same-person-in-aws) says what to do otherwise." Then correct the two records that describe it as unchanged. A docs-only fix; a line in the documents test of `wexcombe-incident.test.ts` can hold the new wording.
- **Status:** resolved (b895ed2)

## F8: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole diff
- **Issue:** No pack installed: the brief reports that `aidlc compliance list` shows none, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
