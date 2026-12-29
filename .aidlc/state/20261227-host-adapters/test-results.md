# Test results: the Claude Code adapter allows exactly the server's tools

## Test plan

| Criterion | What checks it |
|---|---|
| AC-1, AC-4 | `start-server.test.ts`: a stand-in starts the server from `mcp.json` and compares its tools with what `start.sh` allows |
| AC-2 | `start-server.test.ts`: copies of `start.sh` with a name removed, added, doubled, and with the old pattern |
| AC-3 | `neutral-prompts.test.ts`: full names in the preamble, with planted differences |
| AC-5 | The start below, and `start-record.test.ts`, which checks this record |
| AC-6 to AC-9 | `provider-notice.test.ts`, on the real guides and on planted text |
| AC-10 | Both guides, `docs/ARCHITECTURE.md` and `docs/product/manual.html` read in full (`code-complete.md`) |
| AC-11 | `start-server.test.ts`: every other argument and setting is as before |
| AC-12 | `neutral-tools.test.ts`, `generated-prompts.test.ts` |

## Results

On macOS with Node 24 and Bash 3.2: the build passes, and so do all 2,684 tests in 75 files. Seven of them are new in this phase. No bug was found, and no code outside the tests changed.

Dependency audit (`npm audit`): 0 vulnerabilities. The change adds no package.

**Security.** The only trust boundary that changes is what the agent may do without asking, and it gets narrower. The planted cases of AC-2 are the negative tests: an added name and the old pattern both fail. No new input, credential or stored data.

## Start in Claude Code

Run once on 2026-12-29, on macOS, with the bundled sample. Only these fields are kept, because the raw output has paths and settings of the machine.

- Version: 2.1.358
- Command: `./adapters/claude-code/start.sh -- -p "Call list_sources once, then reply only DONE." --output-format stream-json --verbose --no-session-persistence`
- Shown: `sec_tools` connected; the session's tools were `mcp__sec_tools__catalog_lookup`, `mcp__sec_tools__data_access_search`, `mcp__sec_tools__dns_search`, `mcp__sec_tools__evidence_aggregate`, `mcp__sec_tools__evidence_search`, `mcp__sec_tools__get_original`, `mcp__sec_tools__inventory_search`, `mcp__sec_tools__list_findings`, `mcp__sec_tools__list_sources`, `mcp__sec_tools__network_search` and no built-in tool; `list_sources` was called once and answered, the reply was DONE, and no permission was denied.

This run does not show by itself that the list is what approved the call, because the user's own settings also apply. The next section does.

## A tool that is not on the list

Run on 2026-12-29 in the review phase, for code-review F2, on macOS with Claude Code 2.1.358 and the bundled sample. It used a copy of the repository with a build, and the command of the section above. The two starts had the same user settings, which allow no `sec_tools` tool.

| Script | Tools shown | The call of `list_sources` |
|---|---|---|
| `start.sh` as released | 10, `sec_tools` connected | ran; no permission was denied |
| A copy without the line `mcp__sec_tools__list_sources` | 10, `sec_tools` connected | refused: "Claude requested permissions to use mcp__sec_tools__list_sources, but you haven't granted it yet." |

So the list in `start.sh` decides what is approved in advance, not what the session shows.

## Coverage and gaps

- Linux with Node 22 was not run in the testing phase. The review phase ran it; `code-review.md` has the result. The checks on GitHub run it again for the pull request.
- A later version of Claude Code can read the arguments in another way, and no test here would find that.
- This change drew no `architecture-diagram.md`, so no system diagram was changed.

```ac-coverage
AC-10: read in full in implementation, recorded in code-complete.md under "The guides, read in full"
```
