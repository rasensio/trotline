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
- **Status:** accepted-risk: the careless sample and the good report without its gaps still fail, as tested. A report that holds all the loose phrases by chance could reach 83 in the coverage score, above the threshold of 75 (F13). A change to the key after the evidence should be a person's choice, and entry 4 of `unattended-stops.md` now puts it to the person who reads the key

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

## F11: The list of looked-up names leaves out the network operators and the company itself [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** evaluation/__tests__/larkfield-incident.test.ts:183-188; evaluation/generate-larkfield-incident.mjs:38-42, 49-50
- **Issue:** The test added for F2 holds the seven application names only. Three things stay outside it.
  - **Network operators.** `Meadow Broadband`, `Harbour Guest Networks`, `Osterby Hosting` and `Veldhaven Telecom` were among the ten names of F2. No test holds them: the check of plain texts limits only their form and their number. A changed or new operator name passes without a lookup.
  - **The company.** `Larkfield Trading` is the network owner in every record from the office. It was not among the ten names that the status of F2 says were searched. Neither were `Larkfield Mail` and `Larkfield CRM`, which the fix introduced; only the comment at generator line 49 says that they were looked up. Larkfield is also the name of real places, so a real company of that name is possible. I could not check this: I have no web access.
  - **`Fileharbor` stays, although the search found a project of that name.** The key names it as `confirmed-unauthorized`. The decision is recorded only in the status of F2 and in a comment of the generator. The person who reads the key is not told.

  The bundle README and the key both say that everything is fictional, so the harm of a collision is small.
- **Suggestion:** Search `Larkfield Trading` once. Add the values of `asOrg` to the held list in the test, so that a new operator name also fails until somebody looks it up. Add one line on `Fileharbor` to entry 4 of `unattended-stops.md`, because a rename would change the key (AC-10).
- **Status:** resolved (5f90bcc). A search for `Larkfield Trading` found no company of exactly that name, only others with Larkfield in it. A search for `Larkfield CRM` found nothing. `Larkfield Mail` and `Larkfield Wiki` were not searched on their own; they are the made-up company's own names. The test now holds the operators and the company, and entry 4 names `Fileharbor`

## F12: Re-review: the fixes in 319c587 hold, and the whole change was read again [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff main...HEAD` (9d7403f to 3906a72); commit 319c587
- **Issue:** The whole change was read again from the merge base. The build and `npm test` exit 0 on 3906a72, with 120 files and 4,719 tests, and `npm audit` reports 0 vulnerabilities (brief).
  - **F2, confirmed.** The generator now writes `Larkfield Mail` and `Larkfield CRM`. `git diff main HEAD -S` finds `Mailwright` and `Orchard` in no file but this one. The test at line 183 cites `code-review F2`, and the brief says that it fails on the log from before the fix. See F11 for what it leaves out.
  - **The log changed in names only.** The fix changes one line of the generator, the names do not feed the random numbers, and the AC-12 test ties the committed log to the generator. The brief says that the log is otherwise equal record for record. I did not compare the 147 changed lines myself.
  - **The key is untouched.** `git log -- evaluation/answer-keys/larkfield-incident.json` still has only `b77e085`, so AC-9 and AC-10 hold and "Changes to the key: none" stays true.
  - **F6, confirmed.** Lines 456 to 462 assert that no `user.mfa.factor.*` record anywhere targets `priya.nair`, and that she passes exactly one factor check from an address of the attack, at 19:58. The test cites `code-review F6`. It passes before the fix too, as the finding said: it closes a hole in a test.
  - **F7, confirmed.** Line 552 asserts `overall: 23` and cites `code-review F7`.
  - **F8 and F9, confirmed.** The comment at line 594 now says why the group exists. `evaluation/README.md` says "the three AWS bundles". Neither can have a test, as their statuses say.
  - **F4, the reason holds.** The statement is true, the reason is not scored, and entry 4 of `unattended-stops.md` describes the point correctly.
  - **F5, the reason holds in part.** The choice belongs to a person and entry 4 names the four phrases. The size of the effect is understated: see F13.
  - **Tracing.** The hunks of 319c587 trace to F2 and F6 to F9. The line added to entry 11 of `unattended-stops.md` is a lifecycle record.
  - **Project rules.** Nothing new: no dependency, no register entry needed, and the style guide is followed.
- **Suggestion:** None.
- **Status:** open

