# Design: the Claude Code adapter allows exactly the server's tools

Built against `requirements.md` (AC-1 to AC-12). The change has three parts:

1. **`start.sh` names the ten tools**, and passes them to Claude Code in the same place where the pattern stands today.
2. **Tests start the server through the adapter** and compare three lists: what the server offers, what `start.sh` allows and what the preamble names.
3. **One notice, with the same words in both guides**, stands before the command that starts an investigation.

No code of the tool server changes. No service, store, package or connection is added and no trust boundary moves, so there is no diagram.

**Security.** The change touches what the agent may do without asking, and only narrows it. There is no new sign-in, credential, stored data or infrastructure, so nothing needs a security confirmation before implementation. The review phase includes the security review that the requirements ask for.

## Existing code this builds on

Read at `acc8192`.

| Need | Existing code | What happens to it |
|---|---|---|
| Allowed tools | `adapters/claude-code/start.sh:86` | Changed: a list in place of the pattern |
| How the server is started | `adapters/claude-code/mcp.json`, `bin/sec-tools-server.sh` | Not changed. A test now reads `mcp.json` itself |
| Compiled server in a copy, and a stand-in for Claude Code | `compileCopy()` in `compiled-server.ts`, and `start-server.test.ts` | Extended in the same test file, so that the server is not compiled one more time |
| Arguments of `start.sh` | `expected()`, `start-server.test.ts:262` | Changed only for the value of `--allowedTools` |
| Tools that the preamble names | `neutral-prompts.test.ts`, "names every tool, and no other" | Kept. A check of the full names is added beside it |
| Ten tools, and the generated prompt | `neutral-tools.test.ts`, `generated-prompts.test.ts` | Kept. They already test AC-12, and get its ID in their titles |
| Notice | `README.md:213` and `:417`, `adapters/claude-code/README.md:79` | These sentences stay. The new notice comes earlier |

No existing test reads `mcp.json` or checks where a notice stands. Those tests are new.

## 1. The list of allowed tools (AC-1, AC-11)

`start.sh` gets an array with one full name on each line, directly above the `exec`:

```bash
# Every tool that the agent may use without asking. The names are those that the server
# registers, and `npm test` fails when they differ. No pattern: it would also approve a tool
# that is added later.
ALLOWED_TOOLS=(
  mcp__sec_tools__list_sources
  mcp__sec_tools__evidence_search
  mcp__sec_tools__evidence_aggregate
  mcp__sec_tools__inventory_search
  mcp__sec_tools__list_findings
  mcp__sec_tools__dns_search
  mcp__sec_tools__network_search
  mcp__sec_tools__data_access_search
  mcp__sec_tools__get_original
  mcp__sec_tools__catalog_lookup
)
```

They are passed as **one argument, separated by commas**: `--allowedTools "$(IFS=,; echo "${ALLOWED_TOOLS[*]}")"`. The subshell keeps `IFS` as it is for the rest of the script. This works in Bash 3.2.

Every other argument, its order, and the lines that `usage()` prints (`start.sh:9` to `:17`) stay as they are.

**Tried with the real Claude Code** (2.1.358, bundled sample, 2026-12-29), because its help text alone does not prove this:

- With the ten names in one argument, `sec_tools` was connected, the session had exactly the ten tools and no built-in tool, and a call of `list_sources` ran without a question.
- With `list_sources` left out of the list, the session still *showed* ten tools, but the call was refused until someone approves it. So the list decides what is approved, not what is visible. The guide has to say it that way.

This was a check of the design, with the arguments written by hand. It does not replace the check of AC-5, which goes through `start.sh`.

## 2. The tests

### Start and compare (AC-1, AC-2, AC-4)

A new `describe` in `start-server.test.ts` has a stand-in for Claude Code, a small Node.js script. It does what Claude Code does with the arguments it gets:

1. It reads the path after `--mcp-config`, and the file there.
2. It replaces each `${NAME}` in `command`, `args` and `env` with the setting of that name, and fails when there is none.
3. It starts the one server in the file over stdio, from a different folder, and lists its tools.
4. It prints `{ servers, allowed, tools }` as JSON. `allowed` is the value after `--allowedTools`, split at commas.

`start.sh` runs from the temporary folder of the system, as in the guidance test at `start-server.test.ts:379`. No sign-in or network is needed.

```ts
/** What differs between the tools of the server and the names that the adapter allows. */
function differences(tools: string[], allowed: string[]): string[];
// "the server has old_tool, but start.sh does not allow it"
// "start.sh allows mcp__sec_tools__new_tool, but the server has no such tool"
```

- **Right today:** `servers` is `["sec_tools"]` and `differences()` is empty. A pattern is a name that the server does not have, so it is reported too. A name that stands twice is reported.
- **Planted, through the real script:** a copy of `start.sh` without the line of one tool, and one with an added name. Each run gives exactly one difference, which names the tool. A third copy with the old pattern shows that a pattern fails.

A planted copy stands beside `start.sh` in the temporary copy, because the script finds its files from its own place.

### Unchanged arguments (AC-11)

In `expected()`, only the value after `--allowedTools` changes. The test puts a fixed word in its place before it compares, because the test above already checks the value. So a tool added later needs no change here. One case is added: `--scope` and `--accept-unknown-scope` together with `--bundle` and arguments after `--`. The existing cases for the settings stay.

### Preamble (AC-3)

`neutral-prompts.test.ts` compares the full names `mcp__sec_tools__<tool>` in the preamble with the server's list. The existing test also counts a name without the prefix, and the agent needs the full one. A planted missing name and a planted extra name each fail.

### The record of the real start (AC-5)

The testing phase runs this once, with the bundled sample:

