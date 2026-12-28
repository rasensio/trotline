---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at a0ff673
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md` and the security requirement in `requirements.md`.
  - **Trust boundaries touched:** none in code that runs in the product. The only executable hunk is in `tools/src/__tests__/guides.test.ts`, which reads `README.md` through the existing `read` helper at a fixed path. No user input, subprocess, query, deserialization or authentication code changes.
  - **Secrets:** none in the diff. The new README section shows no credential value, not even an example.
  - **Advice to delete:** step 3 limits deletion to things "made only for this tool" and says "Keep anything that something else uses", as the requirement asks.
  - **Code the text describes:** `bin/sec-tools-server.sh:15-20` starts whatever is in `dist/`. `tools/src/config.ts:27-32` refuses `SEC_BACKEND=aws` in any letter case, before it looks at `SEC_BUNDLE`. `adapters/claude-code/start.sh:27-29` refuses `--aws`, `--region` and `--profile`. `.gitignore:5` ignores `dist/`. The section's statements about a rebuild match this code.
  - **Dependencies:** `package.json` and `package-lock.json` are not in the diff. `npm audit` at a0ff673 reports 0 vulnerabilities.
  - **Related:** F2 and F3 concern how exactly the section states when the old AWS access ends. They are wording gaps, not vulnerabilities, so they sit under the adversarial lens.
- **Suggestion:** None.
- **Status:** open

## F2: The AWS warning says access ends at the rebuild, but a running server keeps the old code [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** README.md:208-209
- **Issue:** "A copy set up for AWS before 2026-12-28 can still reach the account until you rebuild it." A tool server that an MCP host started before the rebuild has the old code loaded, so the build does not stop it; only a restart does. The section does give the restart (lines 202-204 and 209-210), so a reader who follows every step is safe. But the one sentence that states when access ends names the wrong moment, and it is the sentence someone with an AWS setup reads most closely. `unattended-stops.md` entry 2 added the restart to AC-1 for exactly this reason: "a running process keeps the old code after a rebuild". `test-results.md`, "A real old copy", tested only fresh starts, so no result covers a server left running.
- **Suggestion:** Say "until you rebuild it and restart the tool server". That still meets AC-2. Change the matching string in `guides.test.ts:220` and the copy of the section in `design.md` in the same commit.
- **Status:** resolved (6fef275). The AC-2 test pins the new sentence and fails on the README from before the fix.

## F3: "before 2026-12-28" leaves out copies built on the day of the removal [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** README.md:208
- **Issue:** Live AWS access was removed by merge 085ae61, dated 2026-12-28 09:40 -0500. A copy cloned or pulled and built earlier that day still has the AWS backend, but "set up for AWS before 2026-12-28" tells its owner they are not affected. What decides it is whether the copy was last built from code older than the removal, not the day it was set up. Few people are affected. The wording comes from AC-2 and the roadmap item.
- **Suggestion:** Either write "before live AWS access was removed on 2026-12-28", updating `guides.test.ts:220` and `design.md` with it, or mark this `accepted-risk` because AC-2 fixes the wording and the window is a few hours.
- **Status:** resolved (6fef275). Same sentence and test as F2.

## F4: Two required statements can be deleted from the section without a test failing [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/guides.test.ts:217-225
- **Issue:** `npm test` at a0ff673 exits 0 with 209 tests, and the two new tests do fail without the section (`test-results.md`, Results). Two statements the requirements ask for are not pinned, so a later edit could drop them unnoticed, which is the risk design decision 4 gives for having the tests at all.
  - **The MCP host entry:** AC-2 says to remove the settings "from the tool's entry in the MCP host". No assertion covers "In the MCP host, open the tool's entry." (README.md:212).
  - **The limit on deletion:** the security requirement limits deletion "so that nobody removes access that something else uses". No assertion covers "Keep anything that something else uses." (README.md:218). The test checks "made only for this tool" but not this sentence.
- **Suggestion:** Add two `toContain` lines to the AC-2 test, one for each sentence.
- **Status:** resolved (6fef275). Both `toContain` lines added; the test fails when either sentence is removed.

## F5: Every hunk traces to T1 or a cited criterion [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:** Records what was traced and compared.
  - **`README.md`, lines 191-218:** T1, AC-1 and AC-2. The text is word for word the section in `design.md`. The commands are in the required order, the link `#connect-to-an-mcp-host` leads to a heading that exists, and `clean` and `build` exist in `package.json`.
  - **`guides.test.ts`, lines 202-226:** T1, AC-1 and AC-2. The code is word for word the code in `design.md`. The section regex stops at the next `## ` heading and does not stop at `### `; if the section is missing or last in the file, the test fails and does not pass empty.
  - **`guides.test.ts`, line 85:** only the test title changes, to cite AC-4. The `LIVE_AWS` patterns and the assertion are untouched, so the check still covers all of `README.md`, the new section included. Traces to T1 through AC-4. `design.md` and `code-complete.md` say the existing test "does not change"; that predates this rename, and `test-results.md` and `deployment-record.md` state it correctly.
  - **`.aidlc/knowledge/decisions/update-section-avoids-rejected-names.yaml`:** design decision 1. See F6.
  - **Instance records under `.aidlc/state/20261228-update-existing-copy/`:** lifecycle records. Their counts (12 files, 209 tests) match the check results in the brief.
  - **Earlier setup paths:** the pre-removal README, adapter guide and authentication guide (read with `git diff 085ae61^1 085ae61`) had people set `SEC_BACKEND`, `AWS_REGION`, `AWS_PROFILE` and optionally the credential variables, and create a role, policy, profile or access key. Steps 1 and 3 cover all of these. Settings exported in a shell rather than a host entry are harmless after the rebuild, as the risk table in `design.md` says.
