# Requirements: tell people with an existing copy to rebuild it

Source: `roadmap-item.md`.

An **existing copy** is a clone of this repository that was installed and built earlier. An **MCP host** is the program that starts the tool server, such as Claude Code or a desktop app. Its configuration holds the server's settings.

## What happens today

Read in this branch at `2a1d993`, which matches the local `main`. "Before the removal" means `085ae61^1`, the parent of the merge of pull request #7.

- **The launcher runs whatever was last built.** `bin/sec-tools-server.sh:15` points at `dist/tools/src/index.js`. The script checks only that the file exists (line 17) and then starts it. Git ignores `dist/` (`.gitignore:5`), so `git pull` does not change it.
- **The old build connects to AWS.** Before the removal, `tools/src/config.ts:59` created the AWS backend when `SEC_BACKEND=aws` and a region were set. This was confirmed by reading the code, not by running an old copy.
- **The refusal needs a rebuild when an MCP host starts the server.** The message is in `tools/src/config.ts:27-32`, which takes effect only once compiled. `adapters/claude-code/start.sh` is not compiled: it refuses `--aws`, `--region` and `--profile` right after `git pull`.
- **Old settings.** Before the removal, the "Connect to an MCP host" section of `README.md` told people to set `SEC_BACKEND=aws`, `AWS_REGION` and optionally `AWS_PROFILE`, or to forward the AWS credential variables. The server also accepted `AWS_DEFAULT_REGION` (`tools/src/config.ts:28`).
- **`README.md` explains only a first install.** Its "Quick start" section has clone, install, build and test. It has no update steps.
- **A test limits the wording.** `tools/src/__tests__/guides.test.ts` rejects `SEC_BACKEND=aws`, names that start with `AWS_`, and phrases such as "live AWS" and "read-only role" anywhere in `README.md`.

The roadmap item also says that the steps are missing from the description of pull request #7. That was not checked, because nothing here depends on it.

## User stories

- As someone with an existing copy, I want the update steps in the main guide, so that I run the current server and not the old one.
- As someone who connected the tool to AWS, I want to know that the old access stays until I rebuild and restart, and what to clean up, so that the tool can no longer reach my account.

## Acceptance criteria

- AC-1: `README.md` has a section on updating an existing copy. It gives `git pull`, `npm ci`, `npm run clean` and `npm run build`, in that order. It says that the old server keeps running until the rebuild, and that a server that is already running must be restarted afterwards.
- AC-2: The same section says that a copy that was set up for AWS, and built before the project stopped connecting to AWS on 2026-12-28, can still reach the account until it is rebuilt and the tool server is restarted. It says to remove the backend, region and profile settings, and any AWS credentials, from the tool's entry in the MCP host. It says that an AWS role, policy, profile or access key made only for this tool can be deleted.
- AC-3: `npm test` passes with the new section in place.

### Unchanged behaviour

- AC-4: `npm test` still fails when `README.md` describes live AWS access outside the new section, or when any other guide that the test covers does so.

AC-1 to AC-3 match the roadmap item's criteria, with two details added inside its goal: the restart, and the credentials in the host's settings. The review made AC-2 more exact: the build decides, not the day of setup, and access ends at the restart (code-review F2, F3, F11). AC-4 keeps the existing check useful if the design makes an exception for the new section.

## Non-functional requirements

- **Security:** the section never shows a credential value, not even an example. It limits deletion to things made only for this tool, so that nobody removes access that something else uses. No code, permission or credential in this repository changes.
- **Accessibility:** the section has its own heading, and the commands are in a code block that can be copied.
- **Performance and compatibility:** not affected.

## Left to the design

Whether the text avoids the names that the test rejects, or the test allows them in this one section. Both satisfy the roadmap item, and AC-3 and AC-4 hold either way.

## Out of scope

- Making the launcher detect an old build.
- Changing the description of pull request #7.
- Removing settings, roles or keys for anyone. The guide only explains how.
- Other guides, and any change to the tool server.

No spec delta: the tool server's behaviour does not change.

Nothing open.
