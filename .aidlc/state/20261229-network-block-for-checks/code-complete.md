# Code complete: a tested way to run the checks without a network

`AGENTS.md` has a new section, "Run the checks without a network". Its code block tries a connection first, and runs the build and the tests only if the rules refused it. Run as written on macOS, it was refused and all 4,027 tests passed.

## What was built

| Task | File | Criteria |
|---|---|---|
| T1 | `AGENTS.md`, between "Build and test" and "Code conventions" | AC-1 to AC-7 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the task.

## Checks

On 2027-01-01, with macOS 27.2.1 and Node 24.15.0. `npm ci` ran first, outside the block. The code block was copied by a script out of the finished `AGENTS.md` into a file, and run with `zsh`.

**As written in `AGENTS.md` (AC-6).** Exit code 0:

```
EPERM
npm notice run sample-incident-response-agent@0.1.0 build
npm notice run tsc
npm notice run sample-incident-response-agent@0.1.0 test
npm notice run node tools/run-tests.mjs

 RUN  v4.1.12 <this worktree>

 Test Files  114 passed (114)
      Tests  4027 passed (4027)
   Start at  14:08:06
   Duration  16.00s
```

The folder is shortened, and so are the details after the duration.

**With the rules of the first row of the roadmap item (AC-6).** Only the rules were replaced, by `(deny network*)` and `(allow network* (local ip "localhost:*"))`. Exit code 1, and the checks did not start:

```
CONNECTED: the network is open
```

**In an interactive `zsh`,** as when a person pastes the block: tried with the rules of the first row only. It printed `CONNECTED` and did not start the checks.

**Name lookups (AC-5):** under the rules in `AGENTS.md`, Node still got the address of `example.org`.

**Nothing else changed (AC-7):** outside `.aidlc/`, only `AGENTS.md` differs from `main`. The existing tests of `AGENTS.md` are part of the run above.

## Difference from the design

The design had a comment line inside the code block. An interactive `zsh` does not accept comments by default and printed `zsh: command not found: #`, so `EPERM` was not on the first line as the text says. The comment is now a sentence above the block. See entry 9 in `unattended-stops.md`.

## Changed in review

The text around the code block now also says what a shell inside a sandbox prints, and that a local proxy can still be reached. The code block is the same. See F1 and F2 in `code-review.md.review.md`.

## Waiting for a person

Question 1 in `requirements-questions.md`: should the block also stop name lookups? The four rules of the roadmap item were built, and they do not. The question says how to switch.

## Cross-check

`aidlc cross-check` found no gaps.

## Dead code

None found.
