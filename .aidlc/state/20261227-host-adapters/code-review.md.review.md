<!-- model: claude-fable-5-2 -->
# Code review findings: 20261227-host-adapters

Reviewed `git diff main...HEAD` at HEAD 53808d4 (code at 6d57377), first pass, against `main`. Reviewer: aidlc-reviewer. Check results are those in the brief; I ran no build or test myself.

Second pass (re-review): read the whole change again from the merge base at HEAD 8bc9932 (code at 18e785d), against `main`. Reviewer: aidlc-reviewer. Check results are those in the brief, collected at 18e785d; I ran no build or test myself. F1 to F10 are kept as they were, with no status changed. F11 to F16 are new in this pass.

## F1: No vulnerability found — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** adapters/claude-code/start.sh:78-105; tools/src/__tests__/start-server.test.ts:398-478
- **Issue:** Trust boundaries the diff touches, and what I found at each:
  - **What the agent may do without asking.** `--allowedTools` now gets ten full names in one argument, joined by commas in a subshell, so `IFS` is unchanged for the rest of the script. No name comes from input. The list is narrower than the pattern and never wider. `--tools ""`, `--strict-mcp-config`, `--setting-sources user` and `--settings` are unchanged, and the test at `start-server.test.ts:306-316` pins them.
  - **Subprocess construction.** No new command is built from user input. `"$@"` after `--` still reaches `claude`, so a user can add their own `--allowedTools`. This is as before, and `design.md` says so.
  - **User settings.** The user's own Claude Code settings can still allow more tools. The guide now says this (`adapters/claude-code/README.md:82-84`).
  - **Secrets.** None in the diff. `test-results.md` keeps only three fields of the real run and leaves out the raw output.
  - **Test stand-ins.** `list.mjs` and the planted copies of `start.sh` are written only into the temporary compiled copy.
  - **Dependencies.** No new package. The brief reports `npm audit` with 0 vulnerabilities.
  - **Not touched.** Authentication, deserialization of untrusted data, and file paths from input.
- **Suggestion:** None.
- **Status:** open

## F2: The proof that the list decides approval is two sentences in design.md [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** .aidlc/state/20261227-host-adapters/design.md:55-60; test-results.md:32; adapters/claude-code/README.md:82-84
- **Issue:** The security purpose of the change is that a tool left off the list needs the user's approval. The guide now promises this to users. No automated test can show it, because the stand-in only compares names.
  - The only evidence is one hand trial in the design phase, with arguments written by hand and not through `start.sh`.
  - That trial has no command and no output on record.
  - `test-results.md:32` says the AC-5 run does not show it either, because the user's own settings also apply on that machine.
- **Suggestion:** Run the negative trial once more and record it in `test-results.md` as AC-5 is recorded: version, command, what was shown.
  - Use a copy of the finished `start.sh` with one name removed.
  - Run it where no user setting can approve the tool, for example the `agent` image with an empty configuration folder.
  - Expect the call of that tool to be refused or asked about.
  - No unit test can show this; say so on the status line.
- **Status:** resolved (4815ed3) — no unit test can show what Claude Code approves; the negative run and its control are recorded in `test-results.md`, "A tool that is not on the list"

## F3: `npm test` now depends on a file in the lifecycle state folder [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/start-record.test.ts:6-31
- **Issue:** The test reads `.aidlc/state/20261227-host-adapters/test-results.md`. It is the first product test that reads the state folder; `guides.test.ts:9` leaves `.aidlc` out on purpose.
  - If that folder is ever archived, moved or pruned, `npm test` fails for every contributor with a missing-file error, for a reason unrelated to the code.
  - The seven tests check the form of a hand-written line, so they pass with `start.sh` removed. AC-5 asks for exactly this, so the criterion is met, but they show nothing about the adapter.
  - `design.md:108` rests on "no state folder of this repository was ever deleted", which is a habit, not a rule.
- **Suggestion:** Either move the three recorded fields to a file the product owns, for example next to the adapter, and point the test there. Or mark this `accepted-risk` and name what keeps the state folder in place.
- **Status:** accepted-risk — AC-5 asks for a test of the record in `test-results.md`, and the state folders of finished instances stay in the repository; if they are ever moved, the test fails at once and names the file