## F13: The record tells the person that loose gap words give "a few points"; they can pass the coverage score alone [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-non-aws-incident/unattended-stops.md:38 (entry 4, second point); the status line of F5 in this file
- **Issue:** The status of F5 says that "loose words can give a few points at most". Entry 4 tells the person who decides that a report can "get a few points too many". Both understate what `evaluation/score.ts:35-68` does with this key. The four gaps weigh 2, 2, 1 and 1, and the coverage score needs 75.
  - "application logs" earns `activity-inside-applications`: 2 of 6, which is 33 points. It is also a short-term remediation keyword of the same key, so a report that gives the expected remediation earns this gap.
  - "not recognized" earns `unknown-event-types`: 2 of 6, another 33 points.
  - "second password reset" or "whose password" earns `reset-without-target`: 1 of 6.

  Together that is 5 of 6, a coverage score of 83, which passes. So a report that names no gap can pass the one score that exists to fail such a report. The two tested reports still fail, because neither holds these phrases outside the gap section. The risk is to the runs of the next backlog item, and the person is asked to accept it on a wrong size.
- **Suggestion:** Correct the second point of entry 4 and the reason of F5: each loose phrase of a critical gap is worth 33 of 100 coverage points, and the three together reach 83, above the threshold of 75. Whether to change the key stays the person's choice. A records-only correction, so no test can show it.
- **Status:** resolved (5f90bcc). A correction of records only, so no test can show it

## F14: On the merge with main, two tests failed in a copy without a git repository [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** the merge of 3906a72 with `main` (d182320); `catalog-data.test.ts` and `catalog-update.test.ts` (20261227-attack-catalog/AC-7)
- **Issue:** Unconfirmed: `npm test` on a copy of the merge, without a git repository, had 2 failed and 4,897 passed tests; the build passed (brief). `npm test` in a checkout of the merge that has its git repository settles it; the brief says that this run is not finished. What points to the copy and not to the change:
  - Both files belong to another instance, and this change touches neither.
  - `git diff HEAD...main` shows no catalog file changed on `main`.
  - `npm test` exits 0 on 3906a72, with a repository.
  - The Larkfield tests are among those that passed on the merge. They import `secret-examples.ts` and rely on the hiding of secrets, both of which `main` changed.

  None of this proves the cause. Step 1 of the release plan requires a passing run after the merge.
- **Suggestion:** Take the result of the run with a git repository. If the two tests pass, set this resolved with that result: no code change and no test is needed. If they fail, find the cause before the pull request is opened.
- **Status:** resolved (3906a72, no change needed). In the same copy with a git repository, all 4,899 tests in 121 files pass. The two tests ask git, and the first copy had none

## F15: Re-review, third pass: no vulnerability, and F2 and F11 hold [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (9d7403f to 32336bc); commits 319c587 and 5f90bcc
- **Issue:** No vulnerability found. The whole change was read again from the merge base. `npm audit` reports 0 vulnerabilities on d3cc739, and no dependency changed since (brief).
  - **Trust boundaries.** They are those of F1. The commits after 3906a72 add one assertion to a test, change one comment in the generator, re-wrap one sentence in `evaluation/README.md` and change lifecycle records. None touches a file path, a subprocess, a secret, a query, or input from outside. The diff holds no secret.
  - **F2, confirmed (319c587).** The generator writes `Larkfield Mail` and `Larkfield CRM`, and the key does not name them. The test at `evaluation/__tests__/larkfield-incident.test.ts:183-187` holds the seven application names and cites `code-review F2`.
  - **F11, confirmed (5f90bcc).** Lines 188 to 190 of the same test hold the five values of `asOrg`, `Larkfield Trading` included, and cite `code-review F11`. The assertion compares with a fixed list, so it cannot pass on an empty match, and a new operator name fails until somebody adds it. It passes on the log from before the fix too: it closes a hole in a test. Entry 4 of `unattended-stops.md` (line 39) names `Fileharbor` and says that a rename changes the key.
  - **What F11 leaves, and I judge needs no change.** The list in the test is named `lookedUp`, and its comment says that a name is looked up before it is added. `Larkfield Mail` and `Larkfield Wiki` were not searched on their own, as the status of F11 says. The comment at `evaluation/generate-larkfield-incident.mjs:49-50` says this correctly: the names with Larkfield are the company's own. I have no web access and could not repeat any search.
  - **Sampled.** Lines 84 to 125 of the log: addresses, network numbers, domains and IDs are of the reserved or made-up forms that the tests require.
- **Suggestion:** None.
- **Status:** open

