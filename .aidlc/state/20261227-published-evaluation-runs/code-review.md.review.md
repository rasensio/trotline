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
