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
