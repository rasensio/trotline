---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 6ece8f2
- **Issue:** Nothing to report. The change is text in `docs/product/manual.html`, one new test file and the instance's records. Trust boundaries touched: none at run time. The test reads one file of the repository by a fixed path (`read("docs/product/manual.html")`) and the registered `SOURCES`; it takes no outside input, starts no process, writes nothing, and its regular expressions are lazy matches over a committed file. No secret is in the diff: the account `444455556666`, the tenant names and the model ID are made-up or public values. The one new link, `../bundle-manifest.md`, is relative and leads to a file that exists. The text about the scope stop was checked against the code and guides: an Okta record names no tenant and takes it from the manifest (`docs/ocsf-okta-mapping.md:23-25`, `:212`), so "name the tenant as you wrote it in the manifest" is right, and the text does not weaken the stop for evidence of another account or tenant. Not confirmed by a result in the brief: `npm audit` with 0 vulnerabilities, which `test-results.md` and the checklist of `deployment-record.md` state; the change touches no package file, so nothing here rests on it.
- **Suggestion:** None.
- **Status:** open

## F2: The test passes when the cell no longer says that OCSF files work today [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/manual-docs.test.ts:19-27 (`missing`), AC-7
- **Issue:** `missing` looks for the words anywhere in the cell for today. That cell has "OCSF" twice: in the statement itself ("files of OCSF events") and in the sentence about the manifest ("Okta and OCSF files need a manifest"). Taking out the statement leaves the second one, and the test still passes. A sentence such as "OCSF files are planned" in that cell passes too. "Okta System Log" is there once, so only OCSF has this gap. The test "is wrong without %s" does not show it, because `replaceAll` takes out both places. `.aidlc/guidance/changing-or-removing-a-feature.md`, section 3, calls such a search a safety net only.
- **Suggestion:** Compare the marked names with an expected list: take the text of each `<span class="now">` in the cell and expect `["AWS logs", "Okta System Log", "OCSF"]`, or at least require each name inside such a span. Add a case that removes only the first "OCSF" and expects the message.
- **Status:** resolved (fe7c5ce). The test reads only the names marked as working today. The case that takes out only the statement about OCSF fails with the old check.

## F3: The menu test does not show what AC-8 asks, and no task or design section names it [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/manual-docs.test.ts:53-61, hunk added in cf04025
- **Issue:** AC-8 says the manual "keeps its sections, their order and the links to them". The test only compares the menu with the sections of the same page. It passes when a section and its link are both removed or renamed, for example `decide` to `decisions`, which breaks links from outside. It passes on `main` as well, so it shows nothing about this change. T2 in `tasks.md` names only "the check of the row Evidence", and `design.md`, "Decisions" 2, says "Only the statement about sources gets a test", so the records disagree with the file. The hunk is in a commit whose subject is `docs(aidlc): testing`, although it changes a test.
- **Suggestion:** Compare with a written list, as guidance section 3 prefers: expect the eleven IDs `what, try, phases, finding, evidence, tools, safety, plan, decide, help, words` for both the sections and the menu. Say in `test-results.md` that this test was added beyond the design.
- **Status:** resolved (fe7c5ce). The test compares the sections and the menu with a written list, and fails when a section is renamed with its link. `test-results.md` says that it goes beyond the design.

## F4: "It works today" has no word that no real Okta export was tried, and no link to the page on loading one [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/product/manual.html:29 (row "Evidence"), :31 ("Use your own evidence"), :33 (D-2)
- **Issue:** The manual now says that the Okta System Log works today, three times, without a limit. `docs/ocsf-okta-mapping.md:11-16` says "No real export was tried" and "A real export can differ", and `evaluation/README.md:312-313` says the same. The same page says that the CSV file of the Admin Console cannot be used, that pages of the API need `jq` first, and that event types it does not list are only counted (`:36-44`, `:301-302`). The manual links only `docs/bundle-manifest.md`, which does not link that page. So the reader of the first user story, who decides whether Trotline fits a company with Okta, gets a stronger statement than the project makes elsewhere, and the analyst of the second one is not led to the export format.
- **Suggestion:** In "Use your own evidence", add one sentence with a link to `../ocsf-okta-mapping.md`: it says how to export the log, and that the rules follow Okta's public documentation and were not yet tried with a real export.
- **Status:** resolved (fe7c5ce). No test can show it: only text changed.

