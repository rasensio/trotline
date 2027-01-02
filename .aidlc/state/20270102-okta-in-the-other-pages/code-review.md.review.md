---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at e0810f6a
- **Issue:** Nothing to report. The change is text in eight documents, two test files and the instance's records. No trust boundary is touched at run time: no product code, setting, script or dependency changes, and the only change in `package.json` is the description. The new tests read committed files by fixed paths, write nothing and start no process. The one regular expression built at run time (`guides.test.ts:145`) comes from the constant `OUTSIDE_AWS`, not from a file. No secret is in the diff; the account IDs and tenant names in the changed pages are the placeholders that were there before. The new texts do not weaken a safety statement: each says "exported" logs, none describes a connection to Okta, and the sentence that `guides.test.ts:92-101` requires in the Safety sections is unchanged. `npm audit` reported 0 vulnerabilities (brief, on 6add8ccc).
- **Suggestion:** None.
- **Status:** open

## F2: The README still says `cloudtrail-mgmt.jsonl` is required, but only `start.sh` requires it [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** README.md:192 and README.md:201-202 (AC-6)
- **Issue:** The corrected row and sentence say the file is required "only in a folder without a `bundle-manifest.json`". The tool server never requires it. `tools/src/config.ts:50` checks only that the folder exists, `loadLines` returns no records for a missing file (`tools/src/backends/records.ts:391`), and `describeSource` reports the source as `absent` (`tools/src/backends/local-bundle.ts:329`). The only refusal is in `adapters/claude-code/start.sh:60-63`. The section that holds the table starts the server with `npm start` (README.md:239-243), where nothing refuses the folder. The next sentence, "For any source you leave out, the tools return no records rather than an error", is true for CloudTrail too, so the two sentences disagree. This comes from reading the code, not from a run; `SEC_BACKEND=local SEC_BUNDLE=<a folder with only findings.json> npm start` settles it.
- **Suggestion:** Say who requires it, for example: "`start.sh` refuses a folder that has neither a `bundle-manifest.json` nor this file. The tool server itself starts without it and reports CloudTrail as absent." Or mark this `accepted-risk`, because the manual and the adapter's README describe `start.sh` correctly.
- **Status:** resolved (7e7a342f) — confirmed by running the server on a folder with only `findings.json`: it starts and reports CloudTrail as `absent`. No test: fixed sentences would fail on every rewording, as `design.md` says for the texts.

## F3: "Today" in the PRD has no date, and now means two different moments on the same page [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/product/prd.md:10, :27 and :139-145 (AC-5)
- **Issue:** The head of the PRD gives its date as 2026-12-27 (line 4). The two new sentences say "Today it also reads exports of the Okta System Log" without a date, and `requirements.md` says Okta works since 2027-01-01. Section 8 of the same page shows the other way to write it: "On 2027-01-02, none of three runs passed". After this change, "Today" in sections 1 and 2 means now, while the column "Today" in the tools table of section 6 still means the baseline (`query_state`, `s3_access_search`, no `list_sources`). That table now sits beside D-4, "Decided: no", which is about those same names.
- **Suggestion:** Write "Since 2027-01-01 it also reads exports of the Okta System Log" in both places. For the table in section 6, rename the column to "Baseline", or mark that part `accepted-risk` as outside this item.
- **Status:** resolved (7e7a342f) — both sentences have the date. The column "Today" of the tools table stays, because it is not about evidence; `deployment-record.md`, "Known after the release", lists it. No test: only text changed.

