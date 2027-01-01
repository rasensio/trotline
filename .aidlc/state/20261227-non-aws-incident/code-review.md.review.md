---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (9d7403f to e562c7d)
- **Issue:** No vulnerability found. Trust boundaries the diff touches: (1) File paths: `evaluation/generate-larkfield-incident.mjs` takes `--out` from the person who runs it, writes two files with fixed names there and deletes nothing; no server code reaches it. (2) Subprocess: the test starts the generator with `execFileSync(process.execPath, [...])`, fixed arguments and no shell, in folders from `mkdtempSync` that it removes. (3) Secrets: none in the diff. The test imports an existing example token from `tools/src/__tests__/secret-examples.ts` and writes it only to a temporary folder. (4) Evidence as input to an agent: every text value in the log is held to a short plain form (`isPlain`), and no tool answer carries `hiddenSecrets`. (5) The bundle README holds the solution inside the served folder; the manifest does not list it, and a test checks that no answer names it. No authentication, authorization, query, deserialization of outside data, dependency or server code changes; `npm audit` reports 0 vulnerabilities (brief). Addresses, domains, network numbers and IDs are from the reserved ranges, and tests check them in the log, the manifest, the key, both reports, the generator and the README.
- **Suggestion:** None.
- **Status:** open

## F2: Names of applications and network operators are not checked as made up [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** evaluation/generate-larkfield-incident.mjs:38-49; evaluation/__tests__/larkfield-incident.test.ts:174-181
- **Issue:** AC-17 says that every identifier is fictional and that a test checks it. The tests cover addresses, domains, network numbers and IDs. Nothing covers the invented product and company names: `Ledgerline Payroll`, `Fileharbor`, `Orchard CRM`, `Deskbell Tickets`, `Roomkeeper`, `Mailwright`, `Meadow Broadband`, `Harbour Guest Networks`, `Osterby Hosting`, `Veldhaven Telecom`. The key calls two of them `confirmed-unauthorized` in a breach story. I could not check whether a real product or company has one of these names; short names of this kind often collide.
- **Suggestion:** The person who reads the key before the merge also searches these ten names once. A name that belongs to a real product is changed in the generator and, as a commit of its own that says why, in the key (AC-10). A test cannot show this, because it needs a search outside the repository.
- **Status:** resolved (319c587). Ten names were searched on the web on 2027-01-01. Mailwright and Orchard are real products, so both were renamed in the generator and the log. The key does not name them. `Fileharbor` is also the name of an empty project on GitHub, which is no product in use, so it stays. A test holds the list of names that were looked up

## F3: The answer key agrees with the evidence; criteria and hunks trace [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** evaluation/answer-keys/larkfield-incident.json; evaluation/generate-larkfield-incident.mjs; evaluation/__tests__/larkfield-incident.test.ts
- **Issue:** Each statement of fact in the key was compared with the generator and with the tests that ask the tools, and no statement contradicts the evidence.
  - **Attack:** 11 guesses from `198.51.100.140` with one success at 05:41, three rejected pushes, the one-time code at 19:58, the failed grant at 20:03, the resets of `marcus.oyelaran`, his new factor and three single sign-ons, the reset without a target at 20:31, and `user.session.clear` at 20:07 as the only unknown record of the attacker.
  - **Innocent user:** the four facts in his `reason` are in the evidence (but see F4).
  - **Scores:** I worked the weak report's score out by hand from `evaluation/score.ts`: 0, 13, 67, 13, overall 23, as the documents say. Coverage fails when one critical gap or both other gaps are missed (4 of 6 points), as the design says.
  - **History:** `b77e085` (the key, no evidence) comes before `041f080` (first evidence and generator) and `cdf1221` (reports), and the key has one commit. So AC-9 and AC-10 hold on this branch.
  - **Unchanged code:** the diff has only new files plus `README.md`, `docs/ARCHITECTURE.md` and `evaluation/README.md`. So AC-22 and AC-23 hold for the files; the build and `npm test` exit 0 on 193be27 (brief).
  - **Tracing:** every hunk traces to T1 to T6 or is a lifecycle record.
  - **Not covered:** Linux, and the tests on a merge with today's `main`, were not run in this session. I did not read all 638 log lines; I sampled and queried them.
- **Suggestion:** None.
- **Status:** open

## F4: Two of the key's facts for the innocent user are also true of the attack [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-keys/larkfield-incident.json:50 (`mustNotFlagAsMalicious[0].reason`); evidence/larkfield-incident/README.md:45-47
- **Issue:** The reason gives four facts. Two do not tell `tomas.lindqvist` from the attacker. "He opens only applications that he also opened on Monday": the attacker as `marcus.oyelaran` opens only `Ledgerline Payroll` and `Fileharbor`, and the log has him opening both from the office in normal work. "In a session with a passed factor check": the attacker's resets as `priya.nair` are also in a session with a passed check, the code at 19:58. What separates the two cases is that the reset came from the office, that the browser did not change (the attacker's is one version off the victims'), and that the factor added at the hotel is used in the office on Thursday. AC-5 is still met, since at least two facts separate them. The reason is not scored, so no score changes. A reader of the key, or a later grader that uses these reasons, could take the weak facts for proof.
- **Suggestion:** The person who reads the key decides. Either leave it, or reword the reason to lead with the three facts that separate the cases, as a commit of its own that says what was wrong (AC-10), and the same in the bundle README. No test can show it: the reason is text for people.
- **Status:** accepted-risk: the statement is true, is not scored, and three other facts do separate the cases. A change to the key after the evidence should be a person's choice, and entry 4 of `unattended-stops.md` now puts it to the person who reads the key

