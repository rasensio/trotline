---
artifact: code-review.md
reviewer: aidlc-reviewer
---

# Code review: 20261227-add-a-source-guide

First pass over `git diff main...HEAD`, with `main` at `de3dad6` and HEAD at `1009525` (49 files, 2,971 insertions, 32 deletions). HEAD differs from `49f4d4b` only under `.aidlc/state/20261227-add-a-source-guide/`.

Check results from the brief, macOS with Node.js 24:

- `npm run build` at `a7c88f9`: exit 0. `npx tsc --noEmit` on the tree of `49f4d4b`: exit 0.
- `npm test -- --shard=1/2` and `--shard=2/2` at `49f4d4b`: exit 0 both, 124 files, 4,882 tests passed.
- `npm audit` at `a7c88f9`: 0 vulnerabilities.
- The guide followed by script in a fresh clone at `49f4d4b` as `exampleWiki`: exit 0, 4,893 tests passed.
- Not run: Linux and Node.js 22 since the last merge of `main`. There is no lint or docs check, and no receipt, because `verify.command` is not set.
- The trial by a person (AC-12) has not been done. It is an open question on the pull request, not a finding here.

No finding is critical or major. There are 10 minor findings and 3 info blocks. No constitution file exists. The decision register (`.aidlc/decisions/decision-register.md`, ADR-0001) is not touched.

**Re-review.** Second pass over the whole of `git diff main...HEAD`, with `main` still at `de3dad6` and HEAD at `4beaf73` (50 files, 3,173 insertions, 32 deletions). The fixes are in `91cd741`. After it, only three records under `.aidlc/state/20261227-add-a-source-guide/` changed. Check results from the brief, all at `91cd741`:

- **macOS, Node.js 24:** `npm run build` exit 0. `npm test` in three shards, exit 0 each, 4,885 tests passed. `npm audit` reports 0 vulnerabilities. `npx tsc --noEmit` exit 0, run before two small edits that the build covered afterwards.
- **Linux, Node.js 22.24.0, fresh clone:** build exit 0. Three shards exit 0, 4,874 passed and 11 skipped.
- **The guide in a clone from GitHub as `exampleWiki`:** exit 0, 4,895 tests passed.
- **Not run:** there is no lint or docs check, and no receipt. The trial by a person (AC-12) is still open on the pull request.

All ten `resolved` findings are confirmed against `91cd741`, and no status changes. For F8 and F9 the proof is the changed assertion in `adding-a-source-guide.test.ts:78` and `:83`. Each fails on the text before the fix, but neither cites its finding. Both findings are minor, so the statuses stay. This pass adds two minor findings (F15, F17) and three info blocks (F14, F16, F18). Nothing is critical or major.

**Last re-review.** Third pass over the whole of `git diff main...HEAD`, with `main` still at `de3dad6` and HEAD at `a5bfdcf` (50 files, 3,255 insertions, 32 deletions). The fixes of the second pass are in `2767183`. After it, only three records under `.aidlc/state/20261227-add-a-source-guide/` changed. Check results from the brief, all at `2767183`:

- **macOS, Node.js 24:** `npm run build` exit 0. `npm test` in three shards, exit 0 each, 124 files, 4,886 tests passed. `npm audit` reports 0 vulnerabilities. `npx tsc --noEmit` exit 0.
- **Linux, `node:22` container, fresh clone:** install and build exit 0. Three shards exit 0, 4,875 passed and 11 skipped.
- **The address of F17:** `https://schema.ocsf.io/1.10.0/classes/role_management` answers 200. With the version in the guide changed to 1.9.0, the new test fails.
- **The commands of the guide in a clone from GitHub:** last run at `91cd741`, see `test-results.md`.
- **Not run:** there is no lint or docs check, and no receipt. The trial by a person (AC-12) is still open on the pull request.

F15 and F17 are confirmed against `2767183`, and the ten earlier `resolved` findings still hold. No status changes. This pass adds no finding, only four info blocks (F19 to F22). Nothing is critical or major.