## F5: The manual does not say that a manifest has to list the AWS files too [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/product/manual.html:31, second paragraph of "Exported files"
- **Issue:** The first paragraph is about AWS logs "with the usual file names", and the second says "For an Okta System Log, OCSF events or other file names, add a manifest". A reader with AWS files under the usual names and one Okta log can read this as: list the Okta file. With a manifest, a file with a fixed name that is not listed is not loaded (`docs/bundle-manifest.md:100`); it shows only as `notListedFiles` in `list_sources`. The README avoids this with "Then no file name is fixed" (`README.md:200`).
- **Suggestion:** Add to the second paragraph: "With a manifest, only the files it lists are loaded, also for AWS logs."
- **Status:** resolved (fe7c5ce). No test can show it: only text changed.

## F6: D-2 and D-4 read "Decided" while the PRD, which the section points to, calls them proposals [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/product/manual.html:33, section "Decisions, made and open", rows D-2 and D-4
- **Issue:** `docs/product/prd.md:383` and `:385` list D-2 and D-4 under "Proposed" with no decision, and `:233` still says "Proposed: Okta System Log (decision D-2)". Only D-3, D-5 and D-6 carry "Decided" or "Confirmed" with a date there. The manual's source for D-2 and D-4 is one line each in `.aidlc/roadmap/done/20261227-okta-source.md` and `20261227-neutral-tools.md`, which a reader of the manual cannot see. Both items say "No answer given: Rodrigo asked for the questions to be answered from the PRD", so these are the PRD's proposals taken over and built, not a dated decision. The row D-1 handles the same case openly: "Done in practice … The PRD still lists it as open". `requirements.md`, "Out of scope", leaves the PRD's wording as it is, so the two documents now disagree where the item's success is that they agree.
- **Suggestion:** Word the two rows like D-1, for example "Done: Okta System Log, which works today. The PRD still lists it as a proposal" and "Done: the old names are gone. The PRD still lists it as a proposal". Or mark D-2 and D-4 as decided in the PRD in this change, with the owner's agreement.
- **Status:** resolved (fe7c5ce). The rows stay "Decided", as AC-4 asks, and say that the PRD still lists them as proposals. No test can show it: only text changed.

## F7: "Tenant" and "manifest" are explained once and are not in "Words used here" [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/product/manual.html:33, section `words`; requirements.md, "Plain language"
- **Issue:** "Tenant" is explained in the row of phase 1, and "manifest" in the row "Evidence". A reader who goes by the menu to "Your evidence" or "Problems" meets "account or tenant" without the explanation, and the list of words, which exists for this, has neither word. Its entry "Scope" still says "The accounts or systems a case may look at".
- **Suggestion:** Add the rows "Manifest" and "Tenant" to the list of words. They are rows, not a new section.
- **Status:** resolved (fe7c5ce). No test can show it: only text changed.

## F8: Pages that the manual links still say AWS only, the list of such files missed one, and no item is recorded for them [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** requirements.md, "Out of scope"; deployment-record.md, "Known after the release"; unattended-stops.md, stop 4
- **Issue:** `.aidlc/guidance/changing-or-removing-a-feature.md`, section 1: "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it", and the requirements list every such file. The list has `README.md:3`, `README.md:52-54`, `package.json:5` and `docs/product/architecture.html:29`. It misses `adapters/claude-code/README.md:3` ("AWS security investigation"), and `README.md:184` and `:193`, where `cloudtrail-mgmt.jsonl` is "Required: Yes" before line 198 takes it back. The manual links two of these pages right beside the corrected text: `architecture.html` under the table ("Today it works with exported AWS logs") and the README for the list of files. The requirements say these files "can become an item of their own", but no record of this instance names such an item, and the choice to leave them was kept by the autopilot watcher, not by a person.
- **Suggestion:** Add the missed places to the list in `deployment-record.md`, "Known after the release", and capture the roadmap item now, so that the plan names it. The owner decides whether `architecture.html:29` should be corrected in this change instead, because the manual sends readers there.
- **Status:** accepted-risk. The roadmap item covers only the manual and leaves `architecture.html` out by name, so these files stay. `deployment-record.md`, "Known after the release", now names every place and says that a roadmap item is still missing.

