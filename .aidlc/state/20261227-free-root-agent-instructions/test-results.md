# Test results: free the root agent instructions

All checks that need no signed-in model pass. One check is left for a person: a real investigation start with the documented command (entry 8 in `unattended-stops.md`).

## Test plan

- **Automated:** `tools/src/__tests__/generated-prompts.test.ts`, written in implementation, plus the existing suite. In this phase only the test names changed: the criterion IDs are now written out, because the testing gate could not read them from a constant.
- **By command:** the criteria that need a real Codex, a repository search or a comparison with `main`.

## Results

| Check | Result |
|---|---|
| `npm run build` and `npm test`, macOS, Node 24.15.0 | 9 files, 74 tests passed, none failed |
| The same after `npm ci`, Linux (`node:22` image), Node 22.24.0 | 9 files, 74 tests passed, none failed |
| The three compose scripts run in the worktree | `git status` showed no change |
| `git merge-tree` of this branch and local `main` | no conflict |

### Codex CLI 0.179.0

A new settings folder held only the profile, made from `config.toml` with the placeholder replaced. `codex debug prompt-input` ran from `workflow/` with `--sandbox read-only`. No model was called.

| Profile | Root `AGENTS.md` | Investigator prompt |
|---|---|---|
| `investigator` | not loaded | loaded |
| none | loaded | not loaded |
| a name that does not exist (no error) | loaded | not loaded |

`codex --profile investigator mcp list` shows `sec_tools` as enabled. Asked directly over MCP, the server lists eight tools, each with `readOnlyHint: true`.

## Criteria coverage

| Criteria | Covered by |
|---|---|
| AC-1, AC-2, AC-3, AC-5, AC-6, AC-7, AC-8, AC-11, AC-12, AC-13 | `generated-prompts.test.ts` |
| AC-4 | The test checks the documented command and the profile; the Codex table above shows what is loaded |
| AC-9 | Search for `AGENTS.md` in `README.md`, `CONTRIBUTING.md`, `docs/` and `adapters/`: no statement that it holds or comes from the methodology |
| AC-10 | `git diff main...HEAD` is empty for the Claude Code and Kiro Crew prompts, their scripts and `workflow/` |

```ac-coverage
AC-9: verified by repository search; see the coverage table
```

Implementation reported 25 deliberate breakages, each caught by the test for its criterion (`code-complete.md`). They were not repeated here.

## Security

- **Read-only investigator:** AC-11, AC-12 and AC-13 have tests. The change adds no user input, authentication, or query or command construction, so there are no new injection tests.
- **Dependency audit:** `npm audit` reports `vite` (critical, GHSA-p4f5-76q4-ffq7) and `hono` (low, GHSA-fchq-xxfc-3c5m). Neither is new here: `package.json` and `package-lock.json` are unchanged. Both are already in the roadmap inbox on `main` (`20261227-dependency-advisories`).

## Gaps

- **No real investigation start.** It needs the owner's Codex sign-in, which an unattended session does not use.
- **No automated test for AC-9 or AC-10.** AC-10 is listed under unchanged behaviour; a lasting byte-for-byte test would fail on every later methodology edit.
- **Some tests for unchanged behaviour cannot run on the old code.** The AC-11 and AC-12 tests read files or commands that this change created. No baseline command is configured.
- **System diagram:** left to the deployment phase.

## After Amendment 1 (2026-12-28)

The sections above describe the change before the Codex and Kiro Crew adapters were removed. These results replace them where they differ.

| Check | Result |
|---|---|
| `npm run build` and `npm test`, macOS | 9 files, 70 tests passed, none failed |
| Search for Codex and Kiro outside `evidence/` and `.aidlc/` | only the dated note in PRD requirement WRK-005 |
| `git diff origin/main` for the Claude Code prompt, its preamble and `evidence/` | empty |
| `start.sh` run with a stand-in for `claude` that prints its arguments | the investigator prompt, only the `sec_tools` server, built-in tools off |
| The tool server started with `bin/sec-tools-server.sh` and asked over MCP | eight tools |

AC-14 to AC-17 have tests in `generated-prompts.test.ts`. The search in AC-16 and the comparison with `main` in AC-17 were done by command.

```ac-coverage
AC-18: verified in two parts, start.sh with a stand-in for claude and the server over MCP; a real start is entry 8 of unattended-stops.md
```

**Not checked:** a real Claude Code session, which needs the owner's sign-in, and Linux with Node 22 for the 70 tests. "Build and test" on the pull request covers Linux.