## F1: The text of the guide is run by `npm test`, and its paths are not kept inside the copy [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/__tests__/source-guide.ts:87-100; tools/src/__tests__/adding-a-source-example.test.ts:64-67 and :83-95
- **Issue:** `filesOf` takes a path from the first line of each code block of `docs/adding-a-source.md` (`// <path>`), and `write` joins it to the temporary copy without a check. A path with `..` or an absolute path in the guide is written outside the copy. The TypeScript of the guide, its test included, is then run by Vitest in the copy. `problemsIn` checks only `log.ts` and the shape file, not the guide's test. So an edit to this Markdown file runs code on every machine and CI run of `npm test`. Nothing in the repository tells a reviewer of a docs-only change this. It is no vulnerability for outside input: only someone who can change the repository can change the guide.
- **Suggestion:** In `write`, or in `filesOf`, refuse a path that is absolute or has a `..` part, with a test that plants one. Say in the header of `source-guide.ts` and in the knowledge entry `source-guide` that the guide's code blocks are run by the tests, so a change to them is reviewed as code.
- **Status:** resolved (91cd741)

## F2: Trust boundaries that the diff touches [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole diff
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Nothing to report beyond F1.
  - **Subprocess:** `adding-a-source-example.test.ts` starts `process.execPath` with fixed arguments, without a shell. It passes the environment on without the `VITEST*` names, as `new-source.test.ts` does, and uses `--cache=false`, so nothing is written through the linked `node_modules`.
  - **File paths:** the copy is a new `mkdtemp` folder and is removed in `afterAll`. The bundle of hostile records is removed in `finally`.
  - **Replacement text:** `register` puts guide text into files with a function as the replacement, so `$` in the guide is not read as a pattern.
  - **Record content (untrusted):** both normalizers parse in `try`, check with `isFields`, read only text through `get` (own names), look the type up in a `Map`, take an address only through `isAddress`, and return fixed reasons. The hostile tests in `registered-example.ts:88-154` cover this for both sources, with `__proto__` and `constructor`.
  - **Secrets:** none in the diff. Test data uses reserved addresses and `example.*` domains, and a test checks that.
  - **Dependencies:** `package.json` and `package-lock.json` are unchanged.
  - **Not touched:** authentication, authorization, deserialization beyond `JSON.parse`, and the network.
- **Suggestion:** None.
- **Status:** open

## F3: AC-3 is not met for every command as written, and not at the reviewed code [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/adding-a-source.md:30-36, :167, :539; .aidlc/state/20261227-add-a-source-guide/test-results.md:42-57 and :81-96; code-complete.md:23
- **Issue:** AC-3 asks that every command of the guide works as written in a fresh clone, and that each was run once with its result in `test-results.md`.
  - **`git clone` and `cd trotline` were never run.** Both runs cloned from this computer or from a bundle. The records have only `git ls-remote` for the address. Entry 5 of `unattended-stops.md` allows that GitHub answers "not found" without a sign-in, which would stop an outside reader at the first command.
  - **The run after the merge of `main` is partial.** It covers "the edits of steps 2 to 9 that tests ask for", `npm run reference:update`, `npm test`, and steps 6 and 8. The `node -e` check of step 2 and `SEC_BUNDLE=… npm start` of step 5 were last run at `c61248a`, before the merge.
  - **Linux and Node.js 22 were not run after that merge.** The brief confirms this, and the guide names both.
- **Suggestion:** Once the branch is on GitHub, run the clone command of the guide without a sign-in and record the result. Run the commands of steps 2 and 5 again at the final commit. Record the Linux run of "Build and test" on the pull request in `test-results.md`. No test can show this: these are runs by hand.
- **Status:** resolved (91cd741) — no test can show it: the commands were run by hand at this commit, with the clone from GitHub and on Linux, see the last section of `test-results.md`

