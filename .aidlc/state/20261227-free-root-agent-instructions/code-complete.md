# Code complete: free the root agent instructions

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `AGENTS.md` (rewritten by hand), `adapters/codex/prompt.md` (new, generated), `compose-agents.sh`, `agents-preamble.md` | AC-1, AC-2, AC-3, AC-5, AC-11 |
| T2 | `adapters/codex/config.toml` (now a complete profile), `adapters/codex/README.md` | AC-4, AC-6, AC-12 |
| T3 | `README.md`, `adapters/claude-code/README.md`, `adapters/claude-code/start.sh` (comment only), `docs/product/prd.md`, `docs/AUTHENTICATION.md` | AC-9, AC-13 |
| T4 | `tools/src/__tests__/generated-prompts.test.ts` (new) | AC-1 to AC-8, AC-11 to AC-13 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`. No separate agent reviewed the tasks.

**Beyond the design's list of references:** two more sentences in `README.md` told Codex users to start a plain `codex` session. They now name the investigator profile, because a plain session no longer investigates.

## What was checked

- **Build and tests:** `npm run build` and `npm test` pass on macOS with Node 24.15.0: 9 test files, 74 tests.
- **The new test can fail:** 25 deliberate breakages, one at a time, each failed the test for its criterion. All were undone. They covered every criterion the test names. A stale prompt's message names the file and the script to run.
- **Other prompts (AC-10):** `git diff main` on the Claude Code and Kiro Crew prompts is empty.
- **Live option:** `config.toml` is still valid after switching from Option 1 to Option 2 as the guide describes.

With Codex CLI 0.179.0 and a separate settings folder, using `codex debug prompt-input` on this branch:

| Started from `workflow/` | Root `AGENTS.md` | Investigator prompt |
|---|---|---|
| with the `investigator` profile | not loaded | loaded |
| without a profile | loaded | not loaded |
| with a profile name that does not exist | loaded, with no error | not loaded |
| with the placeholder path left in | Codex stops with an error naming the file | |

`codex --profile investigator mcp list` shows `sec_tools` as enabled.

## Not checked yet

- **The documented command with a real model.** The checks above make no model call. `design.md` asks testing to start it once and record the result.
- **Linux with Node 22.** The tests ran on macOS only.
- **AC-9 has no automated test.** It was checked by searching the repository for the old location.

## Cross-check

`aidlc cross-check` found no gaps. It could not read line 85 of `requirements.md`, which is a note about AC-4 and not a criterion.
