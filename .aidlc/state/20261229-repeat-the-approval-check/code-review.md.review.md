## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 19ef0ab
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`; no vulnerability and no secret in the diff. Trust boundaries the diff touches:
  - **Authorization (what Claude Code may do without asking).** `adapters/claude-code/start.sh`, `mcp.json`, `package.json` and `package-lock.json` are identical to the merge base (`git diff 9cccfc9 HEAD` on these paths is empty), and the `ARG CLAUDE_CODE_VERSION=2.1.358` line is unchanged. The guide's `sed` only removes a name from the copy, and the steps do not ask the maintainer to loosen a setting.
  - **Subprocess construction.** In `check()` the argument is typed by the maintainer, is quoted, and only selects a file under `adapters/claude-code/`.
  - **Deserialization.** The Node filter runs `JSON.parse` on Claude Code's own output and only prints. Tool result text goes through `JSON.stringify`, so control characters in it reach the terminal escaped.
  - **Data leaving the machine.** Only the bundled sample goes to the model provider, and the guide says so before the first command. `--no-session-persistence` keeps no transcript.
  - **Secrets and sign-in.** The steps use the maintainer's existing sign-in and contain no credential. `test-results.md` describes the user's hooks in general words, with no path or value.
  - **Test file.** `new RegExp(pattern)` is built from text of the repository's own guide, in a test only.
  - **Related finding.** The two unattended runs that used the machine's sign-in are a rules matter, in F7.
- **Suggestion:** None.
- **Status:** open

## F2: The guide does not say how to read two `Call` lines, or a failure that is not a refusal [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** adapters/claude-code/README.md, "For maintainers: checking what Claude Code approves", the filter line `for (const a of answers) console.log("Call:", ...)` and the list under "Any other result means one of these"
- **Issue:** Two readings are left to the maintainer, both in the direction of a false alarm, not a false pass.
  - **More than one `Call` line.** The filter prints one line per tool result and does not name the tool. If the model, after the refusal in the second start, calls another approved tool, the output is `refused or failed` followed by `ran`. That is neither column of the table and can be read as "The call also runs with the copy". `design.md`, "Risks", names this case ("With two, both must agree with the table"), but the guide does not carry it.
  - **A failure that is not a refusal.** With `start.sh` as it is, a tool server error also prints `refused or failed`, with `Permissions denied: none`. The only bullet that fits is "The list does not approve the tool", which is not what happened.
- **Suggestion:** Print the tool name on each `Call` line, by matching `tool_use_id` to the `tool_use` blocks of the assistant events. Add one sentence saying that only calls of `mcp__sec_tools__list_sources` count, and that a `refused or failed` with `Permissions denied: none` is a failed call, so the check showed nothing.
- **Status:** resolved (aed5840)

## F3: The test does not guard the body of `check()` or two of the facts it cites [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/approval-check-docs.test.ts, `COMMANDS` and `FACTS`
- **Issue:** The test would fail with the section or the comment removed, so it is not empty. It leaves these gaps, found by reading and not by running a planted case:
  - **The `check()` body.** `COMMANDS` holds only the line `check() {`. The `bash "adapters/claude-code/$1" -- -p ...` line, `< /dev/null` and the whole Node filter can be changed or deleted and `guideProblems` still returns `[]`. With `$1` replaced by `start.sh`, both starts would run the same script, and the tests titled for AC-1 would pass.
  - **The build.** AC-5 asks that the section say the check needs a build. `FACTS` has only "a signed-in Claude Code of the new version".
  - **The number of tools.** The table's `10` and "ten tools" are fixed words, not tied to the length of `ALLOWED_TOOLS`. The section above tells maintainers how to add a tool, and nothing fails when this section then names the old number.
- **Suggestion:** Add to `COMMANDS` the `bash "adapters/claude-code/$1"` line and the `Call` and `Permissions denied` lines of the filter. Add "You need a build" to `FACTS`. Compare the table's number with the count of names in `ALLOWED_TOOLS`.
- **Status:** resolved (aed5840)

## F4: A copy that is left behind goes into the Docker image and into `git add` [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** adapters/claude-code/README.md, the `sed ... > adapters/claude-code/start-without-tool.sh` step; `.dockerignore:18`; `Dockerfile:25`; `.gitignore`
- **Issue:** The copy is written into `adapters/claude-code/`. `.dockerignore` lets that folder through, `Dockerfile:25` copies it whole, and `.gitignore` does not name the copy. The check is done while changing the image's version, so an image build or a commit before the `rm` step picks the copy up; this is likeliest when a start fails and the maintainer stops to find the cause. The copy approves one tool fewer, so the harm is clutter, not a wider permission. `design.md`, "Risks", relies on `git status`, which the guide does not mention.
- **Suggestion:** Add `adapters/claude-code/start-without-tool.sh` to `.gitignore` and `.dockerignore`, or add a sentence that `git status` must show no new file before the version change is committed or the image is built.
- **Status:** resolved (aed5840)

## F5: The deployment record points to a section of `code-review.md` that does not exist [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261229-repeat-the-approval-check/deployment-record.md, "Checklist", rows "Build, tests and `npm audit`, macOS" and "Code review, security included"
- **Issue:** The checklist says `see code-review.md, "Checks on the final code"`. At 19ef0ab there is no `code-review.md` (`phase-review.yaml` has it `not-started`), and step 8 of `.aidlc/skills/aidlc-code-review.md` does not list such a section among its contents. Until that file is written with that heading, the row has no evidence behind it.
- **Suggestion:** When `code-review.md` is written, give it a section with exactly this title, carrying the commands, the commit and the exit codes. Otherwise put the results in the checklist row itself.
- **Status:** resolved (d297782) — records only, so no test can show it

## F6: Hunk tracing and claims that were read but not run [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:** Every hunk traces to a task or a phase record.
  - **T1:** the `README.md` section and the guide part of the test, commit f021f73.
  - **T2:** the `Dockerfile` comment and its part of the test, commit e094d91.
  - **Testing phase:** the header comment of the test, commits 2541e9c and c75978e, explained in `test-results.md`, "Coverage".
  - **Design phase:** the decision file, commit a2a7848.
  - **Everything else** is the instance's own state.

  Criteria: AC-1 to AC-6 are met by the texts as read. AC-8 is confirmed by the empty diff named in F1. AC-7 rests on `test-results.md`; see F7 for how that run came about. The check results in the brief (build, `tsc`, 2,730 tests and `npm audit`, all exit 0 on 19ef0ab) show no failure.

  Confirmed by reading:
  - The section has four `bash` blocks, as `code-complete.md` and `test-results.md` say.
  - `README.md` has not changed since f021f73, so the run "on the code of cf7d34d" followed the guide as it now stands.
  - The `sed` pattern matches only `start.sh:82`.
  - The Node filter has no single quote and no `!`, so it survives the single-quoted paste in Bash 3.2 and zsh.
  - The figure "about 0.07 USD" comes from `unattended-stops.md` entry 14 of `20261227-host-adapters`; this instance did not measure the cost and says so.
  - `main` has moved by one instance (`20261229-no-short-test-limits`). It touches none of `README.md`, `Dockerfile` or `start.sh`, and the new test file sets no time limit of its own.

  Not run by me, and not shown by any result in the brief:
  - the guide's commands in any shell;
  - anything on Linux;
  - the real Claude Code.

  The requirement "the commands work ... on Linux" is supported only by reading: `sed` without `-i`, `diff`, a shell function and `node -e`.
- **Suggestion:** None.
- **Status:** open

## F7: A hard-stop class was decided as an "interpretation" in unattended mode [major] [resolved]
- **Lens:** project rules
- **Severity:** major
- **Section:** .aidlc/state/20261229-repeat-the-approval-check/unattended-stops.md, entries 10 and 8; test-results.md, "Following the steps (AC-7)"
- **Issue:** Entry 10 names its own source as "aidlc-testing, Security Confirmation ... Use of real credentials or sensitive data", and then records that the session went on, with **Type:** `interpretation`. Three rules say otherwise:
  - `.aidlc/skills/aidlc-testing.md`, "Security Confirmation": "Unattended ... everything this section asks to confirm is a hard stop".
  - `.aidlc/resources/rules/unattended.md`, `testing-security`: "**hard stop**: production-like environments, real credentials, destructive operations".
  - The same file, "Hard stop", item 3, lists "handling real credentials".

  The entry's reason is that the roadmap item asks for the run and that no credential was read. It cites no permission from a person. The matching entry of the earlier instance did: `20261227-host-adapters/unattended-stops.md` entry 14 says "The maintainer allowed checks by hand with this sign-in for the autopilot run (2026-12-28)". Whether that permission covers an unattended agent in this instance is a person's call, and nothing in this instance records it.

  Entry 8 is the same class by accident. A trial in implementation started the real Claude Code twice with the machine's sign-in, because zsh's startup file put the real program before the stand-in on the `PATH`. It is logged honestly, also as `interpretation`.

  I do not doubt the result of the run: the copy was refused under the same settings as the first start, which is a sound control. The finding is that the only evidence for AC-7 was produced by a step the rules reserve for a person, with no person's word on record.
- **Suggestion:** Do not rerun anything unattended. In entry 10, name the permission that the session relied on, if there was one, with its date. Otherwise change the entry's **Type** to `open-question` with a `**Check:**` line, so that the pull request is not merged before a person has confirmed the record or followed the steps again. In `test-results.md`, say on whose authority the run was made. For entry 8, add how a later trial keeps the real program off the `PATH`, for example a non-interactive shell with a fixed `PATH`. This is a change of records only; no test can show it.
- **Status:** resolved (d297782) — records only, so no test can show it

## F8: AC-8, an "Unchanged behaviour" criterion, has no test [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261229-repeat-the-approval-check/test-results.md, "Coverage"; unattended-stops.md, entry 11
- **Issue:** `.aidlc/skills/aidlc-testing.md`, step 2, "Unchanged behaviour": "each criterion under that heading in `requirements.md` gets a test that passes before the change and after it". AC-8 is covered only by an `ac-coverage` line that cites a diff. Entry 11 logs this as a `deviation`, which `unattended.md` defines as "a design detail not followed"; this is a skill instruction, not a design detail. The stated reason holds for the version (a test that fixes `2.1.358` would fail at the next bump), and `start-server.test.ts` already compares the list with the server. The claim itself is true: I confirmed the empty diff against 9cccfc9.
- **Suggestion:** Accept with the reason already recorded, or add a test citing `20261229-repeat-the-approval-check/AC-8` that needs no fixed version, for example that `ALLOWED_TOOLS` holds exactly ten full names with no pattern.
- **Status:** accepted-risk — a test that fixes the version would fail at the next version change, the moment the guide is written for, and start-server.test.ts already compares the list with the server

## F9: The decision entry names no source, although the decision is in `design.md` [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/knowledge/decisions/approval-check-in-guide.yaml, `source:`
- **Issue:** The entry has `source: agent-inferred`. The other entries of the register that I read name the artifact: `adapter-allows-tools-by-name.yaml` has `source: .aidlc/state/20261227-host-adapters/design.md`. This decision is written down in this instance's `design.md`, "Decisions", items 3 and 4. I found no written rule that sets the field, so this is a note on consistency and not a broken rule. Its content agrees with the guide as built.

  The rest of the lens found nothing:
  - `AGENTS.md`: the test is Vitest in `tools/src/__tests__/`, 2-space, camelCase; no credential or case data; the tools and `prompt.md` are untouched.
  - Style guide: followed.
  - `secure-defaults.md`: see F1.
  - `accessibility.md` and `api-conventions.md`: no interface or API in the change. The guide gives results in words.
  - `lessons-digest.md`: no entries.
  - `.aidlc/context/constitution.md`: does not exist.
- **Suggestion:** Set `source` to `.aidlc/state/20261229-repeat-the-approval-check/design.md` if the register is edited by hand in this project; otherwise leave it.
- **Status:** open

## F10: No pack installed [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed, per the brief. No compliance check was run, and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

<!-- model: claude-fable-5-2 -->

## F11: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 26d19f8
- **Issue:** Checked again against `.aidlc/guidance/secure-defaults.md`; no vulnerability and no secret in the diff. The fixes after the first pass (aed5840, d297782, 26d19f8) changed sentences of the guide, the test and this instance's records, and no command. Trust boundaries the diff touches:
  - **Authorization (what Claude Code may do without asking).** `git diff 9cccfc9 HEAD` on `adapters/claude-code/start.sh`, `mcp.json`, `package.json`, `package-lock.json`, `.gitignore` and `.dockerignore` is empty. The `ARG CLAUDE_CODE_VERSION=2.1.358` line is unchanged. The copy lacks one tool and adds none, and the new sentences do not ask the maintainer to loosen a setting.
  - **Subprocess construction.** `check()` is as in the first pass: the argument is typed by the maintainer, is quoted, and selects a file under `adapters/claude-code/`.
  - **Deserialization.** The Node filter is unchanged: `JSON.parse` on Claude Code's own output, and tool result text printed through `JSON.stringify`.
  - **File paths.** The copy is written to a fixed path. The new sentence asks for its removal before an image build or a commit.
  - **Data leaving the machine.** Only the bundled sample, and the guide says so before the first command.
  - **Secrets and sign-in.** No credential in the diff. The records name the sign-in only in words. The permission that entry 10 now cites is a rules matter, in F14.
  - **Test file.** The new `approvedTools` uses a literal pattern on the repository's own `start.sh`. `new RegExp` is still built only from the guide's text and from the test's own constants.
  - **Dependencies.** Unchanged. The brief gives `npm audit` exit 0 on aed5840.
- **Suggestion:** None.
- **Status:** open

## F12: The resolved findings F2 to F5 hold against their commits and tests [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** aed5840 (`adapters/claude-code/README.md`, `tools/src/__tests__/approval-check-docs.test.ts`); d297782 (`code-review.md`, `test-results.md`, `unattended-stops.md`)
- **Issue:** Read `git diff 19ef0ab 26d19f8` and the whole change again. I ran no test; the results are those in the brief (build, `tsc`, 2,740 tests and `npm audit`, all exit 0 on aed5840).
  - **F2, confirmed.** The guide has a bullet for `Permissions denied` showing `none` although the call did not run, and the last bullet now names more than one `Call` line. The bullet for a refusal with `start.sh` now asks that `Permissions denied` name the tool. The fix does not print the tool name, as the suggestion offered; it asks for a repeat instead, and `code-complete.md` records this difference from `design.md`. Two entries in `FACTS` cite `code-review F2`. F13 is one case this leaves.
  - **F3, confirmed.** `COMMANDS` now holds the `bash "adapters/claude-code/$1"` line, the line with `< /dev/null`, and the `Call` and `Permissions denied` lines of the filter. `FACTS` has "You need a build". The table's number is compared with the count of `ALLOWED_TOOLS`. The lines that define `start`, `end` and `answers`, and the first three `console.log` lines, are still unguarded; the suggestion did not ask for them.
  - **F4, confirmed.** The sentence above the `rm` block says "before you build the image or commit", and a `FACTS` entry cites `code-review F4`. `.gitignore` and `.dockerignore` are unchanged, which is the second option of the suggestion.
  - **F5, confirmed.** `code-review.md` has a section titled exactly "Checks on the final code", with the commands, the commit aed5840 and the exit codes. Records only, as its status says.
  - **The tests fail without the fix.** The brief reports 19 of 42 failing against the guide of 19ef0ab. That agrees with my count from the file: 1 "are complete", 3 new facts, 10 commands, 4 settings and 1 swap. Each of the last 15 expects exactly one problem, so the three missing facts fail it. The brief also says the new F3 cases guard text that was already right; they fail only on a planted text, which is what F3 asked for.
  - **Stale copies.** None found that misleads. `test-results.md`, "Results", and `code-complete.md` still say 2,730 tests, as counts of their own phase; `test-results.md`, "Changed in review", gives 2,740. `design.md`, "Risks", still says that two calls must both agree with the table; `code-complete.md` names the difference.
  - **AC-7 after the fix.** The four command blocks are the same as at cf7d34d; only the sentence above the `rm` block and the bullets changed. The run in `test-results.md` gave the expected table, which the new bullets do not touch. Not following the steps again is sound.
  - **Tracing.** Every hunk added since the first pass traces to F2, F3, F4, F5 or F7.
  - **Not run by me, and not in the brief:** the guide's commands in any shell, anything on Linux, the real Claude Code.
- **Suggestion:** None.
- **Status:** open

## F13: Two calls that both ran with the copy are read as "the check showed nothing" [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** adapters/claude-code/README.md, "Any other result means one of these", first and last bullet (added in aed5840 for F2)
- **Issue:** Two bullets fit one result and give different orders. If the model calls `list_sources` twice with the copy and both calls run, the output has two `Call: ran` lines and `Permissions denied: none`. The first bullet says "The call also runs with the copy ... Do not take the new version until you know the cause." The last one says "There is no `Call` line or more than one ... The check showed nothing. Correct the cause and repeat it." The guide does not say which bullet wins. A maintainer who picks the last one treats the strongest sign of a broken list as noise. The harm is limited, because that bullet asks for a repeat and never for acceptance. Found by reading; not run.
- **Suggestion:** Say which bullet wins, for example in the last bullet: "more than one, unless `Permissions denied` shows `none` with the copy; then the first bullet applies". Or state once that with the copy the `Permissions denied` line decides: `none` together with any `Call: ran` is the first bullet.
- **Status:** resolved (42912e9)

## F14: F7 and F8 hold; the permission that F7 rests on is not in the repository [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/state/20261229-repeat-the-approval-check/unattended-stops.md, entries 8, 10 and 13; test-results.md, "On whose authority"; F8
- **Issue:**
  - **F7, confirmed as resolved (d297782).** Entry 10 now has a `**Permission:**` line with the date, and says that the review added it after the fact. `test-results.md` names the authority. Entry 8 says how a later trial keeps the real program off the `PATH`. Entry 13 logs the fix. This is the first option of the suggestion; records only, as the status says.
  - **What I could verify.** The repository does not hold the permission. I read the maintainer's note for Claude outside the repository. It is dated 2026-12-28, is for the autopilot run of this backlog, and tells Claude to run each check by hand that it can do on this laptop, naming the Claude login. It keeps new credentials for the maintainer; the run used the existing sign-in and no new one. The wording of entry 10 agrees with it.
  - **What a later reader cannot verify.** Anyone with only the repository has the entry's word for it. That matters because `.aidlc/resources/rules/unattended.md` lists "handling real credentials" and `testing-security` as hard stops. The entry's **Type** is still `interpretation`, so nothing holds the merge for a person. The matching entry 14 of `20261227-host-adapters` rests on the same permission.
  - **F8, reason judged sound.** A test that fixes `2.1.358` would fail at the next version change. For the list, `start-server.test.ts` compares the names with the server, and the F3 fix now ties the table's number to the count of `ALLOWED_TOOLS`. The diff against 9cccfc9 on `start.sh` and the packages is still empty. The reason does not answer the test without a fixed version that F8 offered; for a `minor` finding this is acceptable.
  - **The rest of the lens found nothing new.** `AGENTS.md`: Vitest in `tools/src/__tests__/`, 2-space, camelCase, no credential or case data, tools and `prompt.md` untouched. Style guide: followed. `accessibility.md` and `api-conventions.md`: no interface or API. `lessons-digest.md`: nothing that applies. No `constitution.md`. The decision entry is as in F9.
- **Suggestion:** None needed for the gate. The maintainer can confirm the cited permission in the pull request, so that the repository's history holds a person's word.
- **Status:** open

## F15: Two records describe the review as finished before its second pass [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261229-repeat-the-approval-check/unattended-stops.md, entry 14; code-review.md
- **Issue:** Both were committed (d297782, 26d19f8) while `phase-review.yaml` has `status: in-progress` and before this re-review.
  - **Entry 14** says "ended the session when the phase completed". `.aidlc/resources/rules/unattended.md`, "The log", asks for one entry per default, decision or hard stop, which means one that was taken. At 26d19f8 the phase is not complete, and a new `major` finding would send the work back to step 4.
  - **`code-review.md`** was written before step 7 of `.aidlc/skills/aidlc-code-review.md`, although step 8 comes after it. F5 needed the section "Checks on the final code", so writing it early is understandable. Step 8 asks for "a count per lens by severity and status, and one line per finding: its id, title, lens and status". The file has neither, and it describes only the first pass.
- **Suggestion:** After this pass, rewrite `code-review.md` as step 8 says, with F1 to F16, and keep the section "Checks on the final code" under that exact title, because `deployment-record.md` points to it. Keep entry 14 only if the phase closes in that session; otherwise correct it to what happened.
- **Status:** resolved (334de61) — records only, so no test can show it

## F16: No pack installed [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed, per the brief. No compliance check was run, and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

<!-- model: claude-fable-5-2 -->

## F17: No findings — security, third pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 53aaa35
- **Issue:** Checked again against `.aidlc/guidance/secure-defaults.md`; no vulnerability and no secret in the diff. Since the second pass only 42912e9 changed files outside the instance's records: five lines of bullets in the guide and two entries of `FACTS` in the test. No command changed. Trust boundaries the diff touches:
  - **Authorization (what Claude Code may do without asking).** `git diff 9cccfc9 HEAD` on `adapters/claude-code/start.sh`, `mcp.json`, `prompt.md`, `package.json`, `package-lock.json`, `.gitignore` and `.dockerignore` is empty. The `ARG CLAUDE_CODE_VERSION=2.1.358` line is unchanged. The copy lacks one tool and adds none. The reworded first bullet is stricter than before: any call that runs with the copy and no denial blocks the new version.
  - **Subprocess construction.** `check()` is unchanged: the argument is typed by the maintainer, is quoted, and selects a file under `adapters/claude-code/`.
  - **Deserialization.** The Node filter is unchanged: `JSON.parse` on Claude Code's own output, and tool result text printed through `JSON.stringify`.
  - **File paths.** The copy is written to a fixed path, and the guide asks for its removal before an image build or a commit.
  - **Data leaving the machine.** Only the bundled sample, and the guide says so before the first command.
  - **Secrets and sign-in.** No credential in the diff. The records name the sign-in and the permission only in words.
  - **Test file.** `new RegExp` is built only from the guide's text and the test's own constants; the new `FACTS` entry is escaped by `without()` like the others.
  - **Dependencies.** Unchanged. The brief gives `npm audit` exit 0 on 42912e9.
- **Suggestion:** None.
- **Status:** open

## F18: The resolved findings hold, F13 against 42912e9 and its test [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** 42912e9 (`adapters/claude-code/README.md`, `tools/src/__tests__/approval-check-docs.test.ts`, `code-complete.md`); 334de61 and 53aaa35 (records)
- **Issue:** Read `git diff main...HEAD` whole and `git diff 26d19f8 53aaa35`. I ran no test; the results are those in the brief (build, `tsc`, 2,741 tests and `npm audit`, all exit 0 on 42912e9).
  - **F13, confirmed.** Two `Call: ran` lines with the copy and `Permissions denied: none` now fit only the first bullet, which says "This counts for one call and for more". The last bullet applies to more than one line only when "no point above fits". One `FACTS` entry cites `code-review F13`, and the entry for the last bullet has the new words.
  - **The F13 test fails without the fix.** The brief reports 18 of 43 failing against the earlier guide. My count from the file agrees: 1 "are complete", 2 facts whose words are not in the old guide, 4 settings, 10 commands and 1 swap. The file has 43 tests, and 2,740 plus the one new fact is 2,741.
  - **F2 to F5, still confirmed.** Nothing they rest on changed since the second pass, apart from the two bullets that F13 reworded. The words that the `code-review F2` and `F4` entries of `FACTS` expect are in the guide.
  - **Readings of the bullets.** I went through each combination of `Call` and `Permissions denied` lines for both starts. All have one reading except one, in F19. One combination has no bullet, a single `ran` with the copy and the tool named as denied; I see no way for Claude Code to produce it.
  - **Stale copies.** None that misleads.
    - `code-complete.md` carries the corrected claim in the fix commit itself, as step 4 of the skill asks.
    - `design.md`, "Risks", still says that two calls must both agree with the table; `code-complete.md` names the difference.
    - `test-results.md`, "Results", and `code-complete.md`, "What was checked", say 2,730 tests as counts of their own phase; "Changed in review" gives 2,741.
    - `code-review.md` matches the findings file in its totals, its per-lens counts and its "Checks on the final code". Its Status column says `info` where the findings file says `open` for the ten info blocks.
  - **Tracing.** Every hunk since the second pass traces to F13 or F15, or is the review's own record. The earlier tracing in F6 and F12 stands.
  - **AC-7.** The four command blocks are the same as at cf7d34d, so the run in `test-results.md` still describes the guide as it is.
  - **Not run by me, and not in the brief:** the guide's commands in any shell, anything on Linux, the real Claude Code.
- **Suggestion:** None.
- **Status:** open

## F19: With the copy, a failed call followed by one that ran fits two bullets [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** adapters/claude-code/README.md, "Any other result means one of these", first and third bullet; code-complete.md, "Differences from the design", third point
- **Issue:** One combination still has two readings. With the copy, the output can be `Call: refused or failed: ...`, then `Call: ran`, then `Permissions denied: none`. This happens when `list_sources` fails for a reason other than permission and the model then calls it again, or calls another approved tool. Found by reading; not run.
  - **First bullet:** "A call also runs with the copy, and `Permissions denied` shows `none`. This counts for one call and for more." Do not take the new version.
  - **Third bullet:** "`Permissions denied` shows `none` although the call did not run." The check showed nothing; repeat it.
  - **Why the guide does not settle it.** The last bullet yields to the others with "no point above fits", but nothing says which of two fitting points wins. The filter does not name the tool, so the output cannot tell a second `list_sources` that ran (a broken list) from another tool that ran (harmless).
  - **Harm is small.** Neither reading accepts the version, and a repeat would show a broken list again. This is narrower than F13, where the strongest sign was read as noise.
  - **A related imprecision in the record.** `code-complete.md` says "Any other result with two calls showed nothing". The second bullet also decides a result with two calls: with `start.sh`, a refused call with the tool named as denied means "do not take the new version".
- **Suggestion:** Add one sentence before the list, for example "Take the first point that fits." The first bullet then wins, which is the safe reading. Or begin the third bullet with "No `Call` line shows `ran`, and". Correct the sentence in `code-complete.md` in the same commit. Since both readings refuse the version, accepting this with that reason is also defensible.
- **Status:** accepted-risk — both readings refuse the new version, so neither lets a broken list through, and a repeat shows it again; the sentence in code-complete.md is corrected

## F20: F7, F8 and F15 hold; nothing new under the project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** code-review.md; unattended-stops.md, entries 8, 10, 13 and 14; F8
- **Issue:**
  - **F15, confirmed as resolved (334de61).** `code-review.md` now has what step 8 of `.aidlc/skills/aidlc-code-review.md` asks: the range, the model, a count per lens by severity and status, and one line per finding for F1 to F16. The section "Checks on the final code" keeps its exact title, which `deployment-record.md` points to, and names 42912e9. Records only, as the status says.
  - **What is still open on `code-review.md`.** Its range (`main...26d19f8`) and "two passes so far" predate this pass; the brief says both are updated after it. It should then also carry F17 to F21 and the new counts.
  - **Entry 14.** It describes the end of the session after the transition. `phase-review.yaml` is `in-progress` at 53aaa35, so the entry is true only if the phase closes in this session, as the brief says is intended. Correct it if that does not happen.
  - **F7, still confirmed (d297782).** Entry 10 has its `**Permission:**` line, `test-results.md` names the authority, and entry 8 says how a later trial keeps the real program off the `PATH`. As F14 said, the permission itself is not in the repository; `code-review.md` now says so.
  - **F8, reason still sound.** `accepted-risk` with a reason, as step 4 allows for a `minor` finding.
  - **Every `resolved` finding names its commit:** aed5840, d297782, 42912e9, 334de61. All are on the branch.
  - **The rest of the lens found nothing new.**
    - `AGENTS.md`: the test is Vitest in `tools/src/__tests__/`, 2-space, camelCase, sets no time limit and compares no elapsed time; no credential or case data; the tools and `prompt.md` are untouched.
    - Style guide: followed.
    - `accessibility.md` and `api-conventions.md`: no interface or API in the change, and the guide gives results in words.
    - `lessons-digest.md`: no entries.
    - `.aidlc/context/constitution.md`: does not exist.
    - Decision register: the new entry agrees with the guide and with `adapter-allows-tools-by-name.yaml`; its `source` is as F9 noted.
- **Suggestion:** None beyond the update of `code-review.md` that the brief already plans.
- **Status:** open

## F21: No pack installed [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance
- **Issue:** No pack installed, per the brief. No compliance check was run, and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

<!-- model: claude-fable-5-2 -->