## F4: What was checked and holds — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at e0810f6a
- **Issue:** Nothing to fix here; this records what was confirmed.
  - **Criteria:** AC-1 to AC-11 are met by the texts on disk. F2 and F3 are about how exact two of those texts are.
  - **Long lines:** a word comparison with `main` shows two changed places in `docs/product/architecture.html` (the introduction and the heading of "Today") and two in `docs/product/manual.html` (the cells of D-2 and D-4), and nothing else.
  - **Claims against the code:** `okta` and `ocsf` are registered in `tools/src/backends/sources.ts:28-29`. `docs/ocsf-okta-mapping.md:11` says no real export was tried. The manual has the row "Evidence" with the column "Today (0.1.0)" and the sentence about files that need a manifest. The CI job is named "Build and test" (`.github/workflows/ci.yml:13`). Pull request #60 changed `README.md` and `adapters/claude-code/README.md` in other paragraphs than this branch.
  - **Tests:** the seven tests that `test-results.md` says fail on `main` are the three "names a source", the three "is reported without the name" and the AC-7 test; that count follows from the code. The new tests fail when the name is removed from the place alone. They cannot tell whether the sentence around the name is true, which the test's own comment says. `npm run build` and `npm test` exited 0 on 6add8ccc (brief).
  - **Tracing:** every hunk traces to T1 to T6 or is an instance record. The move of `architectureToday()` is in `design.md`, "Existing code this builds on".
  - **Open by intent:** D-2 and D-4 are written as decided before a person confirmed them. The release plan holds the merge for that answer (step 4), so it is not a finding.
- **Suggestion:** None.
- **Status:** open

## F5: The Target diagram of the architecture page still marks working parts as planned [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/product/architecture.html:32, section `id="target"`; requirements.md, "Places that stay"
- **Issue:** `.aidlc/guidance/changing-or-removing-a-feature.md`, section 2, asks to read each file in full for text about how the feature worked before. The key of the page (line 30) says a solid box "Works today" and a dashed box is "Planned". In the Target diagram, the solid box "Exported files" has the label "AWS, then others". The boxes "OCSF files", "Normalizers", "Mapping packs", "Neutral tools + list_sources" and "ATT&CK catalog" are dashed, although all of them exist (`tools/src/backends/sources.ts:28-29`, and the tool list in README.md:75-94). The introduction of the same page now says the Okta System Log works today, so the page contradicts itself. The requirements keep these sections because they "describe plans", but the key makes each box a statement about today.
- **Suggestion:** Change the label to "AWS and Okta, then others" and draw the parts that exist as solid. Or mark this `accepted-risk` with a roadmap item for the diagrams, because the requirements put a new design out of scope.
- **Status:** accepted-risk — the requirements keep the sections after "Today" and put a new design out of scope. Listed in `deployment-record.md`, "Known after the release", for a new item.

## F6: Other places repeat "no access to AWS" and are in neither list of the requirements [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** adapters/claude-code/README.md:88; README.md:461; docs/ARCHITECTURE.md:336; requirements.md, "What happens today" and "Places that stay"
- **Issue:** `.aidlc/guidance/changing-or-removing-a-feature.md`, section 1, says that when a statement is corrected, every other file that repeats it is looked for. `design.md`, decision 5, replaced "does not connect to AWS" in the README's introduction, because beside the name Okta it "could be read as if it connects to Okta". The same statement remains in three places, and the requirements list none of them as corrected or as staying:
  - `adapters/claude-code/README.md:88`: "**No access to AWS.**" The first sentence of that file now speaks of "exported security logs".
  - `README.md:461`: "so it has no path into an AWS account".
  - `docs/ARCHITECTURE.md:336`: "It has no code path into an AWS account."

  Two code comments have the same age: `tools/src/index.ts:5` ("tools over CloudTrail, IAM, EC2, GuardDuty, S3") and `tools/src/backends/local-bundle.ts:18` (records are "the raw JSON that AWS writes, or OCSF events").
- **Suggestion:** Reword the three sentences as the introduction does, for example "No access to the systems the logs come from" and "no path into an AWS account or another source system". Keep the sentence that `guides.test.ts:92-101` requires. Or add the places to "Places that stay" with the reason, and mark this `accepted-risk`.
- **Status:** resolved (7e7a342f) — reworded in `README.md` and `adapters/claude-code/README.md`. The sentence in `docs/ARCHITECTURE.md` and the two code comments stay: that page is under "Places that stay", and the design changes no product code. They are listed in `deployment-record.md`, "Known after the release". No test: only text changed.

