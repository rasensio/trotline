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
