# Requirements: say how to check which tools Claude Code approves

Source: `roadmap-item.md`.

This change writes down a check that was done once, so that a maintainer can repeat it when the version of Claude Code changes. It changes the adapter guide and one comment. It changes no code that runs.

## What happens today

Read in this branch at `9cccfc9`, which is `origin/main`.

- **`start.sh` names the ten tools that Claude Code may use without asking** (`adapters/claude-code/start.sh`, `ALLOWED_TOOLS`), and passes them with `--allowedTools`.
- **The guide promises that Claude Code asks before it uses any other tool**, unless the user's own settings allow it (`adapters/claude-code/README.md`, "What the session can and can't do", "No approval prompts").
- **`npm test` cannot show that this promise holds.** `tools/src/__tests__/start-server.test.ts` compares names, with a stand-in for Claude Code.
- **The guide has no steps for the check.** Its sections for maintainers are about `prompt.md` and about adding or removing a tool.
- **The `Dockerfile` pins the version with no comment** (`Dockerfile:34`, `ARG CLAUDE_CODE_VERSION=2.1.358`). The item speaks of "the comment at `CLAUDE_CODE_VERSION`". There is none yet, so this change adds it.
- **The check passed on 2.1.358.** This comes from a record and was not repeated in this phase: `test-results.md` of `20261227-host-adapters`, "A tool that is not on the list". Both starts showed ten tools. The call ran with `start.sh` as it is, and was refused with a copy that lacked the tool.

## User stories

- As a maintainer who changes the version of Claude Code, I want steps that show whether it still refuses a tool that is not on our list, so that I do not release a version that breaks the promise in the guide.
- As an analyst, I want that promise to stay true after an update, so that a tool nobody approved cannot run without my answer.

## Acceptance criteria

- AC-1: `adapters/claude-code/README.md` has a section for maintainers with the steps of the check. It has the full command for two starts on the bundled sample, which ask Claude Code to call the same tool: one with `start.sh` as it is, and one with a copy that lacks only that tool in `ALLOWED_TOOLS`.
- AC-2: The section says what each start must show. With `start.sh` as it is, the call runs and no permission is denied. With the copy, the call of that tool is refused because permission was not given. It says that both starts list all ten tools, so the list of tools shown is not the result of the check.
- AC-3: The section says how to read the other outcomes. If the call also runs with the copy, the list does not protect the user, or a setting of the user allows the tool. If the call is refused with `start.sh` as it is, the list does not approve it. In both cases the new version is not taken until the cause is known.
- AC-4: The section says, before the first command, that the maintainer's own Claude Code settings must not allow the tool, neither by a rule for it nor by a permission mode that skips the questions, and that the check shows nothing otherwise.
- AC-5: The section says when to do the check: when `CLAUDE_CODE_VERSION` in the `Dockerfile` changes. It also says that the check needs a build and a signed-in Claude Code, that it sends sample data to the model provider and costs a small amount, and that the copy is removed afterwards.
- AC-6: A comment directly at `CLAUDE_CODE_VERSION` in the `Dockerfile` tells whoever changes the version to do the check, and names the file and the section that has the steps.
- AC-7: The steps are followed once exactly as the guide has them, in the testing phase. `test-results.md` gives the version of Claude Code and the result of both starts, also when a result is not the expected one. If the steps have to be corrected, they are followed again as corrected.

### Unchanged behaviour

- AC-8: `start.sh`, its list of ten tools and the pinned version of Claude Code are the same as before.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-5 |
| AC-2 | AC-6 |
| AC-3 | AC-7 |

AC-3 comes from "What success looks like": the maintainer "can tell from its output whether the list still works". AC-8 comes from "Out of scope".

## Non-functional requirements

- **Security:** the change gives no new permission. The copy lacks a tool and never adds one. The steps do not ask the maintainer to loosen a setting, and contain no credential.
- **Privacy:** the steps use only the bundled sample, which is made up. The record leaves out raw output, because that has paths and settings of the machine.
- **Compatibility:** the commands work in the Bash 3.2 of macOS and on Linux.
- **Accessibility:** the results are given in words, and do not depend on colour or an icon.

## Out of scope

- Running Claude Code in the checks on GitHub.
- Changing the list of tools or the version of Claude Code.
- A script that does the check. The item asks for steps in the guide.

## Risks

- **Nobody follows the steps when the version changes.** The comment stands at the line that has to be edited (AC-6). Nothing forces the check.
- **Users outside Docker run the version they have installed.** The check covers only the version it was done with. AC-7 records which one.
- **A later version words the refusal differently.** AC-2 asks for the outcome, a refused call, and not for an exact sentence.
- **The model does not call the tool at all.** Then neither start shows anything. The expected result of the first start is a call that ran, so this is noticed.

## Open decisions

Nothing open

## Spec delta

### ADDED agent-instructions: Check what Claude Code approves when its version changes

`npm test` cannot show which tools Claude Code approves. `adapters/claude-code/README.md` has the steps of a check by hand that does: one start with `start.sh` as it is, where a call of a listed tool runs, and one with a copy that lacks this tool, where the same call is refused. The comment at `CLAUDE_CODE_VERSION` in the `Dockerfile` points to these steps.
