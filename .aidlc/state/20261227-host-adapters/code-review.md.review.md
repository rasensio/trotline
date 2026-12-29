<!-- model: claude-fable-5-2 -->
# Code review findings: 20261227-host-adapters

Reviewed `git diff main...HEAD` at HEAD 53808d4 (code at 6d57377), first pass, against `main`. Reviewer: aidlc-reviewer. Check results are those in the brief; I ran no build or test myself.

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