## F4: Two records say more than was done [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-add-a-source-guide/test-results.md:3; deployment-record.md:32
- **Issue:**
  - **`test-results.md:3`** says "All tests pass on macOS with Node.js 24 and on Linux with Node.js 22". For the code that ships, only macOS was run. Line 96 of the same file says "Linux was not run again".
  - **`deployment-record.md:32`** says that three later changes were not tried by another agent: two sentences of the last round and the entry for `SERVICES`. `code-complete.md:81` also names the new row under "If something fails", and the merge of entry 15 added the row for `workflow/README.md` in step 9. That makes five.
- **Suggestion:** Correct the first sentence of `test-results.md` to say which commit each platform was run at. List all five changes in the deployment record. Docs only, so no test can show it.
- **Status:** resolved (91cd741) — no test: only records change

## F5: The guide's lists of activities and its rule for `readOnly` are narrower than the code [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/adding-a-source.md:108-116 and :501; tools/src/backends/event-values.ts:18-19 and :64-68; tools/src/ocsf/types.ts:118, :279, :546
- **Issue:**
  - **`readOnly`:** the guide says it is "`true` for a read (6003 with the activity 2), and otherwise `false`". `readOnlyOf` also returns true for activity 5 (`LIST`) of 6003.
  - **Class 6003:** the table gives activities 1 to 4. The pinned type allows 5 too.
  - **Class 3002:** the table gives 2 of the 7 activities.
  - **Class 3008:** the table gives 3 of the 11, although the class table above it says "created, changed or assigned".
  - **Effect:** the guide then says "When none fits, use 99". A reader whose event lists something, or assigns a role, is sent to 99 while a specific number exists. For a list event the answer then says `readOnly: false`.
- **Suggestion:** Add activity 5 to the row of 6003 and to the sentence about `readOnly`. Say that the rows show the common activities, and that `tools/src/ocsf/types.ts` and the OCSF website have the rest. A test can compare the numbers in the table with the `activity_id` types.
- **Status:** resolved (91cd741) — no test: only the text of the guide changes

## F6: The tests of the example fail when a real source links an event of the same name to another technique [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/registered-example.ts:65-75; tools/src/__tests__/fixtures/acme-docs/tools/src/__tests__/acme-docs.test.ts:89-96; docs/adding-a-source.md:712-719; catalog/load.ts:63-67 and :109-116
- **Issue:** A lookup by the bare event type is shared by all packs: `keysOf` always gives the event alone as a key, and `linksByEvent` joins the links of every pack. The three tests that run in the copy expect exactly one technique for `user.login`, `share_link.create`, `session.start` and `page.delete`. If a real source links one of these names to another technique, `adding-a-source-example.test.ts` fails in the repository of that source. `user.login` is a common name; the audit log of GitHub has it. The guide does not say this: the row under "If something fails" covers only a placeholder that was left in. The fresh-clone run used the guide's own two event names, so it could not show this.
- **Suggestion:** In the three tests, expect exactly one technique only for the form with the service (`AcmeDocs:user.login`, `My Product:session.start`), and for the bare form expect that the answer contains it. Or say in step 6 and under "If something fails" that these four event names are taken by the tests. A test can add a third pack to the copy that links `user.login` to another technique.
- **Status:** resolved (91cd741)

## F7: A program that is stopped at the time limit may never report [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/adding-a-source-example.test.ts:48-62
- **Issue:** Unconfirmed: no check result shows it. `run` resolves on `close`. `new-source.test.ts:127-130` destroys both streams one second after a killed child exits, because "a program that it started can keep the output open" (found by an earlier review). The new `run` has no such step. If the inner Vitest is killed at 100 seconds while one of its processes still holds the pipe, `close` may not come. The setup then ends at the hook limit of 120 seconds without the output that would say what hung. The command that settles it: put an endless loop into `registered-example.ts` in a scratch copy and run `npm test -- tools/src/__tests__/adding-a-source-example.test.ts`.
- **Suggestion:** Use the same handling as `new-source.test.ts`, or share one `run` between the two files.
- **Status:** resolved (91cd741) — no test: it needs a program that hangs for 100 seconds. The handling is that of `new-source.test.ts`

