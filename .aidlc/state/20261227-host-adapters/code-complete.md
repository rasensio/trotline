# Code complete: the Claude Code adapter allows exactly the server's tools

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `adapters/claude-code/start.sh`, `start-server.test.ts` | AC-1, AC-2, AC-4, AC-11 |
| T2 | `neutral-prompts.test.ts`, and the ID of AC-12 in the titles of two existing tests | AC-3, AC-12 |
| T3 | `README.md`, `adapters/claude-code/README.md`, `provider-notice.test.ts` (new) | AC-6 to AC-9 |
| T4 | `adapters/claude-code/README.md`, this file | AC-9, AC-10 |

The test files are in `tools/src/__tests__/`. No code of the tool server changed, and there is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Open for the testing phase

**T5 (AC-5) is not done.** It is deferred in `tasks.md`: the testing phase starts the real Claude Code once through `start.sh`, records it in `test-results.md` and adds `start-record.test.ts`. The command is in `design.md`, "The record of the real start". Until then, only the stand-in has started the finished script.

## The guides, read in full (T4)

| File | Result |
|---|---|
| `README.md` | No sentence is false or contradicts the notice. The sentences about no network calls are about the tool server or the guided tour, and stay. |
| `adapters/claude-code/README.md` | "No approval prompts" was corrected, and a section for maintainers was added. Nothing else was false. |
| `docs/ARCHITECTURE.md` | Not changed. It says that the agent can use only the ten tools and that results go to the model provider of the host. Both stay true. |
| `docs/product/manual.html` | Not changed. "Know where data goes" says the same as the notice, but it comes after the commands that start an investigation. AC-6 to AC-8 are only about the two README files. Its drawing only has the names of the six phases. |

## Differences from the design

- **"No approval prompts" has one more condition.** The design says that Claude Code asks before it uses any tool that is not on the list. The guide adds "unless your own Claude Code settings allow it", because `start.sh` loads the user's settings, and these can allow tools too.
- **A name that stands twice in the list has a planted case of its own.** The design asks for the check, but not for this case.

## What was checked

On macOS with Node 24 and Bash 3.2: the build passes, and so do all 2,677 tests in 74 files. Before the change there were 2,638 in 73.

## Not checked yet

- The real Claude Code with the finished `start.sh` (T5).
- Linux with Node 22. The checks on GitHub do this for the pull request.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks, before the first task and after the last.

## Dead code

None found that was there before.