## F9: The guide for a new source does not name the manual, so its row "Evidence" goes out of date with the next source [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/adding-a-source.md:758-766 (not changed by this diff); requirements.md, "Risks"
- **Issue:** The manual now lists by name the sources that work today. `docs/adding-a-source.md`, step 9, has a table of documents to change for which "No test asks", and the manual is not in it. The requirements leave out a test for each new source because it would change that guide's tests; a row in the second table needs no test and changes none (`new-source.test.ts` reads only the first table). Without it, the outdated statement that this instance corrects comes back with the next source, by the same cause: guidance section 1 asks for the files that describe a feature to be listed.
- **Suggestion:** Add one row to that table: `docs/product/manual.html`, the row "Evidence" in "What it is". If the guide is to stay untouched here, put it into the item of F8.
- **Status:** accepted-risk. The requirements leave `docs/adding-a-source.md` as it is. `deployment-record.md`, "Known after the release", names the missing row for the same new item.

## F10: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed: the brief reports that `aidlc compliance list` shows none, and no compliance check was run. There is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 3128612; the fix commit fe7c5ce
- **Issue:** Nothing to report. The whole change was read again from the merge base. The fix commit adds text to the manual, one relative link (`../ocsf-okta-mapping.md`, a file that exists and whose heading is the link text), and changes the test. The test still reads one committed file by a fixed path and the registered `SOURCES`, takes no outside input, starts no process and writes nothing; the new pattern `MARKED` is a lazy match inside one table cell. No trust boundary is touched at run time and no secret is in the diff. The new sentences do not weaken a safety statement: they add that the Okta rules were not tried with a real export (`docs/ocsf-okta-mapping.md:11-16`) and that a manifest loads only the files it lists (`docs/bundle-manifest.md:100`). The point F1 left unconfirmed is now confirmed by the brief: `npm audit`, 0 vulnerabilities, on 3128612; no package file is in the diff.
- **Suggestion:** None.
- **Status:** open

## F12: Re-review: F2 to F7 are fixed by fe7c5ce, and every hunk traces [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** fe7c5ce; tools/src/__tests__/manual-docs.test.ts; docs/product/manual.html
- **Issue:** Each `resolved` finding was checked against fe7c5ce, and none is set back to `open`.
  - F2: `missing` now takes only the text of each `<span class="now">` in the cell. The case cites `code-review F2` and removes only the first "OCSF", which is the marked one, while the sentence about the manifest keeps the word. The brief shows that it fails with the old check put back (1 of 8). `npm test`, exit 0 on 3128612, shows that it passes now.
  - F3: the sections and the menu are compared with a written list of the eleven IDs, and the test cites `code-review F3`. The brief shows that it fails when `decide` and its link are renamed (1 of 8). `test-results.md` and `design.md`, "Decisions" 2, now say that this test goes beyond the design.
  - F4: "Use your own evidence" links `../ocsf-okta-mapping.md` and says that the rules were not tried with a real export. This agrees with that page.
  - F5: the sentence "With a manifest, only the files it lists are loaded, also for AWS logs" is there, and agrees with `docs/bundle-manifest.md:100`.
  - F6: D-2 and D-4 keep "Decided", which AC-4 asks for, and say that the PRD still lists them as proposals. `docs/product/prd.md:383` and `:385` confirm this.
  - F7: the rows "Manifest" and "Tenant" are in the list of words, in alphabetical order, with their `data-l` labels, and "Scope" names tenants.
  - F4 to F7 have a one-line reason in place of a test. They are `minor` and change only text, which the skill allows.
  - The fix was copied to the records of the instance: `design.md`, `test-results.md`, `code-complete.md` and `deployment-record.md` agree with the manual and the test. The one copy outside the instance directory is F13.
  - Criteria: AC-1 to AC-8 were read again in the manual and hold. The message in "If something goes wrong" is the one that `adapters/claude-code/start.sh:61` prints. The count in `test-results.md` for the manual of `main`, 5 of 8 failing, agrees with the brief and with the test file.
  - Trace: every hunk of `manual.html` traces to T1 or to F4 to F7, the hunk in the `<head>` to `design.md`, "Decisions", and the test file to T2, F2 and F3. No existing test and no product code changed.
  - One limit of the browser result: the brief says that the picture at 375 pixels ended inside the list of words, so the new row "Tenant" may not be in it. `test-results.md` says that the three sections "were looked at again". The scroll width in the brief (360 of 375) is for the whole page, and the row has the same form as its neighbours, so this is no finding.
