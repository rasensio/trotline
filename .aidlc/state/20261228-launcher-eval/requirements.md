# Requirements: stop the server launcher from running shell code in USER

Source: `roadmap-item.md`.

The **launcher** is `bin/sec-tools-server.sh`. A host such as Claude Code or a desktop app runs it to start the tool server. `HOME` and `USER` are the environment variables that hold the home folder and the user name.

## What happens today

Read in this branch at `9fdbdf5`. "Observed" means an unchanged copy of the launcher was run with a stand-in for Node.js and the server, on macOS (bash 3.2) and in a `node:22` Linux container.

- **`USER` is executed.** When `HOME` is unset or is not a folder (`bin/sec-tools-server.sh:26`), line 30 runs `eval echo "~${USER}"`. Observed on both systems: a `USER` value of `<name>;touch <file>` or `$(touch <file>)` creates the file.
- **There are two fallbacks.** If line 30 finds no folder, line 32 asks `getent`, where that command exists, and line 34 tries `/Users/$USER`.
- **An unknown name is handled differently on each system.** Observed: on macOS the launcher prints a warning and starts the server. On Linux it stops with exit code 2 and no message, because the failed `getent` on line 32 ends the script (`set -euo pipefail`, line 13).
- **Any account name works, not only the current user's.** Line 30 looks up whichever account `USER` names.
- **Existing tests.** `tools/src/__tests__/start-server.test.ts` covers a missing `HOME` with the current user's name, and a missing `HOME` with no `USER`. Neither checks which folder was found, and no test uses an unknown name or shell code.

The Linux difference matters here. Without `eval`, a value such as `<name>;touch <file>` is just an unknown name. If line 32 stayed as it is, the server would stop starting on Linux for a value with which it starts today.

## User stories

- As someone who runs the tool server, I want the launcher to treat `USER` only as a name to look up, so that text in the environment is never run as a command.
- As someone whose host omits `HOME`, I want the launcher to keep finding my home folder, so that a Node.js installed there is still found.
- As a reviewer deciding whether to adopt the tool, I want no `eval` in the launcher, so that I do not have to work out whether it is safe.

## Acceptance criteria

- AC-1: `bin/sec-tools-server.sh` contains no `eval`, and no other construct that executes the content of `USER`.
- AC-2: IF `HOME` is unset and `USER` is not the name of an account, including when it contains shell code that would create a file, THEN THE SYSTEM SHALL create no such file, warn that the home folder could not be resolved, and start the server.

### Unchanged behaviour

- AC-3: WHEN the launcher starts with `HOME` unset and `USER` set to the current user, THE SYSTEM SHALL set `HOME` to that user's home folder, on macOS and on Linux. A test covers the platform it runs on.
- AC-4: `npm test` passes.
- AC-5: WHEN the launcher starts with `HOME` set to a path that is not a folder and `USER` set to the current user, THE SYSTEM SHALL set `HOME` to that user's home folder.
- AC-6: WHEN the launcher starts with `HOME` unset and `USER` set to another existing account, THE SYSTEM SHALL set `HOME` to that account's home folder, also when that folder is not `/Users/<name>`. The `root` account is an example on both systems.

AC-1 to AC-4 match the roadmap item's criteria. AC-2 also asks that the server starts, so that a launcher which stops early cannot pass. AC-5 and AC-6 spell out "finds the home folder as it does today".

## Non-functional requirements

- **Security:** `USER` is untrusted input. It is passed on only as data: never parsed as shell code, and never read as an option by a command that receives it. The severity is low, because whoever sets `USER` already controls the environment. No permission or credential changes.
- **Compatibility:** the launcher works with bash 3.2, which macOS ships, and with the minimal `PATH` that hosts provide. It needs nothing that is not already installed.
- **Performance and accessibility:** not affected.

## Left to the design

How to look up the account. The macOS lookup needs care: macOS has no `getent`, and `/Users/<name>` alone does not satisfy AC-6.

Values that are not account names but that the shell expands after `~`, such as `+` or `<name>/..`, resolve to a folder today by accident. The design may drop that.

## Out of scope

- How the launcher finds Node.js.
- Other scripts.
- Finding a home folder when `USER` is unset too. The launcher keeps warning and starting, as an existing test checks.

Nothing open.

## Spec delta

### MODIFIED evidence-access: Start from a reduced host environment
Base: 6f8d5f02

`bin/sec-tools-server.sh` finds a supported Node.js and starts the server when the host gives it a minimal `PATH` and no `HOME`. When `HOME` is missing or is not a folder, it looks up the home folder of the account named in `USER`. It treats `USER` only as a name and never executes its content. When no home folder is found, it prints a warning and still starts the server. It reads no AWS configuration and does not look for the `aws` command.
