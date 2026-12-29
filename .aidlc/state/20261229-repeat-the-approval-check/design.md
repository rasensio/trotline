# Design: say how to check which tools Claude Code approves

Source: `requirements.md`. Every `AC-n` below is one of its criteria.

## What exists today

- `adapters/claude-code/README.md` has two sections for maintainers at its end: "keeping prompt.md in sync" and "adding or removing a tool". The new section extends them.
- `adapters/claude-code/start.sh` finds the repository from its own folder, holds one tool per line in `ALLOWED_TOOLS`, and passes everything after `--` to `claude`. So a copy works only when it lies in the same folder, and one line can be taken out of it.
- `Dockerfile:34` sets `CLAUDE_CODE_VERSION`, with no comment.
- `test-results.md` of `20261227-host-adapters` has the command that was used, but no steps for making the copy or reading the output.
- Tests that read these files: `guides.test.ts`, `list-sources-docs.test.ts`, `provider-notice.test.ts` and `start-server.test.ts`. None checks a maintainer section. `start-server.test.ts` splits the `Dockerfile` at `FROM`, which a comment above `ARG` does not affect.

## Architecture

No component is added, and nothing that runs changes. No service, store, data flow or boundary changes, so there is no diagram.

| Part | Change | Criteria |
|---|---|---|
| `adapters/claude-code/README.md` | New last section, "For maintainers: checking what Claude Code approves" | AC-1 to AC-5 |
| `Dockerfile` | A comment directly above `ARG CLAUDE_CODE_VERSION` | AC-6 |
| `tools/src/__tests__/approval-check-docs.test.ts` | New test of the two texts | AC-1 to AC-6 |
| `test-results.md` of this instance | The record of following the steps | AC-7 |
| `start.sh`, its list and the pinned version | None | AC-8 |

## The new section

In this order:

1. **When and why** (AC-5). Do the check when `CLAUDE_CODE_VERSION` in the `Dockerfile` changes, before the change is merged. `npm test` cannot show what Claude Code approves.
2. **What it needs** (AC-5). A build, and a signed-in Claude Code of the new version on the `PATH`. It sends the made-up sample data to the model provider and costs a small amount, about 0.07 USD for both starts on 2.1.358.
3. **Your own settings** (AC-4), before the first command. They must not allow `mcp__sec_tools__list_sources`: no rule for it or for all tools of `sec_tools`, no permission mode that skips the questions, and no hook that approves it. Otherwise the check shows nothing.
4. **The commands** (AC-1), below.
5. **What each start must show** (AC-2), as a table in words.
6. **Other outcomes** (AC-3).

### The commands

Run from the root of the repository:

```bash
# A copy that lacks one tool. diff must show exactly one line, the one for list_sources.
sed '/^  mcp__sec_tools__list_sources$/d' adapters/claude-code/start.sh > adapters/claude-code/start-without-tool.sh
diff adapters/claude-code/start.sh adapters/claude-code/start-without-tool.sh

# Starts one of the two scripts, asks for one call, and prints only what matters here.
check() {
  bash "adapters/claude-code/$1" -- -p "Call list_sources once, then reply only DONE." \
    --output-format stream-json --verbose --no-session-persistence < /dev/null |
  node -e '
    const events = require("fs").readFileSync(0, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
    const start = events.find((e) => e.subtype === "init");
    const end = events.find((e) => e.type === "result");
    const answers = events.filter((e) => e.type === "user").flatMap((e) => e.message.content).filter((c) => c.type === "tool_result");
    console.log("Version:", start.claude_code_version);
    console.log("Permission mode:", start.permissionMode);
    console.log("Tools shown:", start.tools.length);
    for (const a of answers) console.log("Call:", a.is_error ? "refused or failed: " + JSON.stringify(a.content) : "ran");
    console.log("Permissions denied:", end.permission_denials.map((d) => d.tool_name).join(", ") || "none");
  '
}

check start.sh
check start-without-tool.sh

# Remove the copy.
rm adapters/claude-code/start-without-tool.sh
```

### How to read the result