## F4: The three old cases of the unchanged-arguments test now run with Node.js on PATH [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/start-server.test.ts:309-311
- **Issue:** Only the new scope case needs Node.js, because `start.sh` starts the server once to check a scope. The hunk adds `nodeOnly` to `PATH` for all four cases. Before, "no options", "--bundle DIR" and "arguments after --" ran with `standIn:/usr/bin:/bin` only. That showed a plain start needs no Node.js of its own. T1 asks for "a case for the scope options", not for a change to the old ones.
- **Suggestion:** Give each case its own `PATH`: the old three as before, the new one with `nodeOnly`.
- **Status:** resolved (18e785d) — first changed in 4815ed3, which did not build; the change is in the test itself: the three old cases run without Node.js on PATH again

## F5: The manual shows the command for the user's own logs with no notice before it [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/product/manual.html, sections "Try it in a few minutes" and "Use your own evidence" (line 31)
- **Issue:** No criterion fails here. AC-6 to AC-8 name only the two README files, and AC-10 changes the manual only if a sentence becomes false; none did. But the manual has the same gap that `requirements.md` found in the READMEs.
  - It shows `./adapters/claude-code/start.sh --bundle /path/to/my-bundle` and `docker compose run --rm --build investigate`.
  - Its sentence on where data goes comes several sections later, under "Safety rules".
  - `code-complete.md:27` says the manual "says the same as the notice". That is true of the content, not of the place.
- **Suggestion:** Mark `accepted-risk` as out of scope, or add one sentence before the `--bundle` command in the manual. Either way, correct `code-complete.md:27` to say that the manual's notice comes after its commands.
- **Status:** accepted-risk — the manual is out of scope by AC-10 and its notice is true, only later in the page; `code-complete.md` now says so (4815ed3)

## F6: The seven tests skipped on Linux are not from this change [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** tools/src/__tests__/describe-source.test.ts (`it.skipIf(isRoot)`, two places); describe-snapshot.test.ts:107; start-server.test.ts:197
- **Issue:** The brief asks which seven tests the `node:22` container skips. Read from the code, not run:
  - **Six skip for root.** They check that a file or folder nobody may read is reported as failed, and root can read everything. The container runs as root. They are four cases of "failed when nobody may read its file" and one "folder cannot be searched" in `describe-source.test.ts`, and one in `describe-snapshot.test.ts`.
  - **One runs only on macOS.** It is the `id -P` case at `start-server.test.ts:197`.
  - All seven were there before this change.
  - 2,677 is also the count `code-complete.md` gives before `start-record.test.ts` was added, with its seven tests. That is a coincidence: that file has no skip condition.
  - On GitHub's runner, which is not root, only the macOS case should be skipped.
- **Suggestion:** None for the code. To confirm, run the container as a non-root user: six of the seven should run.
- **Status:** open

## F7: Criteria and tracing — what was checked [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:** Each criterion was checked against the code and found met.
  - **AC-1, AC-2, AC-4:** `start-server.test.ts:448-477` runs the real script from another folder and starts the server from `mcp.json`. It fails on a missing name, an extra name, a doubled name and the old pattern. Reverting `start.sh` to the pattern fails the first test.
  - **AC-3:** `neutral-prompts.test.ts:62-81` compares full names with a server it starts itself.
  - **AC-5:** the record has the three parts. See F2 and F3 for its limits.
  - **AC-6 to AC-9:** the notice is the same in both files, directly under the heading, before the first code block. It names every fact, and its links resolve. The "Try it now" sentence stands before the `investigate` command. I read both files in full and found no contradicting sentence.
  - **AC-10:** I read `adapters/claude-code/README.md` and `docs/product/manual.html` in full, and `docs/ARCHITECTURE.md` in its "Safety model" section. Nothing is false. I did not read `docs/product/architecture.html`, which AC-10 does not name.
  - **AC-11:** met; see F4.
  - **AC-12:** existing tests, with the ID added to their titles.
  - **Docker path:** `demo/entrypoint.sh:23` goes through `start.sh`, and the image pins Claude Code 2.1.358, the version in the record.
  - **Tracing:** every hunk outside `.aidlc/` traces to T1 to T5, except the `PATH` change in F4.
  - **Records:** the test counts in `code-complete.md` and `test-results.md` agree with the brief. `test-results.md:38` is hard to read ("No deployment phase applies to the system diagram step").
