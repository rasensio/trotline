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
