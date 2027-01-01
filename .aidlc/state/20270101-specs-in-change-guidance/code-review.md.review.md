---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (6 commits up to 7b70a1c, 18 files)
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Nothing was found.
  - **What the change is.** One guidance page, its test, one knowledge entry and the instance records. No code that runs in the product changes.
  - **Trust boundaries.** The diff touches none. It adds no user input, file path built from input, subprocess, query, network call, authentication, authorization or deserialization.
  - **The test code.** The new test in `tools/src/__tests__/guidance.test.ts` reads one fixed repository file through the existing `step(1)`. The list of paths gets one literal entry.
  - **Secrets.** None in the page, the test, the knowledge entry or the records. The knowledge entry carries the author's name, as the existing entries do.
  - **Dependencies.** The diff changes no `package.json`, lock file or workflow. `npm audit` on 69f7caa exits 0 with 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: The new line names the whole specs folder, which also holds the applied deltas [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/guidance/removing-a-feature.md:21
- **Issue:** The line says "the specs in `.aidlc/specs/`", and that folder holds two kinds of file.
  - **What is there.** Six current specs say what the system does today. `.aidlc/specs/archive/` holds 41 spec deltas of finished instances.
  - **What the page then asks.** Step 1 asks for every file that describes the feature, and step 2 says to read each listed file from start to end. Read literally, the line sends a reader through the archive too.
  - **What could go wrong.** A requirement in an archived delta that the change makes untrue could be put in the new spec delta or corrected in place. The archive records what was true at the time.
  - **What the records say.** `requirements.md` defines the specs as the files "which say what the system does today" and lets finished instances stay, but the page itself does not say so. The row for `.aidlc/specs/` in "Texts that describe the page" does not mention the archive.
- **Suggestion:** Write "the current specs in `.aidlc/specs/`". That is one word more, 449 of 450, and the test's phrase changes with it. Or mark this `accepted-risk`, because an archived delta names its instance and date and is unlikely to be mistaken for a current spec.
- **Status:** accepted-risk — the line asks for requirements the change makes untrue, and a delta in `archive/` is dated, names its finished instance and does not say what the system does today

## F3: The tests tagged for AC-5 do not check the whole description [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/guidance.test.ts:115-120; .aidlc/state/20270101-specs-in-change-guidance/test-results.md, "Test plan", row AC-5
- **Issue:** AC-5 says the page keeps its description. The description is unchanged in this diff, so the criterion is met, but the test would not notice a change to its first sentence.
  - **What the test checks.** The front matter test, which now carries the tag `20270101-specs-in-change-guidance/AC-5`, matches `^description: .*\bRead when … corrected\.$`. The first sentence, "How to remove or change a feature without leaving outdated text about it behind.", can be changed or removed and the test still passes.
  - **What the records claim.** `test-results.md` gives this test and the index test as the tests for AC-5, and `design.md` says "The checks of the `name`, the description and the index entry stay as they are". Neither says that the check covers only the second sentence.
- **Suggestion:** Compare the whole description line in the test. Or mark this `accepted-risk` and add to the AC-5 row of `test-results.md` that the first sentence was checked by reading the diff.
- **Status:** resolved (144eb4e) — the records now say what the test reads; no test can show a correction to a record

## F4: requirements.md cites line 39 for a sentence on line 38 [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20270101-specs-in-change-guidance/requirements.md, "What happens today", second bullet
- **Issue:** The bullet says "step 2 says to read every listed file from start to end (line 39)". On `main` at cb85042, "Read every listed file from start to end" is on line 38 of the page, and it is on line 38 after the change too. Line 39 holds the sentence on how the feature worked before. The other two citations in the bullets, lines 18-21 and lines 7-8, are right.
- **Suggestion:** Change "line 39" to "line 38". No test can show it: it is a record.
- **Status:** resolved (144eb4e) — no test can show a correction to a record

## F5: Criteria, tests, hunks and record claims checked [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** .aidlc/guidance/removing-a-feature.md, tools/src/__tests__/guidance.test.ts, .aidlc/knowledge/decisions/guidance-specs-in-step-one.yaml, the records of the instance
- **Issue:** Nothing else was found. What was checked:
  - **AC-1.** Met. Line 21 of the page, in the list of step 1, names `.aidlc/specs/` and says that each requirement the change makes untrue belongs in the spec delta.
  - **AC-2.** Met. The new test reads only the lines of `step(1)` that start with `- ` and expects the whole phrase in one of them.
    - It fails when the line is removed, loses either part, moves to another step or becomes a paragraph.
    - When the pattern of `step` does not match, it returns an empty text, so the test fails instead of passing empty.
  - **AC-3.** Met. The page has 50 lines, and the test keeps both limits; `npm test` on 69f7caa exits 0. I counted the four changes as +16, -2, -9 and -5 words, which is 0 in sum and agrees with `design.md`. The 448 words on `main` are the records' figure.
  - **AC-4.** Met.
    - The joined list line keeps all six items.
    - "only starts the list" keeps the instruction that follows it, word for word.
    - The shortened example of live AWS still names `workflow/system-prompt.md` as the source that was missed.
    - Every phrase the test checked on `main` is on the page and still checked; the existing tests changed only in their names.
  - **AC-5.** Met by the diff: file name, front matter and `.aidlc/guidance/index.yaml` are unchanged. See F3 for the test.
  - **Tests with the change removed.** On the page as on `main`, the new test and the list of paths fail. This was read, not run; `test-results.md` records the run. The file has 17 tests, as `design.md` says.
  - **Hunks.** Every hunk in the page and the test traces to T1 and to the text in `design.md`.
    - The page is the text in `design.md`, unchanged.
    - The knowledge entry traces to no task. It comes from the design phase (commit e13ec9e), and `design.md`, `code-complete.md` and `deployment-record.md` all name it. What it says is true of the page and of decision 1.
  - **Texts that describe the page.** The list in `requirements.md` holds up.
    - Outside the instance records and the roadmap, only the index, `lessons.md`, the module, the six earlier decisions, the new decision and the test name the page.
    - The six current specs do not name the page; I read `agent-instructions.md` and `continuous-checks.md` in full, and neither describes it.
    - The module and the three decisions I read (`guidance-prompt-example-in-words`, `guidance-names-real-files`, `guidance-corrected-statement-in-step-one`) remain true.
    - The two shortened sentences are repeated only in the `design.md` files of finished instances, which record what was true then.
  - **Record claims.**
    - `main` is cb85042, as `requirements.md` says.
    - The result tables in `design.md`, `code-complete.md` and `test-results.md` agree with what the test would do on each wrong page.
    - In `deployment-record.md`, these hold: what is released; that `README.md`, `AGENTS.md` and `docs/` do not name the page; that no dependency changed; and that "Build and test" in `.github/workflows/ci.yml` is the check on the pull request.
    - Linux with Node 22 was not run, and the record says so.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD`
- **Issue:** Nothing was found. What was checked:
  - **Guidance layers.**
    - `secure-defaults.md`: see F1.
    - `accessibility.md` and `api-conventions.md`: the change has no user interface and no API.
    - `lessons-digest.md`: it has no entries.
    - `removing-a-feature.md`, old and new text: it asks for the list of texts that describe the changed thing. `requirements.md` has that list, and F5 records the check of it.
  - **Constitution.** `.aidlc/context/constitution.md` does not exist.
  - **Decision register.** `.aidlc/decisions/decision-register.md` has one entry, ADR-0001, on reading YAML with the package `yaml`. The change reads no YAML with a new reader and adds no dependency or service, so it needs no entry.
  - **Style guide.** The new test uses 2-space indentation and camelCase, like the tests beside it. `git diff main...HEAD --check` reports no whitespace error.
  - **Build and tests.** `npm run build` on 69f7caa exits 0, and `npm test` on 69f7caa exits 0 with 4443 of 4443 tests. The project has no lint or docs check.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief says `aidlc compliance list` shows no pack, so no compliance check was run and no control applies to this change.
- **Suggestion:** None.
- **Status:** open

## F8: Re-review — earlier findings confirmed and the whole change read again, nothing new [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (9 commits up to e5fb7bd, 19 files); fix commit 144eb4e
- **Issue:** This is the last pass. The whole change was read again from the merge base cb85042, through all four lenses, and nothing new was found.
  - **Security, again.** The two commits after the first pass change only files under `.aidlc/state/20270101-specs-in-change-guidance/`. The change still touches no trust boundary, holds no secret and changes no dependency. `npm audit` on e5fb7bd exits 0 with 0 vulnerabilities.
  - **F2, accepted-risk.** The reason holds for a `minor` finding.
    - The line asks for requirements "the change makes untrue", which is a statement about what the system does today.
    - The files in `.aidlc/specs/archive/` carry a date and the name of a finished instance in their file names.
    - `requirements.md` already lets the records of finished instances stay.
  - **F3, resolved (144eb4e).** Confirmed against the commit.
    - The AC-5 row of `test-results.md` and of the table in `design.md` now say that the test reads only the "Read when" sentence, and that the first sentence of the description was checked by reading the diff.
    - The test is unchanged, so it still would not notice a change to the first sentence. The records no longer claim that it would, which is the second option the finding offered.
    - The line on the status says why no test can show the fix. No other record of the instance repeats the old claim.
    - I compared line 3 of the page with `main` through the diff: the description is unchanged.
  - **F4, resolved (144eb4e).** Confirmed. `requirements.md` now cites line 38, where the page has "Read every listed file from start to end". No other record cites line 39.
  - **What the fix commits touch.** 144eb4e changes one line each in `design.md`, `requirements.md` and `test-results.md`. e5fb7bd changes only the statuses in this file. Nothing outside the instance directory changed after 7b70a1c, so the page, the test and the knowledge entry are the ones the first pass read.
  - **Criteria.** AC-1 to AC-5 are met, as F5 says.
    - I counted the words of the page as `wc` does: 448, in 50 lines, which is the figure in `design.md`, `code-complete.md` and `test-results.md`.
    - `guidance.test.ts` has 17 tests.
    - The new test fails on the page as on `main`, because no list line of step 1 has the phrase. So does the list of paths, which lacks `.aidlc/specs/`. This was read, not run.
  - **Hunks.** Every hunk of the page and the test traces to T1. The knowledge entry traces to decision 1 in `design.md`, as F5 says.
  - **Record claims.**
    - `deployment-record.md`: `git log -S` shows that `README.md`, `AGENTS.md`, `docs/` and `.aidlc/specs/` never named the page. "Build and test" in `.github/workflows/ci.yml` runs on pull requests with Node 22 on Linux, as the record says.
    - The checklist of `deployment-record.md` points to `code-review.md`, which does not exist at e5fb7bd. Step 8 of the review phase writes it after this pass.
    - The rows for the wrong pages in `design.md` name fewer failing tests than those in `test-results.md`, but they do not contradict them: `design.md` names only the new test.
  - **Project rules.** As F6.
    - There is no constitution, and ADR-0001 is not touched.
    - The lessons digest has no entries.
    - `git diff main...HEAD --check` reports nothing.
  - **Check results.** On e5fb7bd, `npm run build` exits 0 and `npm test` exits 0 with 4443 of 4443 tests in 115 files. Lint was not run, because the project has none. Linux with Node 22 was not run; CI runs it on the pull request.
- **Suggestion:** None.
- **Status:** open
