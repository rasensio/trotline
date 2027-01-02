# Code complete: a tested way to run the checks without a network

`AGENTS.md` has a new section, "Run the checks without a network". Its code block tries a connection first, and runs the build and the tests only if the rules refused it. Run as written on macOS, it was refused and all 4,027 tests passed.

Amendment 1 took out the fourth rule, for local sockets, so looking up a name now fails too. "Checks" below gives the runs of the finished text, with three rules. The runs with four rules are in the git history of this file.

## What was built

| Task | File | Criteria |
|---|---|---|
| T1 | `AGENTS.md`, between "Build and test" and "Code conventions" | AC-1 to AC-7; AC-1 and AC-5 are retired |
| T2 | `AGENTS.md`, the rules and the list at the end of that section | AC-2, AC-3, AC-4, AC-6 to AC-9 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## Checks

On 2027-01-01, with macOS 27.2.1 and Node 24.15.0. The packages were already installed by `npm ci`, outside the block. The code block was copied by a script out of the finished `AGENTS.md` into a file, and run with `zsh`.

**As written in `AGENTS.md` (AC-2, AC-3, AC-6).** Exit code 0:

```
EPERM
npm notice run sample-incident-response-agent@0.1.0 build
npm notice run tsc
npm notice run sample-incident-response-agent@0.1.0 test
npm notice run node tools/run-tests.mjs

 RUN  v4.1.12 <this worktree>

 Test Files  114 passed (114)
      Tests  4027 passed (4027)
   Start at  20:25:50
   Duration  51.22s
```

The folder is shortened, and so are the details after the duration.

**With the rules of the first row of the roadmap item (AC-6).** Only the rules were replaced, by `(deny network*)` and `(allow network* (local ip "localhost:*"))`. Exit code 1, and the checks did not start:

```
CONNECTED: the network is open
```

**Single probes (AC-8, AC-9),** with Node, under the rules copied out of `AGENTS.md` and without them:

| Probe | Under the rules | Without them |
|---|---|---|
| `dns.lookup("example.org")` | `ENOTFOUND` | an address |
| A connection to a local socket file, with a server listening | `EPERM` | connected |

That a local program can pass traffic on was tried in review, with four rules (`test-results.md`). The rule it depends on is the same, so it was not tried again.

**Nothing else changed (AC-7):** outside `.aidlc/`, this branch changes only `AGENTS.md`. The existing tests of `AGENTS.md` are part of the run above.

## Difference from the design

The design had a comment line inside the code block. An interactive `zsh` does not accept comments by default and printed `zsh: command not found: #`, so `EPERM` was not on the first line as the text says. The comment is now a sentence above the block. See entry 9 in `unattended-stops.md`.

## Changed in review

The text around the code block now also says what a shell inside a sandbox prints, and that a local proxy can still be reached. The code block is the same. See F1 and F2 in `code-review.md.review.md`.

## Waiting for a person

Nothing. Question 1 in `requirements-questions.md` is answered, and T2 builds the answer.

## Cross-check

`aidlc cross-check` found two gaps: T1 cites AC-1 and AC-5, which are retired. T1 was done before the amendment, so its line stays as it was. T2 covers AC-8 and AC-9, which replace them.

## Dead code

None found.