- **Suggestion:** None.
- **Status:** open

## F8: After the merge with main, five new tests carry a 30-second limit that main just removed elsewhere [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** tools/src/__tests__/start-server.test.ts:453, :467, :477
- **Issue:** The trial merge has no conflict and passes, so no check result shows this. It shows only under load.
  - **The rule on `origin/main` (0f5066d).** `.aidlc/specs/continuous-checks.md`, "Fail for the code, not for the load", says time limits leave room for other work. `AGENTS.md` says a test may take 2 minutes. `vitest.config.ts` sets that one limit, and the same commit removed `30_000` from `offline.test.ts` and `ci-workflow.test.ts`.
  - **What the merge gives.** `RUN_LIMIT_MS` in this file becomes 60 seconds, with the comment "Shorter than the limit of a test, so that the failure names the program". The three `30_000` arguments here cover five tests and reverse that order.
  - **The effect.** As far as I know, a start that takes 31 to 60 seconds on a busy machine would return status 0 and then fail the test for time, with no program named.
  - **Not from this change.** Main keeps one older `30_000` at line 511 of this branch.
  - **A repeated lesson.** `lessons.md` on main records the same mistake for 20261229-tests-on-a-busy-machine.
- **Suggestion:** When the branch is brought up to date with main, remove the three `30_000` arguments so the tests take the limit of `vitest.config.ts`. A test cannot show this without loading the machine; say so on the status line.
- **Status:** resolved (4815ed3) — the three limits are now 2 minutes, the same as on `main` and longer than the limit of the program; no test can show this without loading the machine

## F9: The knowledge records disagree with the design, and one relationship has no basis [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/knowledge/decisions/adapter-allows-tools-by-name.yaml; decisions/provider-notice-before-start.yaml; relationships/generated-prompts-depends-on-allowed-tools-d4fb1487.yaml; design.md:166
- **Issue:** Three points about the decision register:
  - `design.md:166` says of its decisions: "None of these is project-wide in the sense of the decision register." The change still adds two entries to the register.
  - Other entries give the instance's `design.md` as `source`. These give `adapters/claude-code/start.sh` and `agent-inferred`.
  - The relationship says the generated prompts depend on the allowed tools. Nothing in the code supports it: `compose-prompt.sh` does not read `start.sh`, and each list is compared with the server separately.
- **Suggestion:** Decide which is right. Either remove the two decisions, or correct the sentence in `design.md` and point `source` at it. Remove the relationship, or replace it with one the code supports. This is a records-only change, so no test applies.
- **Status:** resolved (4815ed3) — records only, so no test applies; the decisions name `design.md` as source, the relationship is gone, and `design.md` says why the two entries exist