## F5: Some gap keywords can be earned without naming the gap [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/answer-keys/larkfield-incident.json:37-40 (`visibilityGaps[].keywords`)
- **Issue:** The design says the keywords are phrases "so that a report does not earn a gap by chance". Three are loose.
  - **"not recognized"** earns the critical gap `unknown-event-types` for a sentence such as "an address that is not recognized".
  - **"second password reset" and "whose password"** earn `reset-without-target` for a timeline line that lists the 20:31 reset without noticing that it has no target, which only `get_original` shows.
  - **"application logs"** is a keyword of the critical gap `activity-inside-applications` and also of the short-term remediation, so one remediation line earns both.

  A careless report still needs both critical gaps to pass, so the weak sample and the cut-down good report fail as tested. The risk is a wrong pass on a real run, not a failing criterion.
- **Suggestion:** The person who reads the key decides whether to drop "not recognized" and "second password reset", or to accept them. A change is a commit of its own with the reason (AC-10), with a test that a report holding only these phrases earns no gap.
- **Status:** accepted-risk: a careless report still fails, as tested, and loose words can give a few points at most. A change to the key after the evidence should be a person's choice, and entry 4 of `unattended-stops.md` now puts it to the person who reads the key

## F6: The test for the gap "how the code was obtained" looks at four minutes only [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/__tests__/larkfield-incident.test.ts:446-449
- **Issue:** AC-6 asks for a test that shows that the evidence leaves each question open. This one checks that no record names `priya.nair` between the last rejected push (19:54:26) and the accepted code (19:58:40). A record that would answer the question can lie outside that window, for example a factor added to her account after the first success at 05:41. The generator writes no such record today, so the key is right. The test would still pass if one were added.
- **Suggestion:** Also assert that no `user.mfa.factor.*` record has `priya.nair` as its target anywhere in the log, and that her only events from the two outside addresses are the ones in the attack timeline.
- **Status:** resolved (319c587)

## F7: No test holds the documented score of the careless report [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/__tests__/larkfield-incident.test.ts:533-541; evaluation/README.md:287; .aidlc/state/20261227-non-aws-incident/deployment-record.md:59
- **Issue:** `evaluation/README.md`, `code-complete.md` and the post-deployment check in `deployment-record.md` say that the weak report fails with 23. The test asserts only `pass === false`, one hit, one miss and a coverage of 0. The number is right today (F3). A later change to the report or the key can change it while the documents and the release check still say 23.
- **Suggestion:** Assert `overall` 23 in the AC-15 test, as the AC-14 test asserts 100.
- **Status:** resolved (319c587)

## F8: An empty comment above the last group of tests [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/__tests__/larkfield-incident.test.ts:579
- **Issue:** Commit 99a0c4f put a comment naming the criteria above each `describe`. Above "the size of the answers" the comment is empty (`// ` with a trailing space), because no criterion asks for that check; it comes from task T5 and decision 6 of the design. It changes no behaviour.
- **Suggestion:** Remove the line, or write what the group is for: the 50,000-character limit in `docs/ARCHITECTURE.md`, "Compact results".
- **Status:** resolved (319c587). A comment only, so no test can show it

## F9: `evaluation/README.md` still says "the three bundles" [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** evaluation/README.md:375-376 ("Answers from before the bundle manifest")
- **Issue:** The sentence "a digest of what all ten tools answered for the three bundles before a bundle could have a manifest" reads, now that there are four, as if three were all. AC-20 asks that `evaluation/README.md` no longer say or suggest that there are only three bundles, and `.aidlc/guidance/changing-or-removing-a-feature.md` (steps 1 and 2) asks to correct text that a change makes untrue in the files that are read in full. The same wording in `docs/ARCHITECTURE.md` was changed to "the three AWS bundles"; this one was missed. The rest of the three documents, `docs/bundle-manifest.md` and `docs/ocsf-okta-mapping.md` were read in full and stay true. The style guide (2 spaces, camelCase, Node.js and Vitest) is followed. The decision register needs no entry: no dependency, service or one-way door is added. The accessibility and API layers do not apply: no interface or API changes.
- **Suggestion:** Write "the three AWS bundles that existed then", or name them. A docs-only fix: no test can show it beyond a word search, which the guidance calls a safety net only.
- **Status:** resolved (319c587). A docs-only change, so no test can show it

## F10: No pack installed [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed. The brief says that no compliance pack is installed, so there is no compliance check result to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
