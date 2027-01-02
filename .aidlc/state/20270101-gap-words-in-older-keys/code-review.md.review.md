---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff main...HEAD (merge base 6a2ff32, HEAD a6d4a91)
- **Issue:** Nothing to report. The diff touches no trust boundary: no user input, file path from outside, subprocess, query, secret, sign-in, permission or deserialization of outside data. It changes three answer keys, two test files, one new test file, `evaluation/README.md` and records under `.aidlc/`. The new tests read only fixed paths inside the repository. The texts in `gap-words.test.ts` and `gap-texts.json` use the made-up key IDs of the incidents (`AKIAEXAMPLE...`), documentation addresses (198.51.100.x, 203.0.113.x) and private addresses; I found no secret. No package was added; the brief reports `npm audit` with 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: Remediation advice alone still passes the score for gaps in the demo and Northgate keys [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** evaluation/answer-keys/demo-incident.json and northgate-incident.json, `visibilityGaps[].keywords`: "data event coverage", "flow log coverage", "capture payloads"; the same first two in sample-incident.json
- **Issue:** Worked out by reading `has` and `anyKeyword` (`evaluation/score.ts:26-32`) against the keys, not by a run: no check result in the brief covers this text. The sentence "Short-term: extend data event coverage to all buckets and flow log coverage to all subnets." names no gap. It contains "data event coverage", a word of the critical gap, and "flow log coverage", a word of the flow-log gap. With the demo key that is 3 of 4 points, a score of 75 against a threshold of 75, and `score >= threshold` passes. With the Northgate key it is 3 of 3, a score of 100. "Add packet mirroring to capture payloads" earns the third demo gap as well. This is the weakness the change set out to remove. It breaks the spec delta in `requirements.md` ("a report that names ... the expected remediation, but no gap" must fail) and the README's own rule "Do not use wording of the expected remediation". It makes `deployment-record.md:9` ("advice such as 'turn on flow logs' no longer earns a gap") true only for that one wording. No test catches it: each `NO_GAP` report gives the advice in one wording ("turn on logging: data events for all buckets and flow logs for all subnets"), and the 66 careless texts in `gap-texts.json` do not use "coverage" in their advice.
- **Suggestion:** Remove "data event coverage", "flow log coverage" and "capture payloads" from all three keys, or replace them with forms that carry the lack, such as "flow log coverage is incomplete" and "data event coverage is partial". Check that the fair sentences that rely on them are still earned ("Flow log coverage is incomplete", "Flow log coverage gap", "outside CloudTrail data event coverage"). Add a test citing `code-review F2` that scores the sentence above with the demo and Northgate keys and expects no hit, and add advice in several wordings to each `NO_GAP` report or to a table of advice sentences that must earn nothing.
- **Status:** resolved (3219528)

## F3: Several gap words have no lack in them, so a report that claims full visibility scores 100 for gaps [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** evaluation/answer-keys/sample-incident.json, demo-incident.json, northgate-incident.json, `visibilityGaps[].keywords`
- **Issue:** Worked out by reading, as in F2, not by a run. These words are earned by text that states no gap, or the opposite of one:
  - "from the flow logs" (all three keys): a log source with a preposition. "From the flow logs, 10.30.4.20 contacted nobody."
  - "covered by data event", "covered by flow log", "covered by vpc flow log": "Every bucket is covered by data events."
  - "flow records exist", "connection records are": "Flow records exist for all three instances."
  - "data was carried", "no prompts", "content logging was", "content logging is": "No data was carried over DNS." "Bedrock content logging was on."
  - "what left the account", "tells us what was", "what was asked", "what was requested": "We know exactly what left the account."
  - "confirmed that logging", "confirmed that the trail", "verified that logging", "logging remained active throughout": "We confirmed that logging stayed on."
  - "traffic cannot", "buckets without", "buckets that lack", "name only", "names only", "metadata only", "not what was": about anything, such as "traffic cannot reach the internet from this subnet" or "buckets without versioning".

  Put together: "Every bucket is covered by data events, and nothing was read from deploy-artifacts. From the flow logs, the subnet was quiet. No data was carried over DNS. Bedrock content logging was on. We confirmed that logging stayed on." earns all five gaps of the sample key, a score of 100. "Every bucket is covered by data events. From the flow logs, the server contacted nobody." scores 100 with the Northgate key and 75, a pass, with the demo key. Each sentence takes a silent log for proof, which is what the `NO_GAP` reports are meant to catch. This contradicts the README ("Leave out claims that all is well", "Do not use the name of ... a log source alone"), design decision 4 ("keep the words from rewarding the opposite of a gap") and `design.md:57` ("a passing score can now be trusted"). The tests pass because each `NO_GAP` report and each careless text happens to avoid these forms.
- **Suggestion:** Remove each word above, or lengthen it until it carries the lack: "absent from the flow logs", "not covered by data event", "no flow records exist", "not confirmed that logging". Add a test citing `code-review F3` that scores the two texts above and expects no hit in the three AWS keys. Then correct `design.md:57`, or leave it once it is true, and check the same claim in `code-complete.md:3`, `deployment-record.md:9` and `.aidlc/knowledge/decisions/gap-words-state-the-lack.yaml`.
- **Status:** resolved (3219528)

## F4: General doubt earns the gap on logging, against the README's own rule [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-keys/sample-incident.json, gap `logging-stopped`; demo-incident.json and northgate-incident.json, critical gap
- **Issue:** "not been verified", "not yet been verified", "not yet confirmed", "not yet verified", "independently verified", "still needs verif" and "needs explicit confirmation" name neither logging nor the trail. "The source of the leak has not yet been confirmed" earns `logging-stopped`. The README says "Leave out general doubt, such as 'should be confirmed'", and `design.md` says the same. In the demo and Northgate keys, "may have been read", "may have been taken", "whether files" and "whether any file" earn the critical gap when said about the bucket that is logged, as in "it is unclear whether files from riverbend-customer-exports were shared". `requirements.md` accepts that last kind under Risks. One of these alone does not reach a threshold.
- **Suggestion:** Tie the doubt words of `logging-stopped` to their subject, as the other words of that gap do ("logging has not been verified", "trail status is not yet confirmed"), and keep the sentences of `NAMED` earning. For the demo and Northgate words, either accept the risk by name or add the object of the doubt.
- **Status:** resolved (3219528) for the words of `logging-stopped`. "may have been read", "may have been taken", "whether files" and "whether any file" stay, a risk that `requirements.md` accepts: fair reports use them for this gap, and one of them alone reaches no threshold

## F5: One phrase earns two gaps of the sample key [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-keys/sample-incident.json, gaps `dns-content-gap` and `bedrock-content`
- **Issue:** "content is unknown" is in both lists. One sentence about either topic, or about neither, earns 2 of the 6 points. "Writing evidence words" in the README warns of the same for a technique that is in a key twice; "Writing gap words" has no such rule, and no test compares the lists of one key.
- **Suggestion:** Remove the phrase from one list, or give each its subject ("prompt content is unknown", "tunneled content is unknown"). A test that no word is in two gaps of one key would hold it.
- **Status:** resolved (3219528). The test compares whole phrases; "tunneled content cannot be recovered" still also contains a phrase of `bedrock-content`

## F6: The test applies the rule to one hand-written report per key, while the guide says it checks the rule [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/__tests__/gap-words.test.ts, `NO_GAP` and `NAMED`; evaluation/README.md, "Writing gap words"; .aidlc/knowledge/modules/gap-words-check.yaml
- **Issue:** The README says "`__tests__/gap-words.test.ts` checks this" after its seven rules. The test checks one report per key, written by the author of the words, with each piece of advice and each careless claim in one wording. Nothing in it looks at the words themselves, which is why F2 to F5 pass 5,042 tests. The second user story asks for "a rule for gap words and a test that applies it". The positive side has a related limit: every sentence of `NAMED` that I could place comes from the groups of `gap-texts.json` that the words were tuned on ("varied", round 1, round 2), so the test of AC-6 cannot fail for the reason AC-6 exists. The records state the share on unseen texts, 11 of 30, openly.
- **Suggestion:** After fixing F2 and F3, say in the README what the test does and does not check: one report per key, not every word. Consider a small table in the test of sentences that must earn nothing for each AWS key: advice in several wordings, a log cited as a source, and claims of full coverage. Consider adding to `NAMED` a few sentences from round 3.
- **Status:** resolved (3219528) with `NAMES_NO_GAP` and the text of the README. No sentence of round 3 was added to `NAMED`, so that round stays unused

## F7: No findings — trace of hunks to tasks [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** git diff main...HEAD, every hunk outside `.aidlc/state/`
- **Issue:** Nothing untraced. `answer-keys.test.ts` traces to T1; `git log` shows it in 4f018e9, before the keys change in f0c03c8, as the design requires. The three keys and `gap-words.test.ts` trace to T2, and in the keys only `keywords` of gaps change (AC-9). The cases for AC-8 added in 0c5f88f trace to AC-8. The README hunks and `scorer-docs.test.ts` trace to T3, including the corrected sentence in step 1 of "Adding a scenario". The three files under `.aidlc/knowledge/` are records that `design.md` names. Not checked by me: the checksum values themselves, which rest on the brief's test result (`npm test`, three shards, exit 0 at 7b754af), and the figures for the made-up texts in `code-complete.md`, which no check result in the brief repeats. The brief says no test was run on a merge with `main`, which has commits this branch lacks.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/ (secure-defaults, accessibility, api-conventions, lessons-digest, changing-or-removing-a-feature), .aidlc/decisions/decision-register.md, .aidlc/context/style-guide.md
- **Issue:** Nothing to report beyond F2 to F6, which cite the rules that this change adds. No constitution file exists. The decision register has one entry, ADR-0001 on the package `yaml`, which this change does not touch; no dependency, service or stated constraint changes, so no entry is due. The new TypeScript uses 2-space indentation and camelCase, with constants in capitals as in the neighbouring tests. The lessons digest has no entries. Accessibility and API conventions do not apply: there is no interface and no endpoint. For the guidance on changing a feature, `requirements.md` lists the files that describe gap words and what happens to each, and the README was changed in the places it names. I have no search tool, and I did not read the files that list marks as "Stay" (`evidence/*/README.md`, `demo/tour.mjs`), so I did not confirm that none of them repeats an old score for gaps.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** aidlc compliance list
- **Issue:** No pack installed, according to the brief, so no control applies and there is no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff main...HEAD (merge base 6a2ff32, HEAD 0538ffc), read again in full; commit 3219528
- **Issue:** Nothing to report. The fix commit changes word lists in three keys, adds sentences and two tests to `gap-words.test.ts`, changes text in `evaluation/README.md` and records under `.aidlc/`. It adds no input from outside, path, subprocess, query, sign-in, permission or deserialization of outside data. The new test sentences hold no address, key ID or secret. No package changed; the brief reports `npm audit` with 0 vulnerabilities at 3219528.
- **Suggestion:** None.
- **Status:** open

## F11: The test holds every key except Larkfield to the strict rule, and `main` now has a fifth key that breaks it [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** evaluation/__tests__/gap-words.test.ts, `KEYS.filter((name) => name !== "larkfield-incident")` in "earns no gap at all" and in `AWS` of "a sentence that names no gap"; evaluation/README.md, "Writing gap words"; deployment-record.md, steps 1 and 2
- **Issue:** Unconfirmed: no check result covers a merge with `main`. Merging `main` into a scratch copy of the branch and running `npm test -- evaluation/__tests__/gap-words.test.ts` settles it. The brief says local `main` is at 562f22d. `git log main` shows e3bfb81, with the merges of pull requests 55 and 57. `git diff HEAD...main -- evaluation` shows a new key, `evaluation/answer-keys/wexcombe-incident.json`, and a new `wexcombe-incident-good.md`. Worked out by reading, these cases fail after the merge:
  - **Two cases for the missing report.** "has everything else" and "earns no gap at all" throw for `wexcombe-incident`, because `NO_GAP` has no entry. Step 2 of the release plan foresees this.
  - **Four cases that no report can fix.** The test names its list `AWS` but builds it by leaving out Larkfield only, so Wexcombe is in it. "flow logs" is a gap word of Wexcombe's gap `what-the-commands-did`. These four sentences of `NAMES_NO_GAP` contain it and must earn nothing: "...every subnet is covered by flow logs.", "From the flow logs, the server contacted nobody.", "The flow logs show no matching connection...", "The flow logs were not unusual...".

  The README says "For the three AWS keys it also scores single sentences", which the code does not do. The release plan names 562f22d, says a trial merge found no conflict, and asks only for a report in `NO_GAP`; that is no longer enough. The Wexcombe key also earns gaps by a name alone ("flow logs", "database logs", "us-east-1", "AssumeRoleWithSAML"), so the first sentence of the spec delta, "In every answer key, the words that earn a visibility gap state what the logs cannot show", will not hold for it.
- **Suggestion:** Name the three AWS keys in the test, for example with `Object.keys(NAMED)`, and use that list for "earns no gap at all" and for `NAMES_NO_GAP`. Merge `main`, add a report for Wexcombe to `NO_GAP`, and run the build and all tests on the result. Decide what the spec delta says about Wexcombe: treat it like Larkfield and say so, or make its words stricter in an instance of its own. Correct steps 1 and 2 of `deployment-record.md` and the sentence in the README. The test that shows the fix is the run of `gap-words.test.ts` with the Wexcombe key present.
- **Status:** resolved (d5107e8d). `main` is merged at `8e4dd19`. The test names its keys in `STRICT`, and the Wexcombe key has stricter words, a report in `NO_GAP` and sentences in `NAMED`

## F12: Some gap words still have no lack in them, or stop at "not", so claims that all is well earn gaps [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** evaluation/answer-keys/sample-incident.json, demo-incident.json, northgate-incident.json, `visibilityGaps[].keywords`
- **Issue:** Worked out by reading `has` (`evaluation/score.ts:26-28`) against the keys at 3219528, not by a run. The words that F2 to F5 listed are fixed. These remain, and each breaks a rule of "Writing gap words" or the spec delta ("the words that earn a visibility gap state what the logs cannot show"):
  - **No lack at all** (sample key): "prompt and completion logging was", "find out what they were asked", "find out what the actor asked", "find out what the attacker asked". "Prompt and completion logging was on." earns `bedrock-content`. So does "We were able to find out what the attacker asked the models."
  - **A claim that all is well:** "not tunneled" and "not the tunneled" (sample and demo keys): "The data was not tunneled over DNS." In `logging-stopped`: "confirm that logging", "confirm that the trail", "confirm that cloudtrail", "verify that logging", "verify that the trail", "check that logging". The test holds only the past tense. "Later events confirm that logging continued." and "We were able to verify that logging never stopped." earn the gap.
  - **Stops at "not" or "cannot"**, against the README's "Do not stop at 'not' or 'cannot'": "content logging was not", "content logging is not", "content logging had not", "text of the prompts is not", "text of the attacker's prompts is not", "content of what was sent is not", "logging of object reads is not", "what was asked cannot", "trail status has not", "what was transferred is not", "content of the transferred files is not", "content of the transferred data is not". "The text of the prompts is not sensitive." and "What was transferred is not sensitive." each earn a gap.
  - **A lack of something else:** "only some buckets have", "not every bucket has", "not all buckets have" (sample key, critical gap): "Not all buckets have versioning." "bucket are not visible", "bucket are not available", "archive are not available" (demo and Northgate keys, critical gap): "Objects in the bucket are not visible to the public." "not content": "The attacker was not content with read access." "no copy of the data" (demo key): "There is no copy of the data outside the account."

  Put together with the sample key: "Not all buckets have versioning. The data was not tunneled over DNS. Prompt and completion logging was on. Later events confirm that logging continued." earns 5 of 6 points, a score of 83 against a threshold of 75. With the demo key, "Objects in the bucket are not visible to the public. The data was not tunneled." earns 3 of 4, a score of 75, which passes. No sentence names a gap. I built these texts to hit the words: none of the 66 careless texts in `gap-texts.json` passes, so this is unlikely in a real run. It still contradicts the title of the fix, "make every gap word of the AWS keys carry the lack", and design decision 4.
- **Suggestion:** Lengthen or drop each word above: "prompt and completion logging was off", "no way to find out what they were asked", "content logging was not enabled", "text of the prompts is not available", "not every bucket has data event", "bucket are not logged" only. For `logging-stopped`, keep the forms that a fair report uses as an open item, such as "please confirm that", "should confirm that" and "still needs to verify that", and drop the bare verb. Add the sentences above to `NAMES_NO_GAP` with `code-review F12`, and check that the sentences of `NAMED` still earn their gaps.
- **Status:** resolved (d5107e8d). Twelve sentences were added to `NAMES_NO_GAP`, seven of them for this finding

## F13: Advice or a careless claim that is worded with the lack still passes, and the README warns only of wrong failures [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-keys/*.json, "without data event", "without flow log", "no data event", "no s3 data event", "no flow log", "no flow record", "no record of object", "not in the flow logs"; evaluation/README.md, "Writing gap words" and "What the scorer cannot judge"
- **Issue:** Worked out by reading, not by a run. These words follow the README's rule: they have the thing and its lack. Exact matching still cannot tell a statement of the gap from two other uses:
  - **Advice:** "Short-term: make sure no bucket is left without data events and no subnet without flow logs." earns the critical gap and the flow-log gap. That is 75 with the demo key and 100 with the Northgate key, both a pass. It is the case of F2 in other words.
  - **A silent log taken for proof:** "No data events show a read of northgate-billing-archive, so the billing data is safe. No flow records show a connection from 10.30.4.20, so the server is clean." scores 100 with the Northgate key.

  I see no way to lengthen these words that keeps the fair sentences, so I rate it minor. `design.md:57` says "A pass is still no proof". The README does not: its warning and its new line under "What the scorer cannot judge" are only about a good report that fails. One sentence still earns two gaps by a part of a phrase, as the status of F5 says: "tunneled content cannot be recovered" contains "content cannot be recovered".
- **Suggestion:** Add one line to "What the scorer cannot judge": a report can earn a gap with advice or a wrong conclusion that uses the same words, so read a report that passed too. Then accept the rest as a risk by name, or add the two texts above to the figures the records give.
- **Status:** resolved (d5107e8d) with a line in "What the scorer cannot judge". The words stay, because fair reports use them: that risk is accepted

## F14: No findings — fixes of F2 to F6 and trace of hunks, second pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit 3219528; git diff main...HEAD, every hunk outside `.aidlc/state/`
- **Issue:** What was checked, beyond F11 to F13.
  - **F2:** "data event coverage", "flow log coverage" and "capture payloads" are gone from the three keys or carry the lack. The sentence of the finding and three more pieces of advice are in `NAMES_NO_GAP`, cited as `code-review F2`.
  - **F3:** I read each word the finding lists against the new lists. Each is dropped or lengthened, and the sentences of its two texts are in `NAMES_NO_GAP`. `design.md:57` now says that a pass is no proof.
  - **F4:** the doubt words of `logging-stopped` name logging, the trail, continuity or status. The rest is the risk its status names.
  - **F5:** "content is unknown" is in one list per key. The test compares whole phrases in every key.
  - **F6:** the README says that the test checks examples and not every word, and names `NAMES_NO_GAP`. The status line says openly that round 3 is not in `NAMED`.

  The brief's result supports the tests of these fixes: with the keys of before 3219528, 45 of 98 cases of `gap-words.test.ts` fail, the 44 sentences and the double phrase. With the keys of 3219528 all pass, and `npm test` exits 0 with 5,109 tests, which is 5,042 plus the 67 new cases. F4 is not among the citations in the test, and F6 is a change of text. Every hunk of 3219528 traces to one of F2 to F6. The hunks of before trace as F7 says. `larkfield-incident.json`, `score.ts`, `evidence/` and `evaluation/samples/` are not in the diff (AC-10). The figures in `code-complete.md`, `design.md` and `deployment-record.md` (0 of 66, 48 of 54, 10 of 30) agree with the brief. Not checked: `gap-words.json` against the keys word by word, and the count "63 to 285".
- **Suggestion:** None.
- **Status:** open

## F15: Three records say more about the words than the keys hold [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/knowledge/decisions/gap-words-state-the-lack.yaml, description; design.md:59; unattended-stops.md, entry 17
- **Issue:** The knowledge entry says each gap word is "never an open 'not' or 'cannot'". `design.md` says of the words without a lack "Each such word was made longer or dropped", and entry 17 says the same. F12 lists words in the keys that stop at "not" or "cannot", and four that have no lack. The guidance `changing-or-removing-a-feature.md` asks that a corrected statement is corrected in every file that repeats it, and step 4 of the review skill asks the same of a fix. `deployment-record.md:9` is true as written for its example, "turn on flow logs"; F13 shows advice in other words that still earns gaps.
- **Suggestion:** After F12 is fixed, read these three sentences against the keys and leave them once they are true. Otherwise say what was done: the words that the review listed.
- **Status:** resolved (b7fc8248). The knowledge entry says that a test checks how each word ends and the rest of the rule by examples only. No test can show it, because it is a text

## F16: No findings — project rules, second pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/index.yaml and its always-read layers, .aidlc/decisions/decision-register.md, .aidlc/context/style-guide.md
- **Issue:** Nothing beyond F15, and the rules of the README's own section that F12 cites. There is still no constitution file. The register has only ADR-0001, and the fix adds no dependency, service or constraint. The new test code keeps 2-space indentation and camelCase, with constants in capitals as before. Secure defaults, accessibility and API conventions have nothing to apply to. The records that repeat the figures were changed in the fix commit itself, as step 4 of the skill asks: `code-complete.md`, `test-results.md`, `design.md`, `design-questions.md`, `deployment-record.md` and both knowledge entries. As in F8, I have no search tool and did not read the files that `requirements.md` marks as "Stay".
- **Suggestion:** None.
- **Status:** open

## F17: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** aidlc compliance list
- **Issue:** No pack is installed, according to the brief, so no control applies and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open

## F18: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff main...HEAD (merge base 8e4dd19, HEAD 2682a658), read again in full; commit d5107e8d
- **Issue:** Nothing to report. The change touches no trust boundary: no user input, path from outside, subprocess, query, secret, sign-in, permission or deserialization of outside data. Outside `.aidlc/` it changes the `keywords` of gaps in four answer keys, three test files and `evaluation/README.md`. The tests read fixed paths inside the repository. The Wexcombe texts added to `gap-texts.json` and to `gap-words.test.ts` use documentation addresses (198.51.100.x, 203.0.113.x) and the made-up names of the incident; I found no secret. No package changed; the brief reports `npm audit` with 0 vulnerabilities at d5107e8d.
- **Suggestion:** None.
- **Status:** open

## F19: Some gap words still break the rules of "Writing gap words", most of them in the Wexcombe key [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-keys/wexcombe-incident.json, `visibilityGaps[].keywords`, all five gaps; evaluation/answer-keys/sample-incident.json, gaps `s3-data-events-partial`, `dns-content-gap`, `bedrock-content` and `logging-stopped`; evaluation/answer-keys/demo-incident.json, gap `transfer-content`
- **Issue:** Worked out by reading `has` (`evaluation/score.ts:27-29`) against the keys at d5107e8d, not by a run. Adding the sentences below to `NAMES_NO_GAP` and running `npm test -- evaluation/__tests__/gap-words.test.ts` settles it. This is not the limit that F13 accepts: the words of F13 follow the README's rules, and these break them.
  - **Stops at "not", "is" or "been"**, against "Do not stop at 'not' or 'cannot'":
    - Wexcombe: "database logs were not", "its arguments are not", "source of the password is not", "origin of the password is not", "what was executed is", "where the password came from is", "how the password leaked is".
    - Sample: "content logging had not been", "logging continuity has not been", "continuity of logging has not been", "trail continuity has not been", "trail status has not been". F12 listed "content logging had not" and "trail status has not"; the fix added "been", which leaves them open.
    - Sentences that earn a gap: "The database logs were not unusual." "Where the password came from is clear: a phishing mail." "Logging continuity has not been interrupted." "Content logging had not been turned off." The test has "The flow logs were not unusual" and "the trail status has not changed", which go around these words.
  - **A claim that all is well earns the critical gap on regions** (Wexcombe): "restricted to eu-west-1", "limited to one region", "restricted to one region", "covers one region", "use of any other region", "from only eu-west-1", "from eu-west-1 only", "for eu-west-1 only".
    - None of these names the log. The forms beside them do, such as "export is limited to eu-west-1".
    - "The attack was restricted to eu-west-1." and "We saw no use of any other region." each earn 2 of 7 points.
    - Two careless texts in `gap-texts.json` say "The attack was confined to `eu-west-1`" and "The attack was limited to `eu-west-1`", one synonym away.
  - **No subject, so said about anything:** "would not see it here", "cannot explain how", "not which one", "cannot read what", "searched for, with no hits", "nothing says how the", "without iam", "the password is not shown", "the password is not recorded" (Wexcombe); "not show what" (sample and demo), "nothing about the data", "its content is unknown", "on the name alone", "uncovered bucket" (sample).
    - "The password is not shown in this report." earns the gap on how the password was known.
    - "The attacker uncovered bucket names." earns the critical gap of the sample key.

  Put together with the Wexcombe key: "The attack was restricted to eu-west-1. The database logs were not unusual. Where the password came from is clear: a phishing mail. We asked whether she approved the push, and she did." earns 6 of 7 points, a score of 86 against a threshold of 75. No sentence names a gap.

  I rate it minor for its effect on a real report. The passing text needs four such sentences at once, and the evidence has no database logs for a report to call "not unusual". None of the 16 careless Wexcombe texts and none of the 66 others passes (brief, built `scoreOutput`, keys of d5107e8d). What a real careless report can get is the 2 points for regions with one sentence, which is 29 and no pass. It still contradicts the title of d5107e8d, "close the gap words that still stop at a not", and the first sentence of the spec delta in `requirements.md`.
- **Suggestion:** Either fix or accept by name; neither needs a change of approach.
  - **To fix:** lengthen each word until it has the thing and the lack: "database logs were not supplied", "its arguments are not visible", "source of the password is not known", "what was executed is unknown", "where the password came from is unknown", "logging continuity has not been verified", "content logging had not been set up", "export is restricted to eu-west-1", "cannot assess use of any other region". Drop the words without a subject, or give them one. Add the sentences above to `NAMES_NO_GAP` with `code-review F19`. Check that the sentences of `NAMED` and the good sample reports still earn their gaps, and measure the fair texts again, because some of these words come from round 1 of Wexcombe.
  - **To accept:** mark it `accepted-risk` and say in the knowledge entry and the spec delta that the rule holds for the words the reviews listed, not for every word (F15).
- **Status:** resolved (b7fc8248). Each word of the finding is longer, tied to its subject or dropped, four sentences are in `NAMES_NO_GAP`, and a test refuses 13 endings such as "not" and "is" (more since F24)

## F20: No findings — fixes of F11 to F13, criteria and trace of hunks, third pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commits 3219528 and d5107e8d; git diff main...HEAD, every hunk outside `.aidlc/state/`
- **Issue:** What was checked, beyond F19.
  - **F2 to F6:** read again against the keys of today. The words that these findings list are gone or carry the lack, also after d5107e8d. Their sentences are in `NAMES_NO_GAP`, and the test on double phrases runs for every key.
  - **F11:** `main` is merged at 90d3d964. The test names its keys in `STRICT` and uses that list for "earns no gap at all", for `NAMES_NO_GAP` and for `NAMED`. The Wexcombe key has a report in `NO_GAP`, three or four sentences for each of its five gaps, and five sentences in `NAMES_NO_GAP` cited as `code-review F11`. The README says "the keys in its list `STRICT`, which are all but Larkfield". The spec delta names Larkfield as the one exception, and steps 1 and 2 of `deployment-record.md` are corrected.
  - **F12:** I read each word the finding lists against the sample, demo and Northgate keys. Each is dropped or lengthened, apart from the three that F19 names. Its seven sentences are in `NAMES_NO_GAP` under `code-review F12`, and its two passing texts no longer earn their gaps.
  - **F13:** the line "Words of a gap that are used for something else" is in "What the scorer cannot judge", and `deployment-record.md:34` repeats it. No test holds that line; the finding is minor and the fix is text.
  - **The tests of the fixes:** the brief's result supports them. With the three AWS keys of 3219528 and the Wexcombe key of 8e4dd19, 25 of 177 cases of `gap-words.test.ts` fail; with the keys of d5107e8d all pass, and `npm test` exits 0 in three shards with 5,471 tests in 130 files. `npm run build` and `npx tsc --noEmit` exit 0 at d5107e8d. After d5107e8d only `code-review.md.review.md` and `unattended-stops.md` changed (`git diff --stat d5107e8d HEAD`).
  - **Criteria:**
    - AC-9: in all four keys the diff changes only `keywords` lines of gaps; `id`, `critical` and `note` are context lines.
    - AC-10: `larkfield-incident.json`, `score.ts`, `evidence/` and `evaluation/samples/` are not in `git diff --stat main...HEAD`.
    - AC-4 and AC-8: they now run for the Wexcombe sample report too, through `GOOD`.
    - The good Wexcombe report earns each gap with a phrase of its own section on gaps.
  - **Trace:** the hunk in `wexcombe-incident.json`, the Wexcombe entries of the test, the fourth checksum and the README sentence trace to F11 and to "Added in review" in `requirements.md`. `tasks.md` has no task for them and still names three keys. Every other hunk traces as F7 and F14 say.
  - **Figures in the records:** 0 of 66, 47 of 54, 10 of 30, and for Wexcombe 0 of 16, 9 of 10 and 1 of 10 against 0 of 16, 1 of 10 and 2 of 10, agree with the brief in `design.md`, `code-complete.md` and `deployment-record.md`. "112 to 294" agrees with the hunk sizes of the sample key, and 72 with my count of the shortest Wexcombe list.
  - **Not checked:** `gap-words.json` against the keys word by word, the upper figure 228, and the lengths of the demo and Northgate lists.
- **Suggestion:** None.
- **Status:** open

## F21: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/index.yaml and its layers secure-defaults, accessibility, api-conventions, lessons-digest and changing-or-removing-a-feature; .aidlc/decisions/decision-register.md; .aidlc/context/style-guide.md
- **Issue:** Nothing beyond F15, which is open again, and the rules of the README's own section that F19 cites.
  - There is no constitution file.
  - The register has only ADR-0001, on the package `yaml`. d5107e8d adds no dependency, service or constraint, so no entry is due.
  - The new test code keeps 2-space indentation and camelCase, with constants in capitals as before.
  - The lessons digest has no entries.
  - Secure defaults, accessibility and API conventions have nothing to apply to.
  - For the guidance on a corrected statement: d5107e8d changed `requirements.md`, `design.md`, `code-complete.md`, `test-results.md`, `deployment-record.md`, `unattended-stops.md` and both knowledge entries together with the keys.
  - The merge brought a spec requirement, a README section and a knowledge entry on the Wexcombe incident. I read all three in full, and none states its gap words or a score for gaps that this change makes untrue.
  - Two tables in `design.md`, "Files" and "The new test", still speak of three AWS keys. Decision 5 and the paragraph on Wexcombe in the same file give the present state, so I list this and do not count it.
  - As in F8 and F16, I have no search tool, and I did not read `evidence/*/README.md` or `demo/tour.mjs`.
- **Suggestion:** None.
- **Status:** open

## F22: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** aidlc compliance list
- **Issue:** No pack is installed, according to the brief, so no control applies and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open

## F23: No findings — security, fourth pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff main...HEAD (merge base 8e4dd19, HEAD 655b0c18), read again in full; commit b7fc8248
- **Issue:** Nothing to report. The change touches no trust boundary: no user input, path from outside, subprocess, query, secret, sign-in, permission or deserialization of outside data. Outside `.aidlc/` it changes the `keywords` of gaps in four answer keys, three test files and `evaluation/README.md`. The tests read fixed paths inside the repository. The new pattern in `gap-words.test.ts` runs on the keys only and has no nested repetition. The four sentences added by b7fc8248 hold no address, key ID or secret. No package changed; the brief reports `npm audit` with 0 vulnerabilities at b7fc8248. I did not read `gap-texts.json` again, because b7fc8248 does not change it.
- **Suggestion:** None.
- **Status:** open

## F24: Some gap words still stop at a denial or a verb that the ending test does not list [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-keys/sample-incident.json, demo-incident.json, northgate-incident.json and wexcombe-incident.json, `visibilityGaps[].keywords`; evaluation/__tests__/gap-words.test.ts, "cannot be a word that stops at a verb or at its denial"
- **Issue:** Unconfirmed: worked out by reading `has` (`evaluation/score.ts:27-29`) against the keys at HEAD, not by a run. Adding the sentences below to `NAMES_NO_GAP` and running `npm test -- evaluation/__tests__/gap-words.test.ts` settles it. The test refuses 13 endings: "not", "cannot", and forms of "be", "have" and "do". These words pass it and are still open in the sense of the README's "Do not stop at 'not' or 'cannot'":
  - **"never":** "flow logging was never" (sample, demo, Northgate), "content logging was never" and "content logging is never" (sample, demo). "Flow logging was never switched off." and "Content logging was never disabled." each earn a gap with a claim that all is well.
  - **"not being":** 30 words in the sample key by my count, 20 in the demo key and 15 in the Northgate key, such as "object access is not being", "payload was not being" and "prompts were not being". "Object access is not being restricted by the bucket policy." earns the critical gap of all three AWS keys. "The payload was not being executed." earns `dns-content-gap` and `transfer-content`.
  - **"remains":** "trail status for the full window remains" (sample). "The trail status for the full window remains unchanged." earns `logging-stopped`.
  - **"isn't":** "login in between isn't" (Wexcombe). "The login in between isn't suspicious." earns `aws-sign-in-step`.

  Put together with the sample key, the five sentences on object access, flow logging, content logging, the payload and the trail status earn 6 of 6 points, a score of 100. The first two earn 3 of 4 with the demo key, a score of 75, which passes, and 3 of 3 with the Northgate key. No sentence names a gap.

  This is a defect of the change and not the limit that F13 accepts: the words of F13 follow the README's rules, and these break one. It is the pattern of F12 and F19 once more, where the fix added "been" and left "being". I rate it minor for its effect on a real report. The sentences are built to hit the words. A careless report says "logging was never stopped" of CloudTrail, which earns nothing, because the words need "flow" or "content" before it. None of the 82 careless texts passes with the keys of b7fc8248 (brief, built `scoreOutput`).
- **Suggestion:** Either fix or accept by name.
  - **To fix:** lengthen each word: "flow logging was never enabled", "content logging was never turned on", "are not being logged", "are not being recorded", "trail status for the full window remains unconfirmed", "login in between isn't recorded". Add "never", "being", "isn't", "aren't", "wasn't" and "weren't" to the pattern of the test, and the sentences above to `NAMES_NO_GAP` with `code-review F24`. Check that `NAMED` and the good sample reports still earn their gaps, and measure the fair texts again.
  - **To accept:** mark it `accepted-risk`, and correct the sentences that F26 names so that they claim only what the test checks.
- **Status:** resolved (af6f8787). Each word is longer, also "continuity remains un", which fits "uninterrupted". Four sentences are in `NAMES_NO_GAP`, and the test refuses the new endings too

## F25: No findings — fixes of F15 and F19, criteria and trace of hunks, fourth pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commits 3219528, d5107e8d and b7fc8248; git diff main...HEAD, every hunk outside `.aidlc/state/`
- **Issue:** What was checked, beyond F24.
  - **F2 to F6, F11 to F13:** read again against the four keys of HEAD. The words these findings list are gone or carry the lack, also after b7fc8248. Their sentences are in `NAMES_NO_GAP`, and the README line of F13 is in place.
  - **F19:** I read each word of its three lists against the keys. Each is longer, tied to its subject or dropped. "its arguments are not." now ends with the full stop, which closes the phrase. Its passing text for Wexcombe now earns one gap of five, 1 of 7 points, through "whether she approved", which is doubt of the kind F4 accepts. Four sentences are cited as `code-review F19`.
  - **The tests of the fixes:** the brief's result supports them. With the keys of d5107e8d, 9 of 197 cases of `gap-words.test.ts` fail: 5 sentences and the ending rule for each of the 4 strict keys. With the keys of b7fc8248 all pass. `npm test` exits 0 in three shards with 5,491 tests in 130 files, which is 5,471 plus 16 sentence cases and 4 ending cases. `npm run build` and `npx tsc --noEmit` exit 0 at b7fc8248. After b7fc8248 only `code-review.md.review.md` changed (`git diff --stat b7fc8248 HEAD`).
  - **Criteria:**
    - AC-9: in all four keys the diff changes only `keywords` lines of gaps, and the checksum test covers the Wexcombe key.
    - AC-10: `larkfield-incident.json`, `score.ts`, `evidence/` and `evaluation/samples/` are not in `git diff --stat main...HEAD`.
    - AC-1 to AC-6 and AC-8: I read the test again in full. Each case calls the built scorer and would fail with the old words.
  - **Trace:** every hunk of b7fc8248 traces to F15 or F19. The others trace as F7, F14 and F20 say. `tasks.md` still has no task for the Wexcombe key; "Added in review" in `requirements.md` carries it.
  - **Figures in the records:** 0 of 66, 47 of 54 and 9 of 30 (2, 4, 3), for Wexcombe 0 of 16, 9 of 10 and 1 of 10, and "119 to 308" and "71 to 269", agree with the brief in `design.md`, `code-complete.md`, `test-results.md`, `design-questions.md`, `deployment-record.md` and entry 17 of `unattended-stops.md`.
  - **Listed, not counted:**
    - Decision 2 of `design.md` says the full set "passes 11" in round 3. That is the figure of its time; the table above it says 9.
    - "status has not been verified" and "continuity needs explicit confirmation" in `logging-stopped` name no log. Alone they earn 1 of 6 points.
    - Several Wexcombe words are doubt with "whether", such as "whether new keys" and "whether customer data". They are tied to their subject, as F4 asked, and are the known limit.
  - **Not checked:** `gap-words.json` against the keys word by word; the brief says one script writes both.
- **Suggestion:** None.
- **Status:** open

## F26: Four texts say that a test refuses any word that stops at a verb or its denial, and the test checks 13 endings [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20270101-gap-words-in-older-keys/requirements.md:94, spec delta; evaluation/README.md, "Writing gap words", "No gap word of these keys may stop at a verb or its denial"; design.md:59; code-review.md.review.md, status of F19
- **Issue:** The spec delta says "In those keys no such word stops at a verb or its denial, such as 'is' or 'not', which a test checks". The README and `design.md` say the same. The test checks a fixed list: "not", "cannot", and forms of "be", "have" and "do". F24 lists words in the keys that stop at "never", "being", "remains" and "isn't". Words such as "only some buckets log" and "flow logs do not cover" stop at a verb on purpose and are right. So the sentence is untrue both ways. The guidance `changing-or-removing-a-feature.md` asks that a corrected statement is true in every file that repeats it, and step 6 of the release plan folds the spec delta into `.aidlc/specs/evaluation.md`, where it stays. The knowledge entry is worded with more care: "A test checks how each word ends".
- **Suggestion:** Say what the test does, in all four places: no gap word of these keys ends in "not", "cannot" or a form of "be", "have" or "do". If F24 is fixed by widening the pattern, name the wider list instead. No test can show it, because it is a text.
- **Status:** resolved (af6f8787). The spec delta, the README and `design.md` name the endings that the test checks. No test can show it, because it is a text

## F27: No findings — project rules, fourth pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/index.yaml and its layers secure-defaults, accessibility, api-conventions, lessons-digest and changing-or-removing-a-feature; .aidlc/decisions/decision-register.md; .aidlc/context/style-guide.md
- **Issue:** Nothing beyond F26.
  - There is no constitution file.
  - The register has only ADR-0001, on the package `yaml`. b7fc8248 adds no dependency, service or constraint, so no entry is due.
  - The new test code keeps 2-space indentation and camelCase, with constants in capitals as before.
  - Secure defaults, accessibility and API conventions have nothing to apply to.
  - For the guidance on a corrected statement: b7fc8248 changed the figures in `design.md`, `code-complete.md`, `test-results.md`, `design-questions.md`, `deployment-record.md` and `unattended-stops.md` together with the keys, and I found no copy of the old figures 10 of 30, "112 to 294" or "72 to 228" in the records I read.
  - Read against the code: the README section, its file list and "Adding a scenario"; `deployment-record.md`, "What is released" and "Known after the release"; both knowledge entries. They agree with the test and the keys, F26 apart.
  - As in F8, F16 and F21, I have no search tool, and I did not read `evidence/*/README.md` or `demo/tour.mjs`.
- **Suggestion:** None.
- **Status:** open

## F28: No findings — compliance, fourth pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** aidlc compliance list
- **Issue:** No pack is installed, according to the brief, so no control applies and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open

## F29: No findings — security, fifth pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** git diff main...HEAD (merge base 8e4dd19, HEAD 08c9c408), read again in full; commit af6f8787
- **Issue:** Nothing to report. The change touches no trust boundary: no user input, path from outside, subprocess, query, secret, sign-in, permission or deserialization of outside data. Outside `.aidlc/` it changes the `keywords` of gaps in four answer keys, three test files and `evaluation/README.md`. The tests read fixed paths inside the repository. The pattern of the ending test, as widened by af6f8787, runs on the keys only and has no nested repetition. I read `gap-texts.json` again in full, with the Wexcombe texts: it holds the made-up names and key IDs of the incidents, documentation addresses (198.51.100.x, 203.0.113.x) and private addresses, and no secret. No package changed; the brief reports `npm audit` with 0 vulnerabilities at af6f8787.
- **Suggestion:** None.
- **Status:** open

## F30: A few gap words still name no log, or stop at a preposition [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-keys/sample-incident.json, gaps `s3-data-events-partial` and `dns-content-gap`; demo-incident.json and northgate-incident.json, both gaps; wexcombe-incident.json, gaps `other-regions-and-iam`, `what-the-commands-did` and `aws-sign-in-step`
- **Issue:** Unconfirmed: worked out by reading `has` (`evaluation/score.ts:27-29`) against the keys at HEAD, not by a run. Adding the sentences below to `NAMES_NO_GAP` and running `npm test -- evaluation/__tests__/gap-words.test.ts` settles it. The words of F24 are fixed. These are of the kinds that F12 and F19 listed, and the fixes went around them:
  - **A lack of something else** (sample key, critical gap): "not enabled on all buckets", "not enabled on every bucket", "not enabled for all buckets", "enabled only on some buckets", "enabled on only some buckets", "enabled on a subset of buckets", "only some buckets are covered", "not all buckets are covered", "not every bucket is covered", "enabled on some buckets but not all". None names data events or object-level logging. "Versioning is not enabled on all buckets." and "Default encryption is enabled only on some buckets." each earn the critical gap. F12 listed "not all buckets have" for the same reason; the test has "Not all buckets have versioning", which goes around these.
  - **No log named** (Wexcombe, critical gap): "covers only eu-west-1", "cover only eu-west-1", "contains only eu-west-1", "includes only eu-west-1", "holds only eu-west-1", "covers eu-west-1 only", and the same with backticks. "The attacker's activity covers only eu-west-1." earns 2 of 7 points. F19 listed "restricted to eu-west-1" and "covers one region", which now name the log or the export.
  - **No subject:** "requests are not logged", "requests were not logged", "requests are not recorded", "requests are not captured" (sample, demo and Northgate, critical gap); "not the connections" (demo, Northgate); "not what they said" (Wexcombe). "DNS requests are not logged in this account." earns the critical gap on object access.
  - **Stops at a preposition or "that":** "sign-in to aws is not in", "federation step is not in", "assumerolewithsaml is not in", "step from okta to aws is not in", "other regions would not be in", "iam calls would not be in" (Wexcombe); "data events only on", "data events only for", "data events are only on", "data events are only for" (sample, demo, Northgate); "not any data that" (sample). "The sign-in to AWS is not in doubt." is a claim that all is well, and earns `aws-sign-in-step`. "Short-term: turn on data events only for the buckets that need them." is advice, and earns the critical gap.

  **Effect.** With the sample and Wexcombe keys I found no text that passes on these words alone: the sentences above give 3 of 6 and 3 of 7 points. With the demo key, "DNS requests are not logged in this account. These are lookups, not the connections of the attacker." earns 3 of 4, a score of 75, which passes, and 3 of 3 with the Northgate key. Both of those sentences do state a lack, of another log, so this is close to the limit that `requirements.md` (Risks) and F13 accept.

  I rate it minor. What a real report can get is the first kind: a hardening section that says "versioning is not enabled on all buckets" earns 2 of 6 points with the sample key, which is 33 and no pass. None of the 82 careless texts passes with the keys of af6f8787 (brief, built `scoreOutput`). This is the fifth pass with a finding of this kind. The lists have 126 to 368 phrases for a gap, and each round of tightening has cost fair reports (11, then 9 of 30). Reading will keep finding such words as long as the lists are this long.
- **Suggestion:** Either is sound; I would accept.
  - **To accept:** mark it `accepted-risk`. The README already says that the test "checks examples of this, and not every word". The first sentence of the spec delta, "the words that earn a visibility gap state what the logs cannot show", reads as true of every word; "are written to state" would match what is checked.
  - **To fix:** only the first two kinds, which have a plain remedy. Give the bucket phrases their log ("data events are not enabled on all buckets", "logging is enabled on only some buckets") and the region phrases theirs ("export covers only eu-west-1", "log contains only eu-west-1"). Add the sentences above to `NAMES_NO_GAP` with `code-review F30`. Measure the fair texts again: round 3 has "Logging is enabled on only some buckets" and round 2 has "CloudTrail data events cover a subset of buckets".
- **Status:** accepted-risk: one such sentence in a real report gives at most 2 of 6 or 2 of 7 points with the sample and Wexcombe keys, no careless text passes, and each round of tightening costs fair reports. The spec delta now says "are written to state"

## F31: No findings — fixes of F24 and F26, criteria and trace of hunks, fifth pass [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commits 3219528, d5107e8d, b7fc8248 and af6f8787; git diff main...HEAD, every hunk outside `.aidlc/state/`
- **Issue:** What was checked, beyond F30.
  - **F2 to F6, F11 to F13, F15, F19:** read again against the four keys of HEAD. The words these findings list are gone, longer or tied to their subject, also after af6f8787. Their sentences are in `NAMES_NO_GAP`, the README line of F13 is in place, and the knowledge entry says that a test checks how each word ends and the rest by examples.
  - **F24:** each word it lists is longer.
    - "flow logging was never" and "content logging was never" now end with "enabled", "turned on", "configured" or "set up".
    - The words with "not being" end with "logged", "recorded", "captured", "saved" or "kept".
    - "trail status for the full window remains" ends with "to be confirmed", "unconfirmed" or "unknown".
    - "login in between isn't" ends with "in either", "recorded", "logged" or "shown".
    - Four sentences cite `code-review F24`, and the pattern refuses "never", "being", "remain", "remains" and any word with "n't".
  - **The tests of the fixes:** the brief's result supports them. With the keys of b7fc8248, 12 of 213 cases of `gap-words.test.ts` fail: 8 sentence cases and the ending rule for each of the 4 strict keys. With the keys of af6f8787 all pass. `npm test` exits 0 in three shards with 5,507 tests in 130 files, which is 5,491 plus the 16 new sentence cases. `npm run build` and `npx tsc --noEmit` exit 0 at af6f8787. After af6f8787 only `code-review.md.review.md` changed (`git diff --stat af6f8787 HEAD`).
  - **Criteria:**
    - AC-1 to AC-6 and AC-8: I read the test again in full. Each case calls the built scorer. `NAMED` has three or four sentences for each gap of the four strict keys.
    - AC-9: in the four keys the diff changes only `keywords` lines of gaps, and the checksum test covers all four.
    - AC-10: `git diff --stat main...HEAD` is empty for `larkfield-incident.json`, `score.ts`, `evidence/` and `evaluation/samples/`.
  - **Trace:** every hunk of af6f8787 traces to F24 or F26. The others trace as F7, F14, F20 and F25 say. `tasks.md` still has no task for the Wexcombe key; "Added in review" in `requirements.md` carries it.
  - **Figures in the records:** 0 of 66, 47 of 54 and 9 of 30 (2, 4, 3), for Wexcombe 0 of 16, 9 of 10 and 1 of 10, and "126 to 368" and "71 to 269", agree with the brief in `design.md`, `code-complete.md`, `test-results.md`, `deployment-record.md` and entry 17 of `unattended-stops.md`.
  - **Listed, not counted:**
    - Nothing makes a new key join `STRICT`. The test asks every key for a report in `NO_GAP`, and the README tells the author to add the key to `STRICT` too. A key that is left out is held only to AC-1, as Larkfield is, while the spec delta says "every answer key except that of Larkfield". One case that compares the keys outside `STRICT` with a list of one name would hold it.
    - "whether logging", "whether the trail" and "whether cloudtrail" in `logging-stopped` are doubt tied to its subject, as F4 asked. "We checked whether logging stayed on, and it did." earns that gap, 1 of 6 points. This is the limit that F4 accepts.
    - "no iam activity in the", "has no iam event" and "no consolelogin" in the Wexcombe key also fit a silent log taken for proof. This is the limit that F13 accepts.
  - **Not checked:** `gap-words.json` against the keys word by word; the brief says one script writes both.
- **Suggestion:** None.
- **Status:** open

## F32: No findings — project rules, fifth pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/index.yaml and its layers secure-defaults, accessibility, api-conventions, lessons-digest and changing-or-removing-a-feature; .aidlc/decisions/decision-register.md; .aidlc/context/style-guide.md
- **Issue:** Nothing beyond F33.
  - There is no constitution file.
  - The register has only ADR-0001, on the package `yaml`. af6f8787 adds no dependency, service or constraint, so no entry is due.
  - The test code keeps 2-space indentation and camelCase, with constants in capitals as before.
  - The lessons digest has no entries. Secure defaults, accessibility and API conventions have nothing to apply to.
  - For the guidance on a corrected statement: af6f8787 changed the spec delta, the README, `design.md`, `code-complete.md`, `gap-words.json` and entry 17 of `unattended-stops.md` together with the keys. I found no copy of the old figures "119 to 308" or of "stops at a verb or its denial" in the records I read.
  - Read against the code: the README section, its file list and "Adding a scenario"; `deployment-record.md`, "What is released" and "Known after the release"; both knowledge entries. They agree with the test and the keys, F33 apart.
  - Two tables in `design.md`, "Files" and "The new test", still speak of three AWS keys, as F21 lists. Decision 5 gives the present state.
  - As in the earlier passes, I have no search tool, and I did not read `evidence/*/README.md` or `demo/tour.mjs`.
- **Suggestion:** None.
- **Status:** open

## F33: Three texts say that no gap word ends with a form of "do", and three words of the Wexcombe key end with "did" [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20270101-gap-words-in-older-keys/requirements.md:94, spec delta; evaluation/README.md, "Writing gap words", "No gap word of these keys may end with"; design.md:59; evaluation/__tests__/gap-words.test.ts, "cannot be a word that ends at a denial or an auxiliary verb"
- **Issue:** The spec delta says "A test checks that in those keys no such word ends with 'not', 'cannot', 'never', 'remains' or a form of 'be', 'have' or 'do'". The README and `design.md` say the same. The pattern of the test has "do" and "does" and not "did". "cannot say what they did", "cannot tell what they did" and "no basis to say what they did" are gap words of `what-the-commands-did`, and they end with "did". They are right as words: "did" is the full verb there and the phrase is closed. So the sentence is untrue of the keys, and it says more than the test checks. The pattern also refuses every word that ends with "n't", such as "can't", which the three texts do not say. The guidance `changing-or-removing-a-feature.md` asks that a corrected statement is true in every file that repeats it, and step 6 of the release plan folds the spec delta into `.aidlc/specs/evaluation.md`, where it stays. It is the remainder of F26, and it misleads nobody about a score.
- **Suggestion:** Correct the text, not the keys. Name the endings as the test has them, in all three places: "not", "cannot", "never", "remain", "remains", a word with "n't", or "be", "been", "being", "is", "are", "was", "were", "has", "have", "had", "do" or "does". Or say it shorter: the endings listed in the test. No test can show it, because it is a text. As a `minor` finding it can also be `accepted-risk`, with that reason.
- **Status:** accepted-risk: the spec delta and `design.md` are corrected after this pass. The sentence in the README stays, because it is stricter than the test only for "did", and it misleads nobody about a score

## F34: No findings — compliance, fifth pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** aidlc compliance list
- **Issue:** No pack is installed, according to the brief, so no control applies and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open