## F8: The test for "each step says how to see that it worked" passes for a step that says there is no check [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/adding-a-source-guide.test.ts:75-79; docs/adding-a-source.md:509
- **Issue:** AC-1 asks that each step says how to see that it worked. Step 4 ends with "**Check:** none yet." The test looks only for the text `**Check:**`, so it would also pass if every step said "none". The statement itself is true: the shape file does not compile before the name is registered in step 5.
- **Suggestion:** Word step 4 as a check, such as "the build of step 5 shows it". Let the test refuse a check that starts with "none".
- **Status:** resolved (91cd741)

## F9: "Tool", "agent" and "analyst" are used without an explanation or a link [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/adding-a-source.md:4, :369, :503, :596, :638; tools/src/__tests__/adding-a-source-guide.test.ts:81-84
- **Issue:** AC-2 asks that each term of this project is explained at first use or linked. The guide says from its first paragraph that "the tools" search a source, names `evidence_search`, `list_sources`, `catalog_lookup` and `get_original`, and speaks of "an agent" and "an analyst". Neither the table of words nor a link says what a tool is, who the agent is, or who the analyst is. The test for AC-2 compares the table with a fixed list of eleven words, so it cannot notice a term that is missing from both.
- **Suggestion:** Add rows for "Tool" and "Agent" to the table of words, or one sentence with a link to the part of `README.md` that lists the tools.
- **Status:** resolved (91cd741)

## F10: Hunk trace, and tests read for passing with the code removed [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff
- **Issue:** Every hunk traces to a task or a logged entry. No hunk is untraced.
  - **T1, T2, T5:** `docs/adding-a-source.md`, `source-guide.ts`, `adding-a-source-guide.test.ts`.
  - **T3:** the fixture folder, `adding-a-source-example.test.ts`, `registered-example.ts`, `tsconfig.json`, `vitest.config.ts`.
  - **T4:** the five documents and the comment in `tools/src/backends/sources.ts`.
  - **Entry 12:** the second argument of `testFiles` in `time-limits.ts`, its test, and the one changed line in `new-source.test.ts`.
  - **Entry 15:** the `SERVICES` line in step 6, the `workflow/README.md` row, and both forms of an event in the example.
  - **Entry 16:** the one changed assertion in `okta-pack.test.ts:200`. It still pins what the answer says about Okta. Its test is the third check in `adding-a-source-example.test.ts`, which fails with the old assertion according to `test-results.md:94`.
  - **Tests with the code removed:** none found. The inner runs are guarded by the file names and by "3 passed (3)". The path check is guarded by a list of paths that must be found and by eight planted faults. The hostile tests fail for a quoted reason or an unchecked address according to `test-results.md:40`.
  - **Guide against code:** the outcomes and both error messages match `records.ts:128-150` and `normalizer.ts:115`. The options of `catalog:list` match `catalog/list.ts:80-89`, and all five scripts are in `package.json`. The statements named in step 9 exist in `README.md`, `docs/bundle-manifest.md`, `docs/ARCHITECTURE.md`, `catalog/README.md` and `workflow/README.md`. `AWS_SOURCES` is in `guidance-for-sources.test.ts:29`.
  - **Counts in the records:** 19 gaps in `trial-record.md`; 124 files and 4,882 tests; 125 files and 4,893 tests in the clone. They agree with each other and with the brief.
  - **AC-13 and AC-14:** no file under `evaluation/`, no package file and no server code beyond one comment is in the diff.
- **Suggestion:** None.
- **Status:** open

## F11: Two links in the table of words have the same text, "its website" [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/adding-a-source.md:54 and :58
- **Issue:** The accessibility requirement in `requirements.md` asks for "link texts that say where they lead". The rows for OCSF and ATT&CK both link with the text "its website", to two different sites. A list of links, as a screen reader gives it, shows two entries that cannot be told apart. Nothing else was found in this lens: headings are in order and a test checks that; indentation and names follow `.aidlc/context/style-guide.md`; the corrected statement about the lookup was also corrected in the example's document and test, as `changing-or-removing-a-feature.md` asks; the lessons digest has no entries.
- **Suggestion:** Write "the OCSF website" and "the ATT&CK website". Docs only, so no test can show it, unless `guides.test.ts` gets a check for repeated link texts with different targets.
- **Status:** resolved (91cd741) — no test: only the text of two links changes