## F10: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** n/a
- **Issue:** No pack installed. The brief carries no compliance check result, so no control was applied.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — security, second pass [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** adapters/claude-code/start.sh:78-105; tools/src/__tests__/start-server.test.ts:308-318, :400-482; .aidlc/state/20261227-host-adapters/test-results.md:34-43
- **Issue:** I read the whole change again and found no vulnerability and no secret.
  - **What changed since the first pass.** Commits 4815ed3 and 18e785d touch one test file and records only. `start.sh` and both guides are as they were at 6d57377, so everything in F1 still holds.
  - **F2 confirmed as resolved (4815ed3).** `test-results.md`, "A tool that is not on the list", records two starts with Claude Code 2.1.358 and the same user settings, which allow no `sec_tools` tool. With `start.sh` as released, the call ran. With a copy lacking the `list_sources` line, the call was refused. Both showed ten tools. This is the control and the negative run that F2 asked for, and the brief reports the same result. The reason given for having no unit test is sound: only Claude Code decides what it approves.
  - **Limit of that confirmation.** The record is a table written by hand. No output is kept, on purpose, so nothing on disk can confirm it. The quoted refusal is, as far as I know, the wording Claude Code gives. By the commit dates there are about six and a half minutes between the release plan (53808d4) and the fix (4815ed3). The first review, the copy with its build and both runs fall in that time. That is fast but possible, and it is not a reason to doubt the result.
  - **The claim in the guide.** `adapters/claude-code/README.md:82-84` says that a tool off the list needs the user's approval "unless your own Claude Code settings allow it". The two runs support this. Options that the user puts after `--` can also widen it; that is unchanged, and `design.md:170` says so.
  - **Docker path.** `demo/entrypoint.sh:23` still goes through `start.sh`, and `Dockerfile:34` pins 2.1.358, the version of both records.
  - **Dependencies.** Unchanged. The brief reports `npm audit` with 0 vulnerabilities at 4815ed3.
  - **Not touched.** Authentication, credentials, deserialization of untrusted data and file paths from input. The quoted refusal in `test-results.md:41` holds no secret and no path of the machine.
- **Suggestion:** None.
- **Status:** open

## F12: Resolved findings confirmed, criteria and tracing checked again [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change; tools/src/__tests__/start-server.test.ts:16, :255-259, :308-318, :400-402
- **Issue:** What I checked in this pass, and the result of each.
  - **F4 confirmed as resolved (18e785d).** `start()` at `:255-259` gives `PATH` as `standIn:/usr/bin:/bin`. At `:312` only the case with `needsNode` adds `nodeOnly`, so the three old cases run without Node.js again, as on `main`. The change is in a test, so the test is its own proof. The brief reports that the build failed at 4815ed3 and exits 0 at 18e785d; see F13.
  - **F8 confirmed as resolved (4815ed3).** The three limits are `LISTING_LIMIT_MS`, 120 seconds, at `:402`. Each of these tests starts one program with `RUN_LIMIT_MS`, which is 20 seconds here and 60 on `main`, so a slow start fails with the program named. The reason for having no test is sound.
  - **Two small points on F8, neither a finding.** After the merge, 120,000 repeats the number in `vitest.config.ts`, which `main` calls "the one limit"; the constant can go once the branch is up to date. The new scope case at `:300-307` starts the server twice in one test, so in theory two starts of just under 60 seconds reach the limit of the test.
  - **F3, accepted-risk: reasonable.** The state folders of finished instances are in the tree, and `main` keeps the folder of 20261229-tests-on-a-busy-machine after its close-out. `.github/workflows/ci.yml` checks out the whole repository, and the `Dockerfile` runs no tests, so no check runs without the file.
  - **F5, accepted-risk: reasonable.** SAF-006 in `docs/product/prd.md:340` asks for the notice in the README and the adapter guide only. `code-complete.md:27` now says that the manual's notice comes after its commands.
  - **F6.** The brief's Linux run as a non-root user skips one test, as F6 expected.
  - **Criteria.** AC-1 to AC-12 are met as F7 says; I checked each again against the code at 18e785d. In this pass I also read `docs/product/architecture.html`, which F7 left out. It says nothing about approval, and its sentence on the model provider is true.
  - **One more place of the F5 kind.** `README.md:293` shows a `start.sh --bundle` command under "Evidence scope" with no notice in that section. AC-7 asks only for the section that tells how to run an investigation, and this command comes after the notice in the file, so the criterion is met.
  - **Tests that would pass with the code removed.** None new. With the pattern back in `start.sh`, the first test at `:452` fails. `start-record.test.ts` checks a record and not the adapter, as F3 says.
  - **Tracing.** Each hunk of 4815ed3 traces to F2, F4, F5, F8 or F9, and the one hunk of 18e785d to F4. Every other hunk traces to T1 to T5 as before. No hunk is untraced.
  - **Counts.** 2,684 tests in 75 files in `test-results.md:18` agrees with the brief at 18e785d.
- **Suggestion:** None.
- **Status:** open

## F13: Commit 4815ed3 does not build [minor] [accepted-risk]
- **Lens:** project rules
- **Severity:** minor
- **Section:** commit 4815ed3, tools/src/__tests__/start-server.test.ts (the `PATH` hunk at the unchanged-arguments test)
- **Issue:** The brief reports that `npm run build` failed at 4815ed3 with a type error in this test file, while the tests passed. It gives no exit code. 18e785d fixes it, and the build exits 0 there.
  - **The rule.** `AGENTS.md:20` says of build and test: "Run them before you commit." `tasks.md:3` says every task leaves the build passing.
  - **The effect.** The final code is not affected. If the branch is merged without a squash, `main` gets one commit that does not build, which a later `git bisect` can land on.
  - **The statuses.** F2, F8 and F9 name 4815ed3 as their fix. That is correct for what they fix: records and time limits. F4 rightly names 18e785d.
- **Suggestion:** Squash the branch on merge, or mark this `accepted-risk` and say in `code-review.md` that 4815ed3 alone does not build. No test applies to the history of a branch.
- **Status:** accepted-risk — the branch history stays as it is, because the review names its commits; only a test file fails to compile in 4815ed3, 18e785d fixes it, and `code-review.md` says so

## F14: The log of unattended decisions has no entry for the two real starts in the review phase [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-host-adapters/unattended-stops.md (entries 10 to 13); test-results.md:34-43
- **Issue:** The review phase started the real Claude Code twice with the sign-in of this machine, once with a changed list of approved tools. `test-results.md:36` and the brief both say so. The log has no entry for it.
  - **The rule.** `.aidlc/resources/rules/unattended.md`, "The log": "Append one entry per default, decision or hard stop".
  - **Why entry 10 does not cover it.** Entry 10 is about the one start in testing that AC-5 asks for ("checked once"). These two starts are in another phase, and no criterion asks for them. They follow the suggestion of F2. A reviewer's suggestion is not a person's decision.
  - **Why it matters.** The log is how a person finds every choice that nobody made. A session that uses a signed-in account and sends data to a model provider is such a choice, also when the data is the made-up sample.
  - **The risk itself is low.** The runs used the bundled sample and a copy of the repository, and the record says that no setting was changed.
- **Suggestion:** Add entry 14, of type `interpretation`. Say what was run, that it was for code-review F2, that only the sample was sent and that no credential or setting was read or changed. This is a records-only change, so no test applies.
- **Status:** resolved (ac24af5) — records only, so no test applies; entry 14 names both starts

## F15: The release plan points to a file that does not exist yet, and two lines in the records are out of date [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-host-adapters/deployment-record.md:22, :44, :48; test-results.md:47; design.md:171
- **Issue:** Three claims in the records are not supported at HEAD 8bc9932.
  - **`code-review.md` is cited but absent.** The release plan says that `code-review.md` "says how a trial merge went" (`:22`) and sends the reader there "for the final code and for Linux" (`:44`). The file is written in step 8 of the review skill. That step lists the range, the model, counts and one line for each finding; it does not list check results. If the file is written to that list only, the plan points at nothing.
  - **Linux.** `test-results.md:47` says "Linux with Node 22 was not run here. The checks on GitHub do this for the pull request." The same file now has a section from the review phase, and the brief reports a Linux run in that phase: `node:22` as a non-root user, build exit 0, 2,683 tests pass and 1 is skipped. A reader cannot tell which phase "here" means.
  - **A count in the design.** `design.md:171` says the stand-in starts the server four times. The test starts it five times (`start-server.test.ts:452-481`), and the new scope case adds two starts by `start.sh`. `code-complete.md:32` names the added case but not the count.
  - **The rule.** Step 4 of `.aidlc/skills/aidlc-code-review.md` says a fix that corrects a claim corrects every copy in the instance's records. Step 5 says that `code-review.md` carries nothing to a later phase, so what the plan cites must be in it.
- **Suggestion:** Do three things. These are records only, so no test applies.
  - In step 8, put the check results of the brief into `code-review.md`: macOS, Linux, and the trial merge with `origin/main` at 0f5066d (no conflict, 2,698 of 2,698 tests in 77 files).
  - Change `test-results.md:47` to say that Linux was run in the review phase, and where the result is.
  - Correct the count in `design.md:171`, or leave it and say so in `code-complete.md`, "Differences from the design".
- **Status:** resolved (ac24af5) — records only, so no test applies; `code-review.md` holds the check results that the release plan cites

## F16: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** n/a
- **Issue:** No pack installed. `aidlc compliance list` shows all six packs as "not installed", which agrees with the brief. The brief carries no compliance check result, so no control was applied and there is no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