- **Suggestion:** None.
- **Status:** open

## F6: The decision entry does not name its design, and three of four decisions have no entry [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/knowledge/decisions/update-section-avoids-rejected-names.yaml:7; design.md, Decisions
- **Issue:** `.aidlc/skills/aidlc-design.md`, step 7: "Persist every other accepted decision as a `decision` entity". `design.md` records four decisions and says none is project-wide, so all four fall under that sentence. Only decision 1 has an entry. That entry has `source: agent-inferred`, while the earlier entries name their design, for example `live-aws-refused-by-name.yaml` with `source: .aidlc/state/20261227-remove-live-aws/design.md`. A reader of the knowledge graph cannot find where this decision was made.
- **Suggestion:** Set the entry's `source` to `.aidlc/state/20261228-update-existing-copy/design.md` with `aidlc knowledge update`. Add entries for decisions 2 to 4, or mark this `accepted-risk` on the ground that they are local to one README section. No test can show this; it is a records-only change.
- **Status:** resolved (6fef275). `source` set and entries added for decisions 2 to 4. No test can show this; it is a records-only change.

## F7: No findings — project rules, other than F6 [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Records what was checked beyond F6.
  - **`.aidlc/context/style-guide.md`:** the new test code uses 2-space indentation and camelCase (`updateSection`), and adds no import.
  - **`.aidlc/guidance/accessibility.md`:** headings go from level 2 to level 3 with no gap, the commands are in one fenced block, and the clean-up is an ordered list.
  - **`.aidlc/guidance/api-conventions.md`:** does not apply; the change has no API.
  - **`.aidlc/guidance/lessons-digest.md`:** has no entries yet.
  - **Constitution and decision register:** `.aidlc/context/constitution.md` does not exist, and no project-wide decision is made or touched.
  - **`CLAUDE.md`, State Protocol:** the phase files for requirements, design, implementation and testing are updated. `transitions.log` is not in the diff because `.gitignore:9` ignores `*.log`.
  - **Not run:** the project has no lint or docs check command.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed, per the brief. No compliance check was run, no control applies, and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 8f2c3b9