## F12: The `design.md` of the instance still describes the lookup and the list of shared files as before the two merges [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-add-a-source-guide/design.md:41, :49, :53-65, :109
- **Issue:** `.aidlc/guidance/changing-or-removing-a-feature.md` says that when a statement is corrected, every file that repeats it is corrected too. `design.md` was not.
  - **Line 49** says that `catalog_lookup` "finds an event by its type alone". Entry 15 corrected this in the guide.
  - **Lines 41 and 53-65** describe edits in two tests at step 5 and a list of ten shared files. Entry 10 replaced that list with three test files and five documents.
  - **Line 109** says that the links from four files are tested. Five are.
  - `code-complete.md:74-85` names the differences, so a reader can find them, but the design reads as current.
- **Suggestion:** Add a short note at the top of `design.md` that points to entries 10, 12, 15 and 16 for what changed. Or accept the risk with that reason: the record is history, and `code-complete.md` lists the differences.
- **Status:** resolved (91cd741) — no test: only a record changes

## F13: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack is installed (`aidlc compliance list`, from the brief). No control was applied, and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F14: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/__tests__/source-guide.ts:101-109; tools/src/__tests__/adding-a-source-example.test.ts:48-78, :99-101 and :137-139
- **Issue:** The hunks of `91cd741` were checked against `.aidlc/guidance/secure-defaults.md`, and the whole diff was read again. Nothing new to report.
  - **F1 is fixed.** `filesOf` throws for an absolute path and for a path with a `..` part, before any file is written. The test at `:137-139` plants three such paths and cites `code-review F1`. It fails without the check, because each planted path has `my-source` in it and so reaches the check.
  - **The notice is in both places.** The header of `source-guide.ts` and the knowledge entry `source-guide` say that `npm test` runs the code blocks of the guide.
  - **`linkAlso` is safe.** It reads and writes two fixed paths inside the copy, and the link that it adds is fixed text.
  - **The handling of a stopped program** destroys only the two streams of the child.
  - **Unchanged:** no new subprocess, dependency, secret or network use. The statements of F2 still hold.
  - **Seen and not raised:** a guide path that starts with `node_modules/` passes the check and is written through the link into the real folder. The guide's code is run by the tests in any case, and a change to it is now reviewed as code, so the check guards against a mistake and not against an attacker.
- **Suggestion:** None.
- **Status:** open

## F15: Two records do not name what the first review pass changed [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-add-a-source-guide/deployment-record.md:59; code-complete.md:83-85
- **Issue:** Both places say what changed in review, and both name only what came with the merge of `main`. `91cd741` changed more. The records are incomplete, not wrong: line 32 of the deployment record does say "what the review changed in the text".
  - **In the guide:** three rows in the table of words, activity 5 and the sentence after the table of activities, the rule for `readOnly`, the check of step 4, two link texts, and the lookup test of step 8.
  - **In the tests:** `source-guide.ts` now refuses a path outside the project, and the copy gets a second link for two event names.
- **Suggestion:** Add one sentence to each place that names these changes and points to `code-review.md`. Or accept the risk with the reason that `code-review.md` lists each finding and its commit. Only records change, so no test can show it and no test run is needed again.
- **Status:** resolved (2767183) — no test: only records change

