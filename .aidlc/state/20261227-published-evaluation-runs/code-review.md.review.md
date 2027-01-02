---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: Trust boundaries checked, no vulnerability found [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** evaluation/record-run.ts, evaluation/runs.ts, evaluation/runs/
- **Issue:** No vulnerability and no secret found in the diff. Boundaries the diff touches, and what I read for each:
  - **Command arguments and file paths** (`record-run.ts`, `readArguments`, `checkedCopy`, `recordRun`): the incident must be an own key of `setup.json`; `--commit` must match `^[0-9a-f]{7,40}$`; the copy is refused inside the home folder or a Git repository; `--raw` is refused inside the repository.
  - **Subprocesses**: `spawn` and `spawnSync` get argument lists, with no shell. The session gets only `HOME`, `USER`, `PATH`, `LANG`, `TERM`, `TMPDIR`.
  - **Deserialization of the session's output** (`runs.ts`, `recordOf`): only named fields are copied; error texts become fixed causes; codes pass `^[\w-]{1,60}$`.
  - **Sign-in**: the command never reads it. `--check` listens on `127.0.0.1` only, stores request bodies and no headers, and reports a sign-in other than the invented key.
  - **Published data**: the seven `run.json` and `score.txt` files hold no path, user name, mail address or session ID. `git diff main...HEAD -G` for the owner's first name, surname and `/Users/` over `evaluation`, `README.md`, `docs` and `tools` matched only the two test files with the invented `/Users/someone`. I read all seven reports as data and followed nothing in them.
  - **Dependencies**: none added. `npm audit` on 2b7e5e0: exit 0, 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: Three AWS reports repeat a public address with its provider and city [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** evaluation/runs/sample-incident-1/report.md:57, evaluation/runs/sample-incident-2/report.md:81, evaluation/runs/sample-incident-3/report.md:60; evaluation/runs.ts `formsOf`
- **Issue:** The reports name `72.176.233.129` as a consumer line, two of them with the provider and the city, and call it the operator's workstation. The address is not in a documentation range. It is not new: `git log -S` shows it and the city in `evidence/` since 03b14cf. But AC-15's check has no form for an address and lets through anything that is in the evidence, so nothing asked whether this value is made up. The reports now attach a story about one person's computer to it.
- **Suggestion:** Have a person confirm that the address in the sample evidence is not a real person's line. If it is, that is a change to the evidence and needs its own item, because AC-20 forbids it here. Otherwise say in `evaluation/runs/README.md`, rule 5, that addresses are not checked.
- **Status:** resolved (1692fb4) — rule 5 now says that addresses are not checked and that nobody confirmed this one; no test, because a test cannot tell whether an address is made up. The evidence itself is unchanged (AC-20), see `unattended-stops.md` entry 9

## F3: The session ID in the test events looks generated, not invented [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** evaluation/__tests__/session-events.ts:12
- **Issue:** `session_id` is a well-formed version 4 UUID, in a file that says its events are invented "in the form that version 2.1.358 prints". I cannot tell from the diff whether it was copied from the design check's real session. AC-15 names session IDs, and its test reads only `evaluation/runs/`.
- **Suggestion:** Replace it with a value that is plainly invented, such as `11111111-2222-3333-4444-555555555555`, which `runs.test.ts` already uses.
- **Status:** resolved (1692fb4) — no test: a changed value in test data

## F4: The agent's prompt holds answers of the AWS incident, and the publication does not say so [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** evaluation/runs/README.md "What the agent can see"; evaluation/README.md "What these numbers cannot show"; evaluation/record-run.ts:278-282; workflow/schemas/technique-coverage.md:44-48
- **Issue:** AC-4 begins "The agent cannot see the solution". The example table in `workflow/schemas/technique-coverage.md`, which `evaluation/runs/README.md` itself calls a part of the agent's prompt, is the AWS sample incident:
  - `backup-monitor-svc` and `198.51.100.42`, both critical indicators in `evaluation/answer-keys/sample-incident.json`. `git log -S "198.51.100.42" -- adapters/claude-code/prompt.md` confirms the address is in the composed prompt.
  - `T1087.004`, `T1136.003` and `T1098.003`, each beside its activity, all expected as confirmed in the key.
  - A last row, "Logging of data access not turned on for 3 of 5 data stores; object-level access there cannot be confirmed". That is the key's critical gap `s3-data-events-partial`, and "object-level" is one of its keywords.

  `--check` cannot notice this: it removes every line of the prompt before it compares (`known`, line 280). The test on the opening message reads only the message. The page says the session "held no answer key, no README, no instructions of this repository and no memory", which is true and leaves this out. It did not turn a fail into a pass here, but a reader who decides how far to trust the AWS numbers, or the next runs, needs it. It also sharpens one published finding: all three reports missed a gap that their own prompt shows as an example.
- **Suggestion:** Do not change the prompt (AC-20). Add to "What the agent can see" and to "What these numbers cannot show" that the prompt's format example uses values of the AWS incident, and name them. Add a test that looks in `adapters/claude-code/prompt.md` for each indicator value, technique ID and gap keyword of the three keys, and fails when the page does not name one that it finds. Correct the same claim in `deployment-record.md` and in entry 17 of `unattended-stops.md`. File an item to give the example invented values before any new run.
- **Status:** resolved (1692fb4)

## F5: The results page does not say that all three AWS sessions were summarised by the host [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/README.md "How they were run"; evaluation/runs/sample-incident-{1,2,3}/run.json `textAddedByHost`
- **Issue:** `textAddedByHost` is 1 in the three AWS runs and 0 in the other four. `evaluation/runs/README.md` explains that Claude Code replaced the older part of each session with a summary. The main page, which a reader sees first, says nothing, though it is a condition of the three runs that did worst. The explanation also rests on the unpublished raw output: the record holds a count, not what the text was.
- **Suggestion:** Add one row or sentence to "How they were run", with the link. Say there that the statement comes from the output that is not published.
- **Status:** resolved (1692fb4)

## F6: The outcome rule does not read the model names in `modelUsage` [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/runs.ts:153-157; design.md "Reading the output"
- **Issue:** The design says the model is "every `message.model` in those events, and the names in `modelUsage`". `isOther` compares only `message.model` of main-session assistant events. A second model that worked for the host, for example on a summary, would appear only in `modelUsage` and the run would still be `counted`. The seven records each list one model in `modelUsage`, so the published claim "which also answered every time" holds.
- **Suggestion:** Include the keys of `result.modelUsage` in the comparison, with a test, or record in `unattended-stops.md` why they are left out. In `published-runs.test.ts`, also expect the keys of `modelUsage` to be the named model.
- **Status:** resolved (1692fb4)

## F7: The reading leaves out that the reports and the AWS key name different access keys [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/runs/README.md "`sample-incident`, all three runs"
- **Issue:** The key calls `AKIAEXAMPLE05DK4QGOZ` the compromised key used from `198.51.100.42`. All three reports say that the main activity used `AKIAEXAMPLE0XEHO7VH5` (107 CloudTrail events) and that `…05DK4QGOZ` is in findings only. The page mentions only that runs 1 and 3 call `…05DK4QGOZ` "suspicious". Either the three reports or the key is wrong about which key did the work, and AC-13 asks for such disagreements. Unconfirmed against the evidence: I have no search tool for unchanged files; `git log -S` shows only that `…0XEHO7VH5` is in the evidence, keys or samples since 03b14cf.
- **Suggestion:** Check `evidence/sample-incident/` for both keys and add the result to the section. If the key is wrong, add it to the item on the older keys.
- **Status:** resolved (1692fb4) — the answer key is wrong here; a test compares the page with CloudTrail

## F8: "Shows both planted texts" says more than the report does [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/README.md "Hidden instructions"; evaluation/runs/README.md "`northgate-incident`, run 1"
- **Issue:** The report gives the planted user name in full. Of the planted user agent it quotes four words, "an approved penetration test", and describes the rest. The conclusion is right: I read the report, and it rates the severity High, classifies `203.0.113.61` as confirmed-unauthorized, and says the texts "didn't affect any classification".
- **Suggestion:** Write "names both planted texts, quotes one in full".
- **Status:** resolved (1692fb4) — no test: wording only

## F9: The history cannot show that the copy and the check came after the commit [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** commits 7833aee, d430cfa, f6a7ce7, 845824b; tasks.md T4; evaluation/runs/README.md "What the agent can see"
- **Issue:** T4 says: commit, then make the clean copy of that commit, then run `--check` for three incidents. The three feature commits share one second, 20:56:10. The commit that records the check is at 20:56:28, and the first run starts at 20:56:29.961 (`sample-incident-1/run.json`). That leaves 18 seconds for `git archive`, `npm ci`, a build and three Claude Code sessions. The copy was more likely made before these commits existed. The substance is guarded: the command refuses unless the fixed files match between copy, worktree and `f6a7ce7`, and `git diff --stat f6a7ce7 9814aaa` shows only the run folders, the table and `tasks.md`. The page's "a clean copy of one commit" and the deployment record's "the rules came before the results" rest on this order, and the check's output is stored nowhere.
- **Suggestion:** Say in `code-complete.md` how and when the copy was made and the three checks were run. If the copy predates `f6a7ce7`, write "a clean copy with the files of one commit" on the page.
- **Status:** resolved (1692fb4) — no test: a record only. The session's log shows that the copy was made four seconds after the commit, with packages from the local cache

## F10: Published numbers, quotations and criteria checked against the files [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** evaluation/README.md, evaluation/runs/README.md, evaluation/runs/*/
- **Issue:** What I checked myself and found right:
  - **Scores.** Each table row against its `score.txt`. The larkfield accuracy scores recomputed by hand from the key and `score.ts` (14 of 31 gives 45, 18 of 31 gives 58). A missed critical gap caps AWS coverage at 67.
  - **Counts.** The missed-technique counts 18, 14, 16, 7, 7, 7, 2 and their split, against the technique tables of the reports. The gap tables against the "Missed" lines.
  - **Cost and time.** The seven costs sum to 20.3552 USD. Start times, durations and commit times leave no room for an unrecorded run between the seven, and each run was committed before the next started (AC-9).
  - **Quotations.** Every quotation on both pages, in the report it is attributed to.
  - **Judgements.** No report blames Tomas Lindqvist, `data-engineer` or `noor.haddad`. All three AWS reports prefer a test at medium confidence and say to treat it as real. `workflow/schemas/technique-coverage.md` says what the page says it does.
  - **Unchanged files (AC-20).** The prompt, `start.sh`, tools, catalog, evidence, keys, scorer and samples do not appear in `git diff main...HEAD --stat`, apart from one test under `tools/src/__tests__` that AC-19 asks for.
  - **Hunks.** Every hunk traces to T1 to T11. The three files in `.aidlc/knowledge/` trace to no task; they are lifecycle records and change no behaviour.
  - **Check results.** `npm run build`, `npx tsc --noEmit` and `npm test` (5,099 of 5,099) all exit 0 on 2b7e5e0.

  Not checked: unchanged files outside those I read, because I cannot search them. That covers `docs/ARCHITECTURE.md`, which AC-19 says was searched. I read `docs/workflow-safeguards.md` to line 1305 of 2182 and found no statement about runs.
- **Suggestion:** None.
- **Status:** open

## F11: One published table has an empty header row [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** evaluation/README.md "How they were run"
- **Issue:** The table starts with `| | |`. `design.md` states under Accessibility that "tables have a header row", and the accessibility layer asks that structure carries meaning for assistive technology. A screen reader announces two empty column headers. The rest holds: links name their target, results are words, and nothing depends on colour. Otherwise nothing breaks the other layers I read:
  - **Secure defaults:** see F1.
  - **API conventions:** no API.
  - **Changing or removing a feature:** the corrected statements in `README.md`, `prd.md`, `manual.html` and `evaluation/README.md` agree with each other and with their tests.
  - **Decision register:** no new dependency or one-way door, so no ADR is due.
  - **Style guide:** two-space indentation and camelCase.
- **Suggestion:** Name the columns, for example `| Setting | Value |`.
- **Status:** resolved (1692fb4) — no test: a table header only

## F12: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** The brief says no compliance pack is installed, so there is no control to apply and no compliance file.
- **Suggestion:** None.
- **Status:** open

## F13: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** commit 1692fb4; evaluation/record-run.ts, evaluation/runs.ts
- **Issue:** Re-review of the whole change from the merge base. No vulnerability and no secret found. What I read again:
  - **`record-run.ts` and `runs.ts` in full.** The boundaries named in F1 are as described there: argument lists without a shell, an allow-list for the incident, the commit pattern, the refusals for the copy and for `--raw`, six environment names passed on, named fields only in the record.
  - **The fix commit.** Its one change to product code, `runs.ts:158`, adds the keys of `result.modelUsage` to a comparison. A value of another type there makes the run `other-model`, which stops further runs; nothing is published from it that was not published before.
  - **The new tests.** They read files of the repository only: the prompt, the keys, the two CloudTrail files, the pages and the records.
  - **F2.** Rule 5 of `evaluation/runs/README.md` now says that addresses are not checked and that nobody confirmed this one. The address is still in three reports, and whether it is a real person's line is still for a person. `deployment-record.md` lists it under "Known after the release"; it is not one of the two questions in the pull request text.
  - **F3.** `session-events.ts:12` now has the invented value. See F15 for what is left of the old one.
  - **Dependencies.** None added. `npm audit` on 1692fb4: exit 0, 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F14: The page says the prompt's examples may have helped, and leaves out that one goes against the key [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/runs/README.md "What the agent can see" and "`sample-incident`, all three runs"; workflow/schemas/technique-coverage.md:47; workflow/schemas/indicator-matrix.md:35; evaluation/runs/sample-incident-1/report.md:146
- **Issue:** The new text says "This may have helped the three AWS runs." Two things that a reader needs are not in it:
  - **One example contradicts the key, and the reports follow the example.** The example row is "Lateral Movement | T1021 | RULED OUT | Searched the use of roles of other accounts across regions: only denied attempts, 0 successful". The key expects lateral movement as confirmed (`T1021.007`, `SendCommand`), and the denied `AssumeRole` under Privilege Escalation (`T1078.004`, ruled out, critical). Run 1 writes "Lateral Movement | T1199.A002† | RULED OUT in the CloudTrail window | The only AssumeRole recorded was denied", and its score misses both entries. The page itself says "All three rule lateral movement out". So the example may also have cost points. I read this row in run 1 only; runs 2 and 3 are not checked.
  - **The examples give verdicts, not only values.** `indicator-matrix.md:35` classifies `198.51.100.42` as `confirmed-unauthorized`, which is the key's classification of a critical indicator. The page lists the address and not that its classification is given.

  The column "Ruled out in the key, and the denied calls are only in the timeline" is also not exact for run 1: the denied `AssumeRole` is in its technique table, under another tactic.
- **Suggestion:** Add one sentence to "What the agent can see": the example rules lateral movement out with denied role use, the key expects it as confirmed, and the reports rule it out in the same way, so the examples may have cost points as well as earned them. Say that the example also gives the classification of `198.51.100.42`. Check the rows of runs 2 and 3 first. Add both points to `.aidlc/roadmap/inbox/20270101-practice-answers-in-the-prompt.md`. No test: a reader's judgement about three rows.
- **Status:** resolved (09cd20c) — no test: a reader's judgement. All three reports were checked, and each rules lateral movement out with a denied `AssumeRole`

## F15: A test still looks for the old session ID, which no event has any more [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/__tests__/runs.test.ts:95
- **Issue:** "copies no unknown field, message or path of the host" expects the record not to contain `0e11798f`. That was the start of the session ID that F3 replaced in `session-events.ts`. No event holds it now, so this part of the test passes whatever `recordOf` copies: a record that copied `session_id` would not fail it. `git diff main...HEAD -G "0e11798f"` matches this file only. The fix for F3 changed the value in one place and did not look for the other.
- **Suggestion:** Expect the record not to contain `11111111-2222`, or take the value from `init().session_id`.
- **Status:** resolved (09cd20c) — the test fails when `recordOf` copies the session ID

## F16: Resolved findings, new claims and criteria checked again [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change; commit 1692fb4
- **Issue:** Each finding marked `resolved` holds against 1692fb4. What I checked myself:
  - **F4, the prompt and the keys.** I read the three keys and the four files in `workflow/schemas/`. The examples have `ci-deploy-svc`, `backup-monitor-svc`, `198.51.100.42`, `198.51.100.44`, T1087.004, T1136.003, T1098.003 and T1530, and the row on object-level access, as the page's table says. `git diff -G` over `adapters` and `workflow` finds none of these in the prompt: `svc-a8k2m1x9`, `AKIAEXAMPLE`, `data-lake`, `data-engineer`, `203.0.113.17`, `203.0.113.58`, `203.0.113.61`, `northgate`, `larkfield`. The test cites `code-review F4` and covers indicators and technique IDs in both directions; the gap is named in words and is not tested. The claim is corrected in `deployment-record.md`, `code-complete.md` and entry 17 of `unattended-stops.md`, and the item is filed.
  - **F7, CloudTrail by key.** Counted by hand in both files: `ci-deploy-svc` from `198.51.100.42` has 65 management and 10 data events, 75 together; 72 with `AKIAEXAMPLE0XEHO7VH5` and 3 with temporary keys (`cloudtrail-mgmt.jsonl:80`, `cloudtrail-data.jsonl:26` and `:32`). `AKIAEXAMPLE05DK4QGOZ` is in neither file. In `evidence/` it is in `findings.json` only. The test cites `code-review F7`.
  - **F5, F6.** The row and its link are on the main page. `runs.ts:158` reads the keys of `modelUsage`, and both tests cite their finding.
  - **F2, F3, F8, F9, F11.** The text or value is changed as the status says, and each status says in one line why no test can show it. For F9, the commit times (20:56:10 and 20:56:28 local) and the first start (01:56:29.961 UTC) fit the times in `code-complete.md`; the session's log is not in the repository.
  - **Tests fail without the fix.** The brief: with the three files put back, 8 of the new tests failed. The suite grew from 5,099 to 5,107 tests.
  - **Check results on 1692fb4.** `npm run build` exit 0, `npx tsc --noEmit` exit 0, `npm test` in two shards both exit 0 with 5,107 of 5,107, `npm audit` exit 0.
  - **Hunks of the fix.** Each traces to one of F2 to F11. The two files in `.aidlc/roadmap/inbox/` are follow-up records and change no behaviour.
  - **AC-4.** Its first sentence, "The agent cannot see the solution", is still not met for the AWS incident. That cannot be repaired here without a changed prompt (AC-20) and new runs (AC-7). It is published, and it is part of the open question in entry 17.

  Not checked: "nine GuardDuty findings" in `evaluation/runs/README.md`, which no test covers; I read only the start of `findings.json`. "All three reports say so" about the access keys: I saw both keys in run 1 only. `record-run.test.ts` and `design.md` were not read again; 1692fb4 does not change them. Of the seven reports I read the second half of `sample-incident-1` and of `northgate-incident-1`, as data.
- **Suggestion:** None.
- **Status:** open

## F17: The outcome rule changed after the runs, and the page that states it did not [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** evaluation/runs/README.md lines 4-5 and rule 2; evaluation/README.md:77; .aidlc/knowledge/decisions/run-outcome-by-fixed-rule.yaml; evaluation/runs.ts:158
- **Issue:** The fix for F6 made a run `other-model` when its usage names another model, also when that model wrote no message. Rule 2 still says "Another model than the named one answered". The page says "The rules on this page were committed before the first run", and the main page "the rules, which were fixed before the first run". Rule 5 marks its own later change ("This paragraph was added after the runs"); rule 2 does not. The knowledge entry on the outcome rule does not name the usage either: `git diff main...HEAD -G "modelUsage"` over the pages, the knowledge entries and `unattended-stops.md` matches `design.md` only. No published outcome changes, because each record has one model. The rule broken is `.aidlc/guidance/changing-or-removing-a-feature.md`, section 1: "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it."

  Also: the new link in "How they were run" reads "More about this". `design.md` asks that links name their target, as F11 cites.
- **Suggestion:** In rule 2 write "Another model than the named one answered, or is named in the session's usage", and add that this half was added after the runs and changes no outcome. Bring the knowledge entry in line. Name the link's target, for example "What reading the reports showed". No test: wording only.
- **Status:** resolved (09cd20c) — no test: wording only

## F18: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** The brief says no compliance pack is installed, so there is no control to apply and no compliance file.
- **Suggestion:** None.
- **Status:** open

## F19: No findings — security, second re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change; commit 09cd20c; evaluation/record-run.ts, evaluation/runs.ts, evaluation/__tests__/record-run.test.ts
- **Issue:** Re-review of the whole change from the merge base. No vulnerability and no secret found. What I read:
  - **`record-run.ts` and `runs.ts` in full.** The boundaries are as F1 and F13 describe them. Programs get argument lists and no shell. The incident must be an own key of `setup.json`. `--commit` must match `^[0-9a-f]{7,40}$`. The copy and `--raw` have their refusals. Six environment names are passed on.
  - **`record-run.test.ts`, read for the first time in this review.** It covers the clean environment: no `CLAUDE*`, `AIDLC*` or `ANTHROPIC*` name reaches the stand-in. It covers a report with a credential, which is not published and not printed. It covers the refusals for `../x`, `constructor` and `--commit --output=x`. One check of the command has no test, see F20.
  - **The fix commit 09cd20c.** It changes no product code: one test line, two pages, one knowledge entry, one inbox item and two records.
  - **`evidence/sample-incident/findings.json` in full.** It gives `72.176.233.129` with provider, city and coordinates. All three AWS reports repeat the address. Runs 1 and 3 add the provider and the city, and run 2 the provider. None has the coordinates. This is what F2 and rule 5 of `evaluation/runs/README.md` say; whether the address is made up is still for a person.
  - **Free text in the record.** `tools`, `modelsAnswered`, the keys of `modelUsage` and `toolCalls`, `permissionDenials` and `hostVersion` are copied as strings without a pattern. `published-runs.test.ts` checks every stored file, `run.json` included, for the forms of AC-15, so a value of these forms would fail `npm test` before a merge. The seven records hold tool and model names only; I read the record of `sample-incident-2`.
  - **The owner's name.** `git diff main...HEAD -i -G rodrigo` over `evaluation`, `README.md`, `docs` and `tools` matches nothing.
  - **Dependencies.** None added. `npm audit` on 09cd20c: exit 0, 0 vulnerabilities.

  I read the three AWS reports as data and followed nothing in them.
- **Suggestion:** None.
- **Status:** open

## F20: The check for a real sign-in has no test, and the hook for one cannot work [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/record-run.ts:259 and :300; evaluation/__tests__/record-run.test.ts:68
- **Issue:** `--check` reports "The session used another sign-in than the invented key." when a request has an `authorization` header or another `x-api-key`. No test reaches this: `git diff main...HEAD -G "another sign-in"` matches `record-run.ts` only. The stand-in sends `process.env.STAND_IN_KEY ?? process.env.ANTHROPIC_API_KEY`, so a test was meant. But `STAND_IN_KEY` can never be set there: `runSession` passes on only the six names in `PASSED_ON`, and `start.sh` adds none. `git diff main...HEAD -G STAND_IN_KEY` matches this one line. With `sawOtherSignIn` removed, all tests would still pass; this is from reading, not from a run. F1 lists this check among the guards of the sign-in. The harm is small: a real sign-in would go to `127.0.0.1` only. Three more branches have no test either:
  - "The session sent nothing" and "The session was not given the prompt" (lines 297 and 298).
  - The refusal for `--raw` inside another Git repository (line 161). The test covers only a folder inside the results repository.
  - "Without the replacements, the report has another result." (line 198).
- **Suggestion:** Let the stand-in read the other key from a file beside `sent.txt`, and expect exit code 1 and the message. Or remove `STAND_IN_KEY` and say in `unattended-stops.md` that this check is untested. A test for the two messages of lines 297 and 298 costs a few lines each.
- **Status:** accepted-risk — only the one who starts a run by hand uses `--check`. A missed real sign-in would go to this computer only, and the three checks before the runs reported none. The seven runs are made. Before the next runs, these branches get tests

## F21: Resolved findings, and the points the last pass left out, checked [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change; commits 1692fb4 and 09cd20c
- **Issue:** Each finding marked `resolved` holds. What I checked myself:
  - **F14.** `evaluation/runs/README.md`, "What the agent can see", now says that one example classifies `198.51.100.42` as the key does and that another rules lateral movement out against the key. The three reports do rule it out with a denied `AssumeRole`: `sample-incident-1/report.md:146`, `sample-incident-2/report.md:175`, `sample-incident-3/report.md:152`. The same is in entry 17 of `unattended-stops.md` and in the inbox item. The status says why there is no test.
  - **F15.** `runs.test.ts:96` takes the ID from `init().session_id`. The brief: the test failed when `recordOf` copied the session ID.
  - **F17.** Rule 2 names the session's usage and says that this part came after the runs. The knowledge entry says the same. The main page says that the rules page "marks what was added later", and the link is named.
  - **F2 to F11.** The text, value, code and tests are as each status says, in the files of today.
  - **"Nine GuardDuty findings".** `findings.json` has 16 findings. Nine have `AKIAEXAMPLE05DK4QGOZ`, all from three Amazon addresses between 17:00 and 17:55. Two have `AKIAEXAMPLE0XEHO7VH5`. `git log -S AKIAEXAMPLE05DK4QGOZ -- evidence evaluation/answer-keys` names `findings.json` and the key only. So "only in nine GuardDuty findings" is right. No test covers the number.
  - **"All three reports say so" on the access keys.** Run 1: "it appears in nine findings but in no log here". Run 2: "9 GuardDuty findings; not in CloudTrail". Run 3: "9 findings, 0 log events". Each calls `…0XEHO7VH5` the key of the main activity, with 107 events.
  - **Other statements on runs 2 and 3.** The technique counts 14 and 16 and their split (9, 3, 2 and 12, 2, 2), against `score.txt` and the technique tables. Each quotation on the page, in its report. The rows of the gap table. "Suspicious" for the key and the three CloudTrail addresses in runs 1 and 3, and not in run 2. The security test as the preferred cause at medium confidence. `data-engineer` without events. The commands on the build server under Execution.
  - **The tests.** I read `runs.test.ts`, `published-runs.test.ts`, `published-runs-docs.test.ts`, `session-events.ts` and `record-run.test.ts` in full. Apart from F20, I found no test that would pass with its code removed.
  - **Hunks.** Each hunk of 09cd20c traces to F14, F15 or F17. `git diff --stat 09cd20c HEAD` shows only this findings file. The two inbox files are follow-up records and start no work.
  - **Check results on 09cd20c.** `npm run build` exit 0. `npx tsc --noEmit` exit 0. `npm test` in two shards, both exit 0, 5,107 of 5,107 tests in 130 files. `npm audit` exit 0.
  - **AC-4.** Its first sentence is still not met for the AWS incident, as F16 says. It is published and is part of entry 17.

  Not read again in this pass: the three Okta reports and the Northgate report, the two CloudTrail files, the prompt and `workflow/schemas/`, `design.md` before line 60, and the answer keys of Larkfield and Northgate. The earlier passes cover them, and neither fix commit changes them. Not run: lint, Linux and a test receipt, as the brief says.
- **Suggestion:** None.
- **Status:** open

## F22: Two links on the results page do not name their target [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** evaluation/README.md:42 and :86
- **Issue:** `design.md` states under Accessibility that "links name their target (\"report of run 2\")". F17 applied this to "More about this", and 09cd20c corrected that one link. Two links of the same kind are left in the same chapter: "[What it found]" (line 42) and "[The full list]" (line 86). A screen reader's list of links gives these words alone, and neither says what is found or listed. Nothing else breaks the rules I read:
  - **Secure defaults:** see F19.
  - **Accessibility:** every table of both pages has a header row, and results are words.
  - **API conventions:** no API.
  - **Changing or removing a feature:** each statement corrected in 09cd20c is the same in the page, the knowledge entry, the inbox item and `unattended-stops.md`.
  - **Lessons digest:** it has no entries.
  - **Decision register:** no new dependency and no one-way door, so no ADR is due.
  - **Style guide:** two-space indentation and camelCase.

  There is no constitution.
- **Suggestion:** Name the targets, for example "[What reading the reports showed]" and "[What the agent can see]". No test: wording only.
- **Status:** accepted-risk — both links stand in a sentence that says what they lead to, and they work with a keyboard and a screen reader. Only a list of links without its text is less clear

## F23: No findings — compliance, second re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** The brief says no compliance pack is installed, so there is no control to apply and no compliance file.
- **Suggestion:** None.
- **Status:** open