| Line | `start.sh` as it is | The copy |
|---|---|---|
| `Version` | the new version | the new version |
| `Permission mode` | `default` | `default` |
| `Tools shown` | 10 | 10 |
| `Call` | `ran` | `refused or failed`, with a text that says permission was not given |
| `Permissions denied` | `none` | `mcp__sec_tools__list_sources` |

Both starts show ten tools, so that number is not the result of the check. The last two lines are.

- **The call also runs with the copy:** the list does not protect the user, or a setting of yours allows the tool. Do not take the new version until the cause is known.
- **The call is refused with `start.sh` as it is:** the list does not approve the tool. Do not take the new version until the cause is known.
- **No `Call` line, an error in place of the lines, or another version:** the check showed nothing. Correct the cause and repeat it.

### Tried in this phase

A build of this branch in a temporary folder, on macOS with Bash 3.2 and Claude Code 2.1.358, gave every value in the table. That run did not have `< /dev/null`, and Claude Code waited three seconds for input each time, so it was added afterwards. This is a trial of the design. It does not replace AC-7, which follows the finished guide.

## The comment in the Dockerfile

```dockerfile
# When you change this version, check that Claude Code still refuses a tool that is not on our list:
# adapters/claude-code/README.md, "For maintainers: checking what Claude Code approves".
ARG CLAUDE_CODE_VERSION=2.1.358
```

## The test

`approval-check-docs.test.ts` reads the files and starts nothing. It checks that:

- the comment directly above `ARG CLAUDE_CODE_VERSION` names the guide and a section that exists in it;
- the tool that the `sed` line of the guide removes stands on exactly one line of `start.sh` in that form, so that a changed layout of the list cannot turn the copy into an unchanged one;
- the section names the settings before its first command, has both starts and the removal of the copy, and has the expected results.

Each check also runs on a planted text that lacks the thing, as the other guide tests do.

## Data flow

The sample bundle goes through the tool server to Claude Code and its model provider, as in every start. The output of Claude Code goes through the filter to the terminal. No file is kept except the copy, which the last command removes. `--no-session-persistence` keeps no transcript.

## Decisions

1. **The copy lies beside `start.sh`.** The script finds the repository from its own folder, so a copy elsewhere would look for the build in the wrong place. Alternative: a copy of the whole repository, as in the first check. That needs a second build for no gain.
2. **The tool is `list_sources`.** It needs no argument, so the model can call it at once, and the first check used it. Alternative: a search tool, which returns more data and costs more.
3. **A short filter prints five lines.** The raw output is long and has paths and settings of the machine. Alternatives: read the raw output by eye, which is easy to get wrong; `jq`, which is not a prerequisite of the project. Node.js is. The filter stands in the guide, because a script file for the check is out of scope.
4. **The guide does not set a permission mode itself.** A start with a mode of its own would not be the start that users get. The filter prints the mode, so a wrong one is seen.
5. **A test guards the texts.** The requirements ask for none. Without it, a renamed section or a changed list would break the steps with no sign until the next version.

## Non-functional requirements

- **Security:** no permission is added, no setting is loosened, and no credential appears. There is no new sign-in, stored data or infrastructure, so implementation needs no security confirmation.
- **Privacy:** only sample data is sent. The filter prints no path of the machine, apart from the line `Backend:` that `start.sh` itself writes. The record leaves that line out.
- **Compatibility:** `sed` with a plain pattern, `diff` and Bash functions work in Bash 3.2 and on Linux. Linux is not tried with the real Claude Code.
- **Accessibility:** results are words, not colours or icons.

## Risks

- **A later version names the output fields differently.** The filter then stops with an error or prints `undefined`. The guide says that this shows nothing, so it is not read as a pass.
- **The model does not call the tool, or calls it twice.** With no `Call` line the check is repeated. With two, both must agree with the table.
- **The maintainer checks an older version than the one in the `Dockerfile`.** The `Version` line shows it.
- **The copy is left behind.** The last command removes it, and `git status` shows it otherwise.

## Open decisions

Nothing open
