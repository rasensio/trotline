# Code complete: say how to check which tools Claude Code approves

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `adapters/claude-code/README.md`, last section; `tools/src/__tests__/approval-check-docs.test.ts` (new) | AC-1 to AC-5 |
| T2 | `Dockerfile`, a comment above `ARG CLAUDE_CODE_VERSION`; the same test file | AC-6, AC-8 |

`start.sh`, its list of ten tools and the pinned version are the same as on `origin/main` (AC-8). Nothing that runs changed, and there is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Open for the testing phase

**T3 (AC-7) is not done.** It is deferred in `tasks.md`: the testing phase follows the steps once exactly as the guide has them, and records the version and both results in `test-results.md`.

## Differences from the design

- **The commands stand in four blocks, not one.** The comments of the design became sentences between them, because zsh, the usual shell of macOS, by default does not accept a pasted line that starts with `#`. The commands themselves are the same.
- **A permission mode other than `default` is named among the results that show nothing.** The design has the mode in the table, but does not say what another one means.

- **Two `Call` lines have a rule of their own.** The design says that both must agree with the table. In the guide, a call that runs with the copy and no denied permission means that the list does not protect the user, however many calls there are. With two calls and none of the other results that the guide lists, the check showed nothing and is repeated (added in review, code-review F2 and F13).

## What was checked

On macOS: the build passes, and so do all 2,730 tests in 78 files.

The commands were taken out of the guide and run:

- **Bash 3.2, with a stand-in for Claude Code:** `diff` showed one line, the two starts showed the results of the table, and the copy was gone afterwards.
- **zsh, with the real Claude Code 2.1.358. This was not intended.** The stand-in was first on the `PATH`, but zsh reads its own startup file and put the real program before it. So Claude Code was started twice with the sign-in of this machine. Only the made-up sample data was sent. The cost was not read; the guide gives about 0.07 USD for two starts. Both starts gave the results of the table: the call ran with `start.sh`, and was refused with the copy.

The second run is not the record for AC-7. The user's settings were not read before it, and the commands ran from a file and were not entered one block at a time.

## For whoever does T3

- After the first start, a line on standard error said that a `SessionEnd` hook of the user's own settings was cancelled. It is not a part of the result.
- Read the user's settings first, as the guide asks.

## Not checked yet

- The steps as the guide has them, by hand (T3).
- Linux. The checks on GitHub run the tests there, but not the commands of the guide with the real Claude Code.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks before the first task. After the last one it names AC-7, because only the deferred T3 cites it. That is as planned.

## Dead code

None found that was there before.
