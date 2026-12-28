---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: The `/mcp` check does not show that the investigator profile loaded [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** adapters/codex/README.md:77-84 (step 4) and :112-113 (Notes); .aidlc/state/20261227-free-root-agent-instructions/deployment-record.md:41
- **Issue:** Codex gives no error for a missing or misnamed profile and then loads the root `AGENTS.md` (`design.md`, Risks; `test-results.md`, Codex table). The only documented safeguard is step 4: "Check that the profile was loaded. Type `/mcp`... If `sec_tools` is missing, stop". That check passes without the profile for anyone who still has the earlier `[mcp_servers.sec_tools]` block in `~/.codex/config.toml`, which is where the previous guide put it. Those users are the ones most likely to mistype or omit `--profile`. They then get the development instructions together with the investigation tools, possibly on a live account, and without the prompt's guardrails: the scope check, the rule against echoing secrets and the rule against other MCP servers' tools. For the same reason the Note "Without the profile... has no investigation tools" is false for them. Writes stay blocked by `--sandbox read-only` on the command line and by IAM, so this is not a write path. Trust boundaries the diff touches: agent instruction loading (`model_instructions_file`, `project_doc_max_bytes`), the Codex sandbox setting, and one fixed-argument subprocess in the new test (`spawnSync("bash", [script])`, no user input). The diff contains no secret, and `config.toml` still holds only placeholders and an AWS profile name.
- **Suggestion:** Make step 4 check something only the prompt produces, for example that the first reply starts with the `=== PHASE 1: ... ===` header, and keep `/mcp` as the tools check. Change the Note to say the tools are absent only when the old block has been removed. Add the same instruction check to step 3 of the release plan's pass criteria, which today lists `/mcp` first.
- **Status:** resolved (40483e8)

## F2: The release plan's cleanup step can delete a profile the person already had [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-free-root-agent-instructions/deployment-record.md:30-52 (steps 2 and 5)
- **Issue:** In step 2, `test ! -e ~/.codex/investigator.config.toml` stops the chain silently when that file already exists. The only explanation of that silent stop is in "If it does not match", after step 5. Step 5 says to run `rm ~/.codex/investigator.config.toml` "because that profile points at this worktree". A person who works through the numbered steps in order after the silent stop reaches step 5 before the warning and deletes their own profile, which the plan itself says not to delete. Entry 8 in `unattended-stops.md` has the warning next to the command, so only the release plan is affected. The rest of the plan checks out against the code: the `sed` placeholder matches `adapters/codex/config.toml`, the start command matches `adapters/codex/README.md:65`, the account and identity in the test message match `evidence/sample-incident/README.md`, and "Build and test" is the job name in `.github/workflows/ci.yml`. Not checked: `codex login status`, `--profile` and `--cd` against the installed CLI's `--help`, because the reviewer's shell refuses every command except `git diff` and `git log`. Those rest on the Codex 0.179.0 results in `test-results.md`.
- **Suggestion:** Move the "already exists" sentence directly under step 2, and make step 5 conditional: "only if step 2 created the file". Alternatively have the command print a message when the test fails.
- **Status:** resolved (40483e8) — no test: the change is to written steps in the release plan

## F3: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`, `accessibility.md`, `api-conventions.md`, `lessons-digest.md` (a stub with no entries) and `.aidlc/context/style-guide.md`. The new test uses 2-space indentation, camelCase names and the constant and test-title pattern of `tools/src/__tests__/ci-workflow.test.ts`. The temporary copy is made with `mkdtempSync` and removed in `afterAll`, and it leaves out `.claude/settings.local.json`. There is no user interface or API in the change, so the accessibility and API layers do not apply. There is no constitution and no decision register (`.aidlc/decisions/` does not exist). None of design decisions D-1 to D-3 meets the register rule: no new dependency or service, and each is easy to undo. `npm audit` on 0df183b reports vite (critical, GHSA-p4f5-76q4-ffq7) and hono (low, GHSA-fchq-xxfc-3c5m). `git diff main...HEAD` shows `package.json` and `package-lock.json` unchanged, so neither advisory comes from this change.
- **Suggestion:** None.
- **Status:** open

## F4: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief carries no compliance check output, so there are no controls to apply and no compliance file.
- **Suggestion:** None.
- **Status:** open

## F5: No new findings — security (re-review) [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at ee4b99e; fix commit 40483e8
- **Issue:** Read the whole change again from the merge base. The F1 fix holds. `adapters/codex/README.md:82-90` adds step 5, which checks for the `=== PHASE 1:` header and says the tool list does not prove the profile loaded. The Note at :118-120 now allows for an old `sec_tools` block. The same check is in the release plan (`deployment-record.md:52`), in entry 8 of `unattended-stops.md`, and in `design.md:59` and `:163`. The test "tells the analyst to look for a header that only the investigator prints (code-review F1)" in `tools/src/__tests__/generated-prompts.test.ts` asserts three things: the guide names the header, the generated prompt prints it, and the root `AGENTS.md` does not contain it. The brief reports that this test failed on the guide before the fix (1 failed, 74 passed) and that `npm test` passes on ee4b99e (exit 0, 75 tests). One limit remains by design: the header can only be seen after the first message is sent, so a session without the profile still receives the event description once. Writes remain blocked by `--sandbox read-only` and IAM. 40483e8 touches no trust boundary beyond those named in F1: it changes prose, records and one test that reads files. ee4b99e changes only status lines in this file. No secret appears in the diff. `package.json` and `package-lock.json` are unchanged, so the two `npm audit` advisories (run on 0df183b) do not come from this change.
- **Suggestion:** None.
- **Status:** open

## F6: The release plan leaves the test profile behind when Codex fails to start [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-free-root-agent-instructions/deployment-record.md:41, :50 and :54; .aidlc/state/20261227-free-root-agent-instructions/unattended-stops.md:69
- **Issue:** The F2 fix holds for the case it named: the "already exists" sentence is now directly under step 2, and step 5 no longer deletes a profile the person already had. It leaves one gap, because step 5 is worded "Only if step 2 started Codex" where F2 suggested "only if step 2 created the file".
  - **The gap.** In step 2, `sed` writes `~/.codex/investigator.config.toml` before `codex` runs. If Codex then exits with an error, the file exists but Codex did not start, so step 5 does not apply. "If it does not match" says only to send back the error. A start error, for example one about the model instructions, is the failure this check exists to catch.
  - **The consequence.** The profile stays and points at this worktree. On a retry, `test ! -e` stops the chain silently, and the sentence under step 2 tells the person not to delete the file, although step 2 created it.
  - **Inconsistent records.** Entry 8 in `unattended-stops.md` has the right condition ("only if this command created it"). The two records also disagree on what to send back when the file already exists: entry 8 says "send its contents instead", the plan says "send back that it exists".
  - **Not confirmed by this pass.** The brief's results are from macOS with Node 24.15.0 only. The Linux Node 22 run in `test-results.md:15`, which the plan's checklist marks done, has no result here. `npm test` on Node 22 in "Build and test" on the pull request (release plan step 2) settles it.
- **Suggestion:** Word step 5 as "If step 2 got past the build without stopping silently, it created the profile: leave Codex if it started, and run `rm ~/.codex/investigator.config.toml`". Add the same removal to "If it does not match". Make entry 8 and the plan ask for the same thing when the file already exists.
- **Status:** resolved (9baa2f9) — no test: the change is to written steps in the release plan and the log

## F7: One copy of the claim corrected for F1 remains in `design.md` [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/state/20261227-free-root-agent-instructions/design.md:129 (D-1, Why)
- **Issue:** `.aidlc/skills/aidlc-code-review.md`, step 4: "A fix that corrects a claim first searches this instance's records under `.aidlc/state/<instance>/` ... for the same claim, and corrects every copy in the same commit." 40483e8 corrected the claim that sessions without the profile have no investigation tools in `adapters/codex/README.md:118-120`, and corrected `design.md:59` and `:163`. D-1 in the same file still says "The tools also stop loading in every other Codex session." That is true only once the old `[mcp_servers.sec_tools]` block is removed from `~/.codex/config.toml`, which is the condition F1 was about. No other copy was found in `requirements.md`, `code-complete.md`, `test-results.md`, `deployment-record.md`, `roadmap-item.md`, the two knowledge entries under `.aidlc/knowledge/decisions/`, or the docs outside the adapter. Otherwise this lens is unchanged from F3: the new test follows the style guide, and there is still no constitution and no decision register (`.aidlc/decisions/decision-register.md` does not exist).
- **Suggestion:** Change the sentence to "The tools also stop loading in every other Codex session, once the old `sec_tools` block is removed from `~/.codex/config.toml`." No test can show it: the change is to a design record.
- **Status:** resolved (9baa2f9) — no test: the change is to a sentence in the design record