- **Suggestion:** None.
- **Status:** open

## F13: The decision register entry still describes the check as it was before F2 [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/knowledge/decisions/manual-test-reads-today-cell.yaml:3-6
- **Issue:** The entry says that the test "looks for Okta and OCSF in the row Evidence, column Today". Since fe7c5ce it counts only a name inside `<span class="now">` in that cell: the words of the cell are no longer enough. The fix corrected this statement in `design.md` and in `deployment-record.md`, "Known after the release", but not here. The skill's step 4 names only the instance directory for this search, and `.aidlc/guidance/changing-or-removing-a-feature.md`, section 1, asks for "every other file that repeats it" and lists the knowledge entries. A maintainer who rewords the cell and reads this entry does not learn why the test fails while both names are still in the cell. `lastVerified` is from before the fix.
- **Suggestion:** Reword the description: "manual-docs.test.ts takes the names marked as working today (class `now`) in the row Evidence, column Today, and expects Okta System Log and OCSF among them. Other words of the cell and of the page name them too, so a search would pass with outdated text."
- **Status:** resolved (b1a9cb5). No test can show it: only the text of a knowledge entry changed.

## F14: Re-review: the reasons for accepting F8 and F9 hold [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** deployment-record.md, "Known after the release"; unattended-stops.md, stop 11; docs/adding-a-source.md:758-770
- **Issue:** Both are `minor`, and each has its reason, so `accepted-risk` is allowed.
  - F8: the roadmap item leaves `docs/product/architecture.html` out by name and covers only the manual. The places in the release plan were read and are right: `README.md:3`, `:52-54`, `:184` and `:193`, `package.json:5`, `adapters/claude-code/README.md:3`, and `docs/product/prd.md:383` and `:385`. The plan says openly that no roadmap item exists yet, and stop 11 puts the choice before the owner.
  - F9: the reason holds, with one thing for the owner to know. `docs/adding-a-source.md:769` tells the author of a new source to "Leave every other place that names Okta as it is". The manual is not in the table above that line, so the guide now sends that author away from the row "Evidence". The release plan names the missing row for the new item.
  - Neither follow-up has an owner until that item is captured. Nothing in this instance does it: the release plan passes it to the retrospective.
  - Other rules: the accessibility layer holds (header cells with `scope`, `data-l` labels on the new rows, "Decided" as a word, link text that names the target; no style changed, so the dark theme that was not viewed does not matter here). The style guide holds for the test file (2 spaces, camelCase). The API conventions do not apply. There is no constitution, and the lessons digest has no entries.
- **Suggestion:** None for this change. Capture the roadmap item from the list in `deployment-record.md` when the primary checkout is at hand.
- **Status:** open

## F15: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed: the brief reports again that `aidlc compliance list` shows none, and that no compliance check was run. There is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F16: No findings — security, last pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 32cabd2; the commit b1a9cb5
- **Issue:** Nothing to report. The whole change was read again from the merge base: `docs/product/manual.html`, `tools/src/__tests__/manual-docs.test.ts`, the knowledge entry and the records of the instance. Since the previous pass only text changed: the description and the date of one knowledge entry, one sentence in `code-complete.md`, one line in `unattended-stops.md` and the findings file. Trust boundaries touched at run time: none. The test reads one committed file by a fixed path and the registered `SOURCES`, takes no outside input, starts no process and writes nothing; its patterns are lazy matches over that file. No secret is in the diff: the account number, the tenant names and the model ID are made-up or public values. The two new links are relative and lead to files that exist (`docs/bundle-manifest.md`, `docs/ocsf-okta-mapping.md`). The text about the scope stop does not weaken it: an Okta record names no tenant and gets it from the manifest (`docs/ocsf-okta-mapping.md:23-25`). No package file is in the diff; the brief gives `npm audit`, 0 vulnerabilities, on 32cabd2.
- **Suggestion:** None.
- **Status:** open