## F7: "Evidence sources and their limits" in ARCHITECTURE.md lists only AWS sources [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/ARCHITECTURE.md:352-366; README.md:441-442; requirements.md, "Places that stay"
- **Issue:** The requirements keep `docs/ARCHITECTURE.md` because it "already cover[s] Okta". That holds for the sections on conversion, but not for this one. It gives the known limits of CloudTrail, VPC Flow Logs and GuardDuty findings, and has no entry for the Okta System Log or for OCSF files. The README describes the page as holding "the limits of each evidence source". The limit this change adds to the README ("No real export was tried yet, so a real one can differ") is the one missing here. The guidance, section 1, asks to look for files that describe the feature without naming it; a list of sources that leaves one out is such a place.
- **Suggestion:** Add one item: "**Okta System Log**: only a manifest can name the file. The rules follow Okta's public documentation, and no real export was tried: see [ocsf-okta-mapping.md](./ocsf-okta-mapping.md)." Consider adding this section to step 9 of `docs/adding-a-source.md`. Or mark this `accepted-risk` with a roadmap item.
- **Status:** accepted-risk — `docs/ARCHITECTURE.md` is under "Places that stay", which the requirements put out of scope. Listed in `deployment-record.md`, "Known after the release", for a new item.

## F8: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed (brief). There is no control to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 0d6b69ee; the code is that of 7e7a342f
- **Issue:** Nothing to report. The whole change was read again from the merge base. It is still text in eight documents, two test files and the instance's records, and the fix commit 7e7a342f adds only text in `README.md`, `adapters/claude-code/README.md`, `docs/product/prd.md` and two records. No trust boundary is touched: no product code, script, setting or dependency changes. No secret is in the diff. The two safety sentences that the fix made wider ("no path into the systems that the logs come from", `README.md:462-463`; "No access to the systems that the logs come from", `adapters/claude-code/README.md:88`) claim nothing new: both rest on the unchanged statement that the server reads local files only, makes no network calls and takes no credentials. The sentence that `guides.test.ts:92-101` requires is still in the Safety section of the README. `npm audit` reported 0 vulnerabilities (brief, on 7e7a342f).
- **Suggestion:** None.
- **Status:** open

## F10: Earlier findings confirmed, and what else holds — adversarial, re-review [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 0d6b69ee; commit 7e7a342f
- **Issue:** Nothing to fix here; this records what the second pass confirmed.
  - **F2 holds.** `README.md:201-204` now says that `start.sh` of the adapter refuses a folder without a manifest and without the file, and that the tool server starts and reports CloudTrail as absent. `adapters/claude-code/start.sh:58-63` does exactly that, and no other launch file has such a check. The brief's run by hand shows the second half: the server starts on a folder with only `findings.json`, and `list_sources` gives cloudTrail as `absent`. The reason for no test is a valid one.
  - **F3 holds for the two sentences.** `docs/product/prd.md:10` and `:27` say "Since 2027-01-01". The date is right: commit 966e96a2 of 2027-01-01 registered the Okta source. "Today it also reads" is left in no file except this one. The part that stays is in F13.
  - **F6 holds for the two reworded places,** `README.md:461-463` and `adapters/claude-code/README.md:88`. The parts that stay are in F12 and F13.
  - **F5 and F7: the reasons hold.** `requirements.md`, "Places that stay", names the sections after "Today" of the architecture page and `docs/ARCHITECTURE.md`, and "Out of scope" names a new design. Both are `minor`, and `deployment-record.md`, "Known after the release", lists both.
  - **Checks:** `npm run build` exit 0 and `npm test` exit 0 with 5,831 tests in 134 files, both on 7e7a342f (brief). The only later commit changes instance records.
  - **Criteria:** AC-1 to AC-11 are still met by the texts on disk. The word comparison of the two HTML pages with the merge base still shows only the four planned places.
  - **Tracing:** the hunks of 7e7a342f trace to F2, F3 and F6, and `design.md` has a row for each. Every other hunk traces to T1 to T6 or is an instance record.
  - **Merge with `main`:** pull request #60 changed `README.md` at the section "Hidden secrets" and `adapters/claude-code/README.md` at "Large results". The nearest lines of this branch are `README.md:461-463` and the adapter's line 88, each more than ten lines away, so reading the hunks shows no overlap. This is not a merge that was run: see F11.
  - **Open by intent:** a person's answer on D-2 and D-4 is still open, and step 4 of the release plan holds the merge for it.
- **Suggestion:** None.
- **Status:** open