```bash
./adapters/claude-code/start.sh -- -p "Call list_sources once, then reply only DONE." \
  --output-format stream-json --verbose --no-session-persistence
```

The first event with `"subtype":"init"` lists `tools`, `mcp_servers` and `claude_code_version`. `test-results.md` gets a section `## Start in Claude Code` with three lines, `- Version:`, `- Command:` and `- Shown:`. It holds only these fields, not the raw output, which has paths and settings of this machine.

`tools/src/__tests__/start-record.test.ts` reads that section. It fails when the section or one of the lines is missing or empty, when the version is not a version number, when the command does not run `start.sh`, or when the result does not say that `sec_tools` is connected, name ten tools and say that there is no built-in tool. It does not compare with the server's list of the day, because the record is about one date.

**This test is written in the testing phase, together with the record.** Before that there is nothing to read, and `npm test` would fail for the whole implementation phase. No state folder of this repository was ever deleted, so the test can read it there.

## 3. The notice (AC-6, AC-7, AC-9)

The same text in both files. Only the target of the link differs:

```markdown
> [!IMPORTANT]
> **Tool results leave your machine.** They hold your log data, and Claude Code sends them to its
> model provider. This is usually Anthropic, or another provider when your Claude Code is set up
> for one. [Known kinds of secret](#hidden-secrets) are hidden first. Everything else is sent as
> it is, also secrets of other kinds. Before you start, check that this evidence may go there.
```

GitHub shows this as a box with the word "Important". Elsewhere it is a quote that starts with a bold sentence, so it never depends on colour or an icon.

| File | Place |
|---|---|
| `README.md`, "Run it in Claude Code" | Directly under the heading |
| `adapters/claude-code/README.md`, "Run an investigation" | Directly under the heading |
| `README.md`, "Try it now" | One sentence in the paragraph before the `investigate` command: "The results of its tools, which hold the log data, are sent to Claude Code's model provider, usually Anthropic; the data of this incident is made up." |

The present sentences stay. They are true, and people also look under "Safety".

### Test of the notice (AC-8, AC-9)

`tools/src/__tests__/provider-notice.test.ts` has two functions, used on the real files and on planted ones:

- `noticeProblems(markdown, heading)` takes the section under the heading. It looks for the marked block and for the first code block that runs `start.sh`, and checks the order. Each fact of AC-6 must be in the block: what is sent, to whom, Anthropic as the usual one, another provider, known secrets hidden, the rest sent as it is.
- `contradictions(text)` finds sentences such as "your logs never leave your machine" or "stays on this computer".

Planted: the notice removed, moved after the command, and each fact taken out. For "Try it now", the sentence is removed and moved after the command. The test also keeps the sentence "makes no network calls and takes no credentials" in the adapter guide. `guides.test.ts` already keeps it in `README.md`.

A list of phrases cannot find every contradiction, so the implementation also reads both files in full and records that in `code-complete.md`.

## 4. The guides (AC-10)

In `adapters/claude-code/README.md`:

- **"No approval prompts"** becomes: "`start.sh` approves the ten `sec_tools` tools by name, because all ten are read-only. Claude Code asks you before it uses any tool that is not on that list."
- **A section for maintainers**, "Adding or removing a tool": change `ALLOWED_TOOLS` in `start.sh` and the list in `prompt-preamble.md`, then run `compose-prompt.sh`. `npm test` names the tool when one is forgotten.

`docs/ARCHITECTURE.md` (`:273`, `:278`) and `docs/product/manual.html` ("Know where data goes") say nothing about the pattern and stay true, so they are not changed.

## Data flow

`start.sh` → arguments and `SEC_*` settings → Claude Code → `mcp.json` → launcher → tool server. Results go back to Claude Code and from there to its model provider. The change alters one argument on this way and describes the last step to the user.

## Decisions

| Decision | Why | Not chosen |
|---|---|---|
| Names in one argument, separated by commas | The arguments keep their number and order, and the real Claude Code accepts it | One argument for each tool: it also works, but changes the shape of the call |
| The list stands in `start.sh` | It is reviewed as a choice, and the script needs no Node.js to read it | Asking the server at each start: a new tool would then be approved without a decision |
| The expected list comes from the running server | No second list to keep up to date | A list in the test |
| The tests extend `start-server.test.ts` | One compiled copy serves all tests of the start | A new file, which compiles again |
| The same notice in both files | One set of checks, and no version that says less | A short notice with a link: users could miss half of it |

None of these is project-wide in the sense of the decision register. Two are kept as entries in `.aidlc/knowledge/decisions/`, as for every other decision.

## Quality

- **Security:** a tool that is not on the list needs the user's approval. A user can still add tools after `--`, as before; that is their own choice.
- **Performance:** one more start of the server for each run of the stand-in, five in total. Nothing changes for the user.
- **Compatibility:** Bash 3.2 and Linux. The tests run the script with `/bin/bash`, which is 3.2 on macOS.
- **Accessibility:** see part 3.

## Risks

- **A later Claude Code reads the argument in another way.** No test here can find that. AC-5 records the version that was checked.
- **A planted copy tests something other than the real script.** Each planted change first checks that it changed the text.
- **The tests are slow on a busy machine.** Each start has the limit that the other tests in the file have.

## Where each criterion is met

| Criterion | Part |
|---|---|
| AC-1, AC-2, AC-4 | 1 and "Start and compare" |
| AC-3 | "Preamble" |
| AC-5 | "The record of the real start" |
| AC-6 to AC-9 | 3 |
| AC-10 | 4 |
| AC-11 | 1 and "Unchanged arguments" |
| AC-12 | Existing tests, with this ID in their titles |

## Open decisions

Nothing open
