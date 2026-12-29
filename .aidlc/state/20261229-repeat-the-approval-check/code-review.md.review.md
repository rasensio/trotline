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