## F16: Re-review, third pass: F6 to F9, F13 and F14 hold, and the reasons of F4 and F5 stand [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `git diff main...HEAD` (9d7403f to 32336bc); commits 319c587, 5f90bcc, 6da784c and 32336bc
- **Issue:** The whole change was read again from the merge base. `npm run build` and `npm test` exit 0 on 32336bc, with 120 files and 4,719 tests (brief).
  - **F6, F7, F8 and F9, confirmed (319c587).** Nothing changed them since F12. The test lines are now 459 to 465 (F6), 554 to 555 (F7) and 597 (F8).
  - **F13, confirmed (5f90bcc).** I worked the numbers out again from `evaluation/score.ts:35-68` and the key. The gaps weigh 2, 2, 1 and 1. So a critical gap is 33 of 100, another one is 17, and 5 of 6 is 83, above 75. Entry 4 of `unattended-stops.md` (line 38) and the status of F5 now say this. `git log -S"a few points"` finds the old wording only in the two commits that wrote it and the one that removed it; it stays only as a quote in the Issue of F13. A correction of records, so no test can show it.
  - **F14, confirmed.** The merge of 3906a72 with d182320 in a copy with a git repository: exit 0, 121 files, 4,899 tests (brief). No code changed, so the commit in the status is the one that was tested, not a fix.
  - **The merge with today's `main`.** A copy of the merge with origin/main at 988fa5d had no conflict: exit 0, 123 files, 4,905 tests (brief). The branch was then at 6da784c, and 32336bc changes only `deployment-record.md`. Step 1 of the release plan says the same. I read what `main` changed in `README.md`, `docs/ARCHITECTURE.md` and `evaluation/README.md`: after the merge, no sentence of this change becomes untrue.
  - **F4, the reason stands.** The statement in the key is true and is not scored, and entry 4 puts it to the person.
  - **F5, the reason stands.** It now gives the real size of the effect. The choice is with the person.
  - **The key is untouched.** `git log -- evaluation/answer-keys/larkfield-incident.json` has only b77e085, before 041f080. AC-9 and AC-10 hold, and "Changes to the key: none" stays true.
  - **Tracing.** The hunks of 5f90bcc trace to F11 and F13. 6da784c moves one word up a line in the sentence that F9 corrected (T5) and changes no text. 32336bc and d3cc739 change lifecycle records only.
  - **Not covered.** Linux was not run. I read 42 of the 638 log lines, not all.
- **Suggestion:** None.
- **Status:** open

## F17: Each person who "forgot" a password had signed in with it earlier that day [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/generate-larkfield-incident.mjs:216-235 (`forgotten`), 181-186 (`workday`); evidence/larkfield-incident/okta-system-log.jsonl:104-124
- **Issue:** `forgotten` is written apart from `workday`. All five people who forget a password (`clara.novak`, `hanna.brandt`, `jonas.weber`, `ruth.adeyemi`, `samir.patel`) are in `STAFF`, so each signs in with success on the same morning. The earlier session is not ended, and goes on after the reset.

  In the log, `clara.novak` on 2026-12-07:
  - 12:51 she signs in, and passes the factor check at 12:52, in one session.
  - 13:20 she fails twice in a second session.
  - 13:31 `ines.cabral` resets her password.
  - 13:35 she signs in, in the second session.
  - 13:36 the first session opens `Larkfield Mail`.

  No criterion fails: AC-4 asks only for failed sign-ins and changes by an administrator. No score changes. The key does not depend on it, and the attacker's reset of `marcus.oyelaran` follows the same pattern, so it does not give the attack away. The risk is in the runs of the next backlog item. A careful agent can take one of these five for a second suspicious user, and the key does not name them as benign. The README of the bundle lists how the log differs from a real one, and does not list this.
- **Suggestion:** The person who reads the key should know it; it can be accepted as it is. A cure in the generator changes the random numbers for every later record, so the whole log and perhaps the facts of the key would change (AC-10). I do not suggest that now. If the text is changed, one line under "How close it is to a real log" in `evidence/larkfield-incident/README.md` is enough. No test can show it: the tests cannot say what a real person would do.
- **Status:** accepted-risk: no criterion, score or answer depends on it, and a cure would rewrite the log. Entry 4 of `unattended-stops.md` puts it to the person who reads the key, and the release plan names it

## F18: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change; `.aidlc/guidance/secure-defaults.md`, `.aidlc/guidance/changing-or-removing-a-feature.md`, `.aidlc/guidance/lessons-digest.md`, `.aidlc/decisions/decision-register.md`, the style guide
- **Issue:** Nothing new to report.
  - **Decision register.** The change adds no dependency, service or one-way door, so ADR-0001 is not touched and no entry is needed.
  - **Changing a feature.** `README.md`, `docs/ARCHITECTURE.md` and `evaluation/README.md` say four bundles, or "the three AWS bundles" where they mean the old ones (F9). The correction of F13 reached every copy in the records of this instance.
  - **Style guide.** The new lines use 2 spaces and camelCase, with Node.js and Vitest.
  - **Lessons digest.** It has no entries.
  - **Not applicable.** The accessibility and API layers: no interface or API changes. There is no constitution.
  - **Not run.** The project has no lint or docs check (brief).
- **Suggestion:** None.
- **Status:** open

## F19: No pack installed [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed. The brief says that no compliance pack is installed, so there is no check result to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
