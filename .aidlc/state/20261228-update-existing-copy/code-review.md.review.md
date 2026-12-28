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