- **Issue:** Re-review. The whole change was read again from the merge base, not only fix commit 6fef275.
  - **Trust boundaries touched:** still none in code that runs in the product. The fix changes three lines of `README.md`, one assertion string and two added assertions in `tools/src/__tests__/guides.test.ts`, the copy of both in `design.md`, and four decision entries. The test still reads only `README.md` at a fixed path.
  - **Secrets:** none in the diff, including the decision entries and the instance records. The section still shows no credential value.
  - **The new warning against the code:** "A copy that was set up for AWS and built before that change can still reach the account until you rebuild it and restart the tool server."
    - `bin/sec-tools-server.sh:15-20,92` starts whatever is in `dist/`, so the build decides which code runs.
    - `tools/src/config.ts:27-32` refuses `SEC_BACKEND=aws` only once it is compiled.
    - A process that is already running keeps the code it loaded, so the restart is needed.
    - Merge 085ae61 is dated 2026-12-28 09:40 -0500, so "stopped connecting to AWS on 2026-12-28" is correct.
  - **Advice to delete:** unchanged, and now pinned by a test (F4).
  - **Dependencies:** `package.json` and `package-lock.json` are not in the diff. `npm audit` at 8f2c3b9 reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F10: The four resolved findings are fixed by 6fef275, and its hunks trace [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** commit 6fef275; whole change at 8f2c3b9
- **Issue:** Re-review. Each finding marked `resolved` was checked against the commit it names.
  - **F2, confirmed:** README.md:208-210 now ends the access at "rebuild it and restart the tool server". `guides.test.ts:219-222` pins the whole sentence and cites `code-review F2, F3`. The README before the fix does not contain that sentence, so the test fails on it.
  - **F3, confirmed:** the same sentence now says "built before that change", so what decides is the build and not the day of setup. Same test.
  - **F4, confirmed:** `guides.test.ts:223-225` adds the two `toContain` lines and cites `code-review F4`. `test-results.md`, "After the review fixes", records that removing either sentence fails the test.
  - **F6, confirmed:** `update-section-avoids-rejected-names.yaml:7` names the design, and three new entries cover decisions 2 to 4, each with the same `source`. The status gives the reason no test can show it.
  - **Check results:** `npm run clean && npm run build` exit 0 and `npm test` exit 0 with 12 test files and 209 tests, both on 8f2c3b9. The count is unchanged because the fix adds assertions to an existing test. Linux with Node 22 was not run; only CI on the pull request runs it.
  - **Tracing of the fix:** every hunk of 6fef275 traces to F2, F3, F4 or F6. Commit 8f2c3b9 touches only `code-review.md.review.md` and `test-results.md`. The README section and the test code are still word for word the copies in `design.md`.
  - **The new text against the existing check:** the section contains no match for any `LIVE_AWS` pattern, so AC-4 holds with no exception.
  - **Left as it was:** `design.md` (Summary) and `code-complete.md` still say the existing test "does not change", though its title now cites AC-4. F5 recorded this in the first pass. It is not a claim the fix corrected.
- **Suggestion:** None.
- **Status:** open

## F11: AC-2 in `requirements.md` still states the claim that F2 and F3 corrected [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261228-update-existing-copy/requirements.md, AC-2 and the second user story; README.md:202
- **Issue:** `.aidlc/skills/aidlc-code-review.md`, step 4: "A fix that corrects a claim first searches this instance's records under `.aidlc/state/<instance>/` ... for the same claim, and corrects every copy in the same commit." Commit 6fef275 corrected `README.md`, the test and `design.md`, but left these copies.
  - **`requirements.md`, AC-2:** "a copy set up for AWS before 2026-12-28 can still reach the account until it is rebuilt". The README no longer says this, on purpose, yet the test title still cites AC-2. Someone who checks the section against the criterion finds a different date rule and no restart, with nothing to say which is right.
  - **`requirements.md`, second user story:** "the old access stays until I rebuild". Same claim.
  - **`README.md:202`, weaker:** "The old server keeps running until you rebuild". This is AC-1's wording and the next sentence gives the restart, so a reader is not misled. It is noted only because it names the same moment as the sentence F2 changed.
  - **Not counted:** `roadmap-item.md` is the input the instance was promoted from, not a record this instance wrote.
- **Suggestion:** Take one of the two.
  - **Correct the record:** add to AC-2 that the review changed the wording to "built before that change ... until you rebuild it and restart the tool server (code-review F2, F3)", and change the user story to match. That edit is inside the instance directory. README.md:202 can stay.
  - **Accept the risk:** mark this `accepted-risk`, on the ground that the README, the test and `design.md` agree and the criterion's intent is met.

  No test can show this; it is a records-only change.
- **Status:** resolved (3d802da). AC-2 and the user story corrected; README.md:202 stays, because the next sentence gives the restart. No test can show this; it is a records-only change.
