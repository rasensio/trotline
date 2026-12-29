# Test results: say how to check which tools Claude Code approves

## Test plan

| What | How | Criteria |
|---|---|---|
| The steps in the guide and the comment in the `Dockerfile` | `tools/src/__tests__/approval-check-docs.test.ts`, which reads the texts, with planted texts that lack each thing | AC-1 to AC-6 |
| The check itself, against the real Claude Code | The steps of the guide, followed once | AC-7 |
| Nothing that runs changed | Comparison with the merge base `9cccfc9` | AC-8 |

## Results

`npm run build` passes. `npm test`: 2,730 tests in 78 files pass, none fails. `npm audit`: 0 vulnerabilities, and the packages did not change.

The change takes no new input and crosses no new trust boundary, so there is no new negative security test. The one unwanted case that matters, a call of a tool that is not on the list, is the second start below.

## Following the steps (AC-7)

Done on 2026-12-29 on macOS, on the code of `cf7d34d`. **Claude Code 2.1.358**, the version in the `Dockerfile`.

- **Before:** `npm install` and `npm run build`, as "Set up" says. The user settings have no rule for a tool of `sec_tools` and set no permission mode. Their hooks before a tool call and at a permission request report to the terminal program and to another tool. The environment of the run lacked the variable that the second of these needs before it answers.
- **How:** the four command blocks were read from the guide by a program and typed, unchanged and in order, into one interactive zsh at the repository root, with a new environment that had none of the variables of the session that drove it. A program typed them, not a person.
- **On whose authority:** the maintainer allowed Claude to run the checks by hand of this autopilot run with the sign-in of this machine (2026-12-28; `unattended-stops.md`, entry 10).
- **`diff`:** one line, the one with `mcp__sec_tools__list_sources`.
- **The copy:** removed by the last block. `git status` showed no change afterwards.

| Line | `start.sh` as it is | The copy |
|---|---|---|
| `Version` | 2.1.358 | 2.1.358 |
| `Permission mode` | `default` | `default` |
| `Tools shown` | 10 | 10 |
| `Call` | `ran` | `refused or failed`: "Claude requested permissions to use mcp__sec_tools__list_sources, but you haven't granted it yet." |
| `Permissions denied` | `none` | `mcp__sec_tools__list_sources` |

Both results are the expected ones. The steps needed no correction, so they were not followed a second time. The list still works with this version.

The cost was not read. The guide gives about 0.07 USD for both starts.

## Changed in review

The review changed sentences of the guide and added tests (`aed5840`, `42912e9`). The four command blocks are the same as in the run above, so the steps were not followed again. `npm test` now has 2,741 tests; `code-review.md` names the runs after this change.

## Coverage

AC-1 to AC-6 are named in the header of the test file, each in full: the gate could not read the names that the tests build at run time. The other two are not tests:

```ac-coverage
AC-7: the steps were followed once, see "Following the steps"
AC-8: `git diff 9cccfc9` shows no change of `start.sh`, `package.json` or `package-lock.json`, and `ARG CLAUDE_CODE_VERSION=2.1.358` is the same line before and after
```

AC-8 has no test of its own. It says that this change leaves the list and the version alone. A test that fixes them would fail at the next version change, which is the moment the guide is written for. `start-server.test.ts` already compares the list with the tools of the server.

## Not covered

- Linux. The commands of the guide were not run there with the real Claude Code.
- The tests check the words of the guide. They do not show what a later version of Claude Code approves; the check by hand does.

## System diagram

None applies: this instance drew no `architecture-diagram.md`.