## F16: Fixes confirmed, hunk trace and statements against the code, re-review [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff; `git diff 1009525 91cd741`; `git diff 91cd741 HEAD`
- **Issue:** Each `resolved` finding was checked against `91cd741`, and the whole change was read again. Beyond F15, nothing new in this lens.
  - **F3:** the last section of `test-results.md` has the clone from the address of the guide without a sign-in, the commands of steps 2 and 5, and the Linux run, all at `91cd741`. These are runs by hand, as its status says.
  - **F4, F12:** the first sentence of `test-results.md`, line 32 of the deployment record and the note at the top of `design.md` are corrected.
  - **F5:** the row of 6003 has activity 5, which `tools/src/ocsf/types.ts:546` allows. The rule for `readOnly` matches `event-values.ts:64-68`, also for 99.
  - **F6:** the three tests expect exactly one technique only with the service before the event. The copy now gets `user.login` and `session.start` a second time, under the other source and with T1110. The brief confirms that the old assertion fails with these links.
  - **F7:** the handling is the same as in `new-source.test.ts:127-130`.
  - **F8, F9:** the check of step 4 is worded as a check, and the table has the three rows. The link to `README.md#whats-in-the-box` leads to a heading that exists, and `guides.test.ts:287-306` checks it. The pattern for F8 refuses only a lower-case "none".
  - **F11:** the two links in the table have different texts. F17 is about a link that `91cd741` added.
  - **Hunk trace:** every hunk of `91cd741` traces to one of F1, F4 to F9, F11 and F12. The changed row in `trial-record.md` repeats the statement that F6 corrected. `4beaf73` changes only records, for F3 and F4. The earlier hunks trace as F10 says.
  - **Tests with the code removed:** none found. The test for F1 fails without the check, and the inner tests fail with the old assertions of F6.
  - **Counts:** 1924+1473+1488 = 4,885; 1922+1472+1480 = 4,874, and with the 11 skipped that is 4,885; 1926+1476+1493 = 4,895. The test of step 8 has 7 tests, as the record says. The deployment record has 4,885.
  - **Deployment record against the code:** only a comment differs in the server code; nothing under `evaluation/` and no package file is in the diff; the five linking documents are those that the test names; `main` has no commit that the branch lacks.
- **Suggestion:** None.
- **Status:** open

## F17: The fix of F5 added a second link with the text "The website of OCSF", to another page [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** docs/adding-a-source.md:57, :118 and :361; tools/src/__tests__/source-guide.ts:56 and :60
- **Issue:** The accessibility requirement in `requirements.md` asks for "link texts that say where they lead". This is the rule of F11.
  - **Same text, two targets.** Line 57 links "the website of OCSF" to `https://schema.ocsf.io/`. Line 118 links "The website of OCSF" to `https://schema.ocsf.io/1.10.0/classes/role_management`. A list of links shows two entries that cannot be told apart.
  - **The sentence says more than the link gives.** It says that the page "has all of them for each class". The address is the page of Role Management alone.
  - **The version is written by hand.** Line 361 tells the reader never to write the number of the OCSF version. No test compares the address with `OCSF_VERSION`, because the checks of the guide leave out every address with a scheme.
  - **Unconfirmed:** no check result shows that the address opens. `curl -sI https://schema.ocsf.io/1.10.0/classes/role_management` settles it.
- **Suggestion:** Give the link at line 118 a text that names its page, such as "the page of Role Management on the OCSF website", and say that each class has such a page. A test can compare the version in the guide's OCSF addresses with `OCSF_VERSION`. Without that test the change is docs only, and no test can show it.
- **Status:** resolved (2767183)

## F18: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack is installed, according to the brief. No control was applied, and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F19: No findings — security, last re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/__tests__/adding-a-source-guide.test.ts:13 and :82-86; docs/adding-a-source.md:118-120; whole diff
- **Issue:** The hunks of `2767183` were checked against `.aidlc/guidance/secure-defaults.md`, and the whole diff was read again. Nothing new to report.
  - **The new test touches no trust boundary.** It reads the guide and the constant `OCSF_VERSION`. It starts no program, writes no file and uses no network.
  - **Its pattern is safe.** `/schema\.ocsf\.io\/(\d[\w.-]*)/g` has one repetition without nesting, and it runs on a file of the repository.
  - **The changed sentence of the guide is outside every code block,** so `npm test` does not run it.
  - **Unchanged:** no new subprocess, file path, dependency or secret. The statements of F2 and F14 still hold, and the check of F1 is in place at `source-guide.ts:104-107` with its test.