## F17: Last pass: the criteria hold, every hunk traces, and the release plan agrees with the code [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** docs/product/manual.html; tools/src/__tests__/manual-docs.test.ts; deployment-record.md, "Release plan"
- **Issue:** Nothing new to report.
  - Results: `npm run build`, exit 0 on 32cabd2, and `npm test`, exit 0 on 32cabd2 with 5,018 tests in 127 files. The release plan's checklist gives the same count.
  - Criteria: AC-1 to AC-8 were read again in the manual and hold.
    - The message in "If something goes wrong" is the one that `adapters/claude-code/start.sh:61` prints.
    - D-3, D-5 and D-6 agree with `docs/product/prd.md:384`, `:386` and `:387`. D-2 and D-4 say that the PRD still lists them as proposals, which `:383` and `:385` confirm.
    - `okta` and `ocsf` are registered with no fixed file name (`tools/src/backends/sources.ts:28-29`).
    - `evidence/larkfield-incident/` exists, and no result of an agent run is in `evaluation/`, so the row of Stage 4 is right.
  - The test: the eight cases were followed by hand against the manual of `main`. Five fail and three pass there, as `test-results.md` says. On this branch none passes with the statement removed: the case citing `code-review F2` removes only the marked name while the page still has the word, and the case citing `code-review F3` compares with a written list.
  - Trace: every hunk of `manual.html` traces to T1 or to F4 to F7, the hunk in the `<head>` to `design.md`, "Decisions", the test file to T2, F2 and F3, and the knowledge entry to the design commit facee24 and to F13. No product code and no existing test changed.
  - Release plan: "What is released" names the manual and the test as they are. "Known after the release" describes the test as it is now (names marked with the class `now`), and its list of places is the one F14 checked. No stored or frozen answer changes, as the plan says: nothing under `evaluation/` is in the diff. The steps name the branch `feat/20270101-okta-in-the-manual`, which is the one under review.
  - One thing for the owner to know, no finding: step 4 of the plan says "No question to a person is open". That is true for the merge. The roadmap item for the other files (F8, F9) is still not captured, and every choice recorded in `unattended-stops.md` was kept by the autopilot watcher, not by a person.
- **Suggestion:** None.
- **Status:** open

## F18: Last pass: F13 is fixed by b1a9cb5, and the project rules hold [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/knowledge/decisions/manual-test-reads-today-cell.yaml; b1a9cb5
- **Issue:** F13 was checked against b1a9cb5 and is not set back to `open`.
  - The description now says that the test takes the names marked as working today (class `now`) in the row "Evidence", column "Today", and expects Okta System Log and OCSF among them. That is what `missing` does (`tools/src/__tests__/manual-docs.test.ts:21-28`).
  - `lastVerified` is from after the fix, and the brief says that the entry parses as YAML.
  - The one-line reason in place of a test holds: only the text of a knowledge entry changed, and the finding is `minor`.
  - The same statement was searched again, as `.aidlc/guidance/changing-or-removing-a-feature.md`, section 1, asks. `design.md`, `test-results.md`, `code-complete.md` and `deployment-record.md` describe the check by the marked names. No copy of the old wording is left.
  - F2 to F7 stay `resolved` against fe7c5ce, and F8 and F9 stay `accepted-risk` with their reasons, as F12 and F14 found. Nothing since changed the files they rest on.
  - Other rules:
    - Accessibility: header cells keep `scope`, every new cell has its `data-l` label, the column heading "Today" and the word "Decided" carry the meaning beside the color of the class `now`, and link texts name their target. No style changed, so the dark theme that was not viewed does not matter here.
    - Style guide: the test file follows it (2 spaces, camelCase).
    - The API conventions do not apply. There is no constitution, and the lessons digest has no entries.
- **Suggestion:** None.
- **Status:** open

## F19: No findings — compliance, last pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed: the brief reports that `aidlc compliance list` shows none, and that no compliance check was run. There is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