## F11: The release plan gives results from before the fix [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20270102-okta-in-the-other-pages/deployment-record.md, "What is released", "Steps, in order" step 1, and "Checklist"
- **Issue:** Commit 7e7a342f changed the plan and the pages together, but three statements of the plan still describe the state before it:
  - The checklist says "Build and tests: pass, 5,831 tests in 134 files, on `6add8ccc`". The code that ships is 7e7a342f, and the brief has the result for that commit.
  - Step 1 says "A trial merge on 2027-01-02 had no conflict." The fix then changed two more places in `README.md` and `adapters/claude-code/README.md`, the two files that pull request #60 also changed. Unconfirmed: reading the hunks shows no overlap (F10), and a trial merge of `main` into the branch at 7e7a342f or later settles it.
  - "What is released" does not name the two reworded safety sentences (`README.md:461-463`, `adapters/claude-code/README.md:88`) or the date in the PRD.
- **Suggestion:** In the checklist, give the commit 7e7a342f. Run the trial merge again and say on which commit it ran. Add one line on the safety sentences to "What is released". All of it is inside the instance's records, so no code is reviewed again.
- **Status:** resolved (a2a6ae8e) — the checklist names 7e7a342f, the trial merge ran again without a conflict, and the safety notes are named. No test: only a record changed.

## F12: AGENTS.md still says "never add a call to AWS", and no list names it [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** AGENTS.md:92-93; requirements.md, "Places that stay"; deployment-record.md, "Known after the release"
- **Issue:** `.aidlc/guidance/changing-or-removing-a-feature.md`, section 1: "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it." Section 2 asks to read each listed file in full. `AGENTS.md` is one of the changed files: its line 5 now says "exported security logs". Its section "Safety" still says: "The tool server reads local files only: never add a call to AWS, and do not add network access or credentials." This is the statement of F6 ("no access to AWS") in the form of an instruction. Beside a project that now reads Okta logs, it names only AWS as the system not to call. The rule is still safe, because "do not add network access" covers every system. But the fix of F6 did not reword it, and neither "Places that stay" nor "Known after the release" lists it, while both list the other copies.
- **Suggestion:** Reword it as the other two places, for example "never add a call to AWS, Okta or another system that the logs come from". Or add the line to "Known after the release" beside the sentence of `docs/ARCHITECTURE.md`, and mark this `accepted-risk`.
- **Status:** accepted-risk — the rule is right as it stands, because the same sentence forbids any network access. Listed in `deployment-record.md`, "Known after the release", for a new item.

## F13: The places that the fix corrected or left are in no list of the requirements, and the left parts have no status of their own [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** code-review.md.review.md, F3 and F6; requirements.md, "What happens today" and "Places that stay"; design.md, "The texts"
- **Issue:** Two rules, one cause.
  - `.aidlc/skills/aidlc-code-review.md`, step 5: "anything left is a `minor` finding marked `accepted-risk` with its reason." F3 and F6 are `resolved`, but each left a part in place: the column "Today" of the tools table (`docs/product/prd.md:139`), the sentence "It has no code path into an AWS account" (`docs/ARCHITECTURE.md:336-337`), and the comments in `tools/src/index.ts` and `tools/src/backends/local-bundle.ts`. The reasons are written down, in the status lines and in entry 11 of `unattended-stops.md`, and they hold. But no block carries these parts as `accepted-risk`, so a summary by status shows them as fixed.
  - The guidance, section 1: "In the requirements, list every file that describes the feature", and the criterion "must cover what they say". `requirements.md` lists neither `README.md:461-463` nor `adapters/claude-code/README.md:88` as corrected. `design.md` gives them AC-1 and AC-2, but AC-1 is about the introduction and "Works from exported logs", and AC-2 about the first paragraph of the adapter's README. So no criterion covers the two sentences.
- **Suggestion:** Mark this block `accepted-risk` with the reason of entry 11, so that the left parts have a status. In `requirements.md`, add the two corrected sentences to the table of places found by looking elsewhere, and the sentence of `docs/ARCHITECTURE.md`, the table column and the two comments to "Places that stay" with their reason. Both are changes inside the instance's records.
- **Status:** accepted-risk — the parts that stay are still true or not about evidence, for the reason in entry 11 of `unattended-stops.md`. `requirements.md` lists them, and the two corrected sentences, since a2a6ae8e.

## F14: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed (brief). There is no control to apply and no `code-review.md.compliance.md` to write.
- **Suggestion:** None.
- **Status:** open