- **Suggestion:** None.
- **Status:** open

## F20: No findings — adversarial, last re-review [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff; `git diff 91cd741 2767183`; `git diff 2767183 HEAD`
- **Issue:** F15 and F17 were checked against `2767183`, the ten earlier fixes against the code as it is now, and the whole change was read again. Nothing new is worth a finding.
  - **F15 is fixed.** `code-complete.md:87` and `deployment-record.md:59` name what the first review pass changed, and both point to `code-review.md`. Only records change, as its status says.
  - **F17, link and sentence:** line 119 links "the page of Role Management" to the page of that class. The sentence says that each class has such a page. The text of line 57 is no longer used for a second target.
  - **F17, version:** the test at `adding-a-source-guide.test.ts:82-86` cites `code-review F17`. It compares each version in an OCSF address of the guide with `OCSF_VERSION`, which is `1.10.0` in `tools/src/ocsf/version.ts:2`. The address of line 57 has no version, and the pattern leaves it out.
  - **F17, the test can fail.** It fails when the guide has no such address, and the brief confirms that it fails for 1.9.0. It would pass on the guide of `91cd741`, which already had 1.10.0: it covers the missing check, and no test can show a link text. The finding is minor, so the status stays.
  - **F17, the address:** the brief confirms that it answers 200. The page has the activities 4, 6 and 8 for assigning, which fits "assigning rights to a role", and `tools/src/ocsf/types.ts:279` allows them.
  - **Hunk trace:** the sentence in the guide and the test trace to F17. The sentences in `code-complete.md` and `deployment-record.md` trace to F15. The other hunks in the records carry the results of the second pass. `a5bfdcf` changes only three records. The earlier hunks trace as F10 and F16 say.
  - **Counts:** 1925+1473+1488 = 4,886 on macOS; 1923+1472+1480 = 4,875 on Linux, and with the 11 skipped that is 4,886. Both are one more than at `91cd741`, which is the new test. `test-results.md:88-89` and `deployment-record.md:49-50` have these numbers and name `2767183`.
  - **AC-3:** `test-results.md:92` says that the commands of the guide were last run at `91cd741`, and that only one sentence with its link and one test changed afterwards. The diff confirms this: no command of the guide differs.
  - **AC-13 and AC-14:** still nothing under `evaluation/`, no package file, and no server code beyond one comment in the diff.
  - **Seen and not raised:** the list "In the tests" in `code-complete.md:87` does not name the new test for the OCSF version. That sentence points to `code-review.md`, which has F17. The sentence at lines 118-120 of the guide has uneven line breaks since the fix, which changes nothing in the rendered page.
  - **Not a finding here:** the trial by a person (AC-12) is still not done. It is the open question on the pull request.
- **Suggestion:** None.
- **Status:** open

## F21: No findings — project rules, last re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** docs/adding-a-source.md, all links and headings; tools/src/__tests__/adding-a-source-guide.test.ts:82-86; the records of the instance
- **Issue:** Checked against the always-read guidance layers, `changing-or-removing-a-feature.md`, `.aidlc/context/style-guide.md` and the decision register. Nothing to report.
  - **Link texts (`requirements.md`, accessibility):** every link text of the guide was read again. No text is used for two targets. "the website of MITRE ATT&CK" and "The website of ATT&CK" lead to the same site. The three links to the document for Okta have three texts.
  - **Headings:** in order, and a test checks that. No step depends on a picture or on colour.
  - **A corrected statement and its copies (`changing-or-removing-a-feature.md`):** the statement that one page "has all of them for each class" was only in the guide. The records, the example's document and the knowledge entries do not repeat it. This file quotes it in F17 as what was found.
  - **Style guide:** the new test has two-space indentation and camelCase names, like the tests beside it.
  - **Decision register:** ADR-0001 is not touched, and no package is added. No constitution file exists. The lessons digest has no entries.
- **Suggestion:** None.
- **Status:** open

## F22: No findings — compliance, last re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack is installed, according to the brief. No control was applied, and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
