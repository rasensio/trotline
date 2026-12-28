# Design: remove live AWS access and keep exported AWS logs

Source: `requirements.md`. Choices the item's author already made are cited from `roadmap-item.md`, `## Decisions`.

## Summary

The live AWS backend, its six dependencies, its tests and its three guides are deleted. The server keeps one backend, the offline one. `SEC_BACKEND=aws` and the start script's AWS options stay recognized only to be refused, with a message that says what to do instead. The launcher loses everything about AWS and keeps its search for Node.js. The guides describe offline use only. New tests keep AWS packages, settings and instructions from coming back.

Nothing new is added to the running product. The work is deletion, two messages, one small launcher fix and text.

## Existing code this builds on

| What exists | What happens to it |
|---|---|
| `tools/src/config.ts:25-63` (`buildBackendFromEnv`) | Changed: refuses `aws` first, then keeps the offline path as it is. |
| `tools/src/index.ts:26-31` | Unchanged logic: it already prints a configuration error and exits with status 1 before it creates the server. Only its header comment changes. |
| `tools/src/backends/aws-readonly.ts` | Deleted. |
| `tools/src/backends/local-bundle.ts`, `tools/src/time-window.ts` | Unchanged. |
| `tools/src/types.ts`, `tools/src/tools.ts` | Comments and tool descriptions only. |
| `bin/sec-tools-server.sh:24-84` | AWS parts deleted, `HOME` part kept. |
| `adapters/claude-code/start.sh:9-79` | Live options replaced by a refusal; the offline branch becomes the only one. |
| `adapters/claude-code/compose-prompt.sh` | Used unchanged to regenerate `prompt.md`. |
| `evaluation/__tests__/reference-results.test.ts` | Unchanged. It already detects any change to the offline answers (AC-13). |
| `tools/src/__tests__/generated-prompts.test.ts` | Unchanged. It already detects a stale `prompt.md`, and it is the pattern for testing scripts in a temporary copy. |

No existing test starts the launcher, the start script or the built server, so those tests are new.

## Components

### 1. Server and dependencies

AC-1, AC-3, AC-4, AC-14.

- Delete `tools/src/backends/aws-readonly.ts` and `tools/src/__tests__/window-cache.test.ts`.
- Remove the six `@aws-sdk/*` entries from `package.json` and update the lock file with `npm install --package-lock-only`. A trial on a copy removed 31 packages, all from `@aws-sdk`, `@aws` and `@smithy`, plus `bowser`. It added none and moved no version. The only other change marks `tslib` as an optional development package. A different result in the real change must be explained before it is committed.
- In `config.ts`, the check for `aws` comes before everything else, so a bundle cannot hide it. The message is:

  > Live AWS access was removed. Exported AWS log files still work: set SEC_BACKEND=local and SEC_BUNDLE=<path to the folder of exported files>.

- With nothing selected, the message is `No backend selected. Set SEC_BACKEND=local and SEC_BUNDLE=<path to the folder of exported files>.` It keeps its first words, which an existing test checks.
- `ServerConfig` becomes `{ backend: EvidenceBackend; backendKind: "local" }`. `region` goes, because nothing reads it.
- Tests: remove the live cases from `account.test.ts` and `time-window.test.ts`, with the helpers only they use. In `local-bundle.test.ts`, the case "throws for aws without region" becomes the refusal cases: `aws`, `AWS` and `Aws`, with and without a bundle.

### 2. Launcher: `bin/sec-tools-server.sh`

AC-6, AC-15.

- Delete the AWS configuration lines (`:49-55`, the block that sets `AWS_CONFIG_FILE`) and `ensure_aws_on_path` (`:57-84`). Rewrite the comments and the `HOME` warning so that they mention only the search for Node.js. The word "aws" no longer appears in the file.
- Keep the code that restores `HOME`.
- **Fix one failure that AC-15 does not allow.** When `HOME` is missing and cannot be worked out, the script stops today with `HOME: unbound variable`, even when a supported Node.js is on `PATH`. This was reproduced on this branch. `find_node` would fail the same way once the AWS search is gone, so it adds the locations under `$HOME` only when `HOME` is set.

### 3. Start script: `adapters/claude-code/start.sh`

AC-5, AC-7, AC-16.

- `--aws`, `--region` and `--profile` share one branch that prints the option, says that live AWS access was removed, points to `--bundle DIR`, and exits with status 2. It runs while the options are read, so before any check for Claude Code.
- `BACKEND`, `REGION`, `PROFILE`, the two checks that combine them and the live branch go. `SEC_BACKEND=local` is always exported, as offline runs do today. A leftover `SEC_BACKEND=aws` in the analyst's shell therefore still has no effect here.
- The usage text loses the live lines and the credentials note. `usage()` prints fixed line numbers, so its range changes with them.
- The `claude` command itself does not change.

### 4. Tool descriptions and comments: `tools/src/`, `package.json`

AC-7, AC-10. Wording only:

| Place | New wording |
|---|---|
| `tools.ts:71` | "management and data events" |
| `tools.ts:128` | "Filter findings to a region" |
| `tools.ts:188` | "Not used yet" |
| `tools.ts:4-5`, `:53-56`, `:246` | Evidence comes from exported files. The read-only marks are hints to the host. No IAM and no live example. |
| `types.ts:4-10`, `:162`, `:166-167`, `:190-191` | One backend today. `coverage` and the optional searches are for backends that need them. |
| `config.ts:1-12`, `index.ts:5-10` | Offline settings only, and that `aws` is refused. |
| `package.json` description | "…over exported AWS logs" |

### 5. Guides

AC-8 to AC-12.

Delete `docs/IAM-POLICY.md`, `docs/iam-readonly-policy.json` and `docs/AUTHENTICATION.md` (`roadmap-item.md`, `## Decisions`), and every link to them.

| File | Change |
|---|---|
| `README.md` | Remove the live section, the live prerequisites, the live settings for MCP hosts and the two guide links. Correct the introduction, "Why this agent", "What's in the box", account scope, launcher, project layout and Safety. The heading "Investigate your own exported logs offline (no AWS access needed)" stays, because `demo/README.md:47` links to it. |
| `docs/ARCHITECTURE.md` | One backend in the diagram, the layers, the data flow, backend selection and the safety model. The limits of each source describe exports only; the 10,000-event cap and the 50-finding limit go with the backend. |
| `adapters/claude-code/README.md` | Remove the live prerequisite, command, time-window advice and IAM note. |
| `workflow/README.md` | Correct `:53-55` and `:66-70`. Line 71 stays for `20261227-correct-tool-docs`. |
| `adapters/claude-code/prompt-preamble.md:19-21` | The tool server reads exported evidence files. The rule about empty results stays. Then regenerate `prompt.md`. |
| `docs/product/manual.html` | Remove "A live AWS account"; "Both commands need" becomes "This command needs". Replace the first safety rule, and correct "connect the right one" in the help table. |
| `docs/product/architecture.html`, Today | Remove the live box, its arrow and its label. Centre "Exported files" under "Evidence backend" (box at `x=560`, straight arrow at `x=655`). Correct the text alternative, the caption, and "Today it works with AWS" in the introduction. |

**Safety text (AC-11).** Both guides say: the tool server reads only the files in the folder you give it, makes no network calls and takes no credentials. The Claude Code adapter turns off shell, file and web tools. They also keep the difference clear: with an AI host, tool results still go to that host's model provider.

**Missing log files.** `README.md` says today that the server reports a missing source as unavailable. That was true only for live AWS. Offline, the tool returns no records and the agent treats that as a visibility gap, so the text says this.

### 6. Tests

| File in `tools/src/__tests__/` | What it checks |
|---|---|
| `no-live-aws.test.ts` (new) | AC-1, AC-2, AC-6, AC-7: files, packages, imports and settings |
| `start-server.test.ts` (new) | AC-3, AC-4, AC-5, AC-15, AC-16: runs the real server and both scripts |
| `guides.test.ts` (new) | AC-8 to AC-12: names, wording and links |
| `local-bundle.test.ts`, `account.test.ts`, `time-window.test.ts` | AC-3, AC-4, AC-14 |

**Import check (AC-2).** It reads every `.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.mjs` and `.cjs` file in the repository, except `node_modules/`, `dist/`, `.git/` and `.claude/worktrees/`. It fails on any quoted text that starts with `@aws-sdk/`. That catches static and dynamic imports, `require`, re-exports and type imports, however the lines are broken. The check is a function that takes a folder, so the test can also run it on a temporary folder with one file per form and expect every name back. The test also requires known files, such as `demo/tour.mjs`, to be among those read, so it cannot pass on an empty list. The test builds the package name from two parts, so that it does not report itself.

**Running the server (AC-3, AC-4, AC-15).** The test copies the sources and scripts to a temporary folder, links `node_modules` and compiles there. This takes about two seconds and never tests an old `dist/`. A trial of this approach worked. Cases:

- `SEC_BACKEND=aws` in several letter cases, with and without a bundle: non-zero status, the message on standard error, nothing on standard output, and no `ready` line.
- Launcher with a minimal `PATH` and no `HOME`, where the user is known: `HOME` is restored and the server is ready.
- The same where the user is unknown: the server is still ready.
- Launcher with a minimal `PATH`, where Node.js exists only under `$HOME/.nvm`.

Each run closes standard input at once, so a ready server ends by itself. Each has a time limit.

**Start script (AC-5, AC-16).** A stand-in `claude` on `PATH` records its arguments, folder and settings. Expected values are the full argument list recorded from today's script, for no options, for `--bundle DIR` and for arguments after `--`. Each removed option must exit non-zero without the stand-in being called.

**Guides (AC-8 to AC-12).** The test searches the listed files for live settings and names, such as `SEC_BACKEND=aws`, `AWS_PROFILE`, `--aws`, `aws-readonly`, `live AWS`, `live backend` and `live mode`. Only the "Today" section of the architecture page is searched. The link check covers every Markdown file outside `.aidlc/` and `.claude/`. All 57 relative links in those files work today.

## Interfaces

| Input | Before | After |
|---|---|---|
| `SEC_BUNDLE`, with or without `SEC_BACKEND=local` | Offline | Same |
| `SEC_BACKEND=aws`, any letter case | Live AWS | Status 1 and the message above |
| No backend and no bundle | Error that suggests live AWS | Error that names the offline settings |
| `start.sh`, `start.sh --bundle DIR` | Offline | Same |
| `start.sh --aws`, `--region`, `--profile` | Live AWS, or an error | Status 2 and a message |
| `AWS_*` variables | Read | Ignored |

The eight tools keep their names, inputs and answers.

## Data flow

The agent host calls a tool. The tool asks the offline backend, which reads files from the bundle folder. The answer returns to the host. The branch that went over the network to AWS is gone; no other path changes.

No separate change diagram is drawn. The "Today" diagram in `docs/product/architecture.html` is corrected as part of this change and shows the result.

## Decisions

1. **Refuse the removed options by name instead of treating them as unknown.** The user story asks for a clear message, and "Unknown option: --aws" would leave people guessing. The cost is one branch that names old options. *Rejected:* the generic error.
2. **Check for AWS packages by searching for the quoted name, not by parsing the code.** It covers every import form in one rule and needs no parser. It would also report the name in a quoted comment, which is acceptable. It cannot see a name assembled while the program runs, but the package would not be installed. *Rejected:* the TypeScript parser, and a lint rule that needs a new dependency.
3. **Test the server and scripts in a compiled temporary copy.** *Rejected:* using `dist/`, which can be missing or old.
4. **Keep `backendKind` with one value.** The ready message prints it, and Stage 5 adds a connector. *Rejected:* removing it, which would change the log line for no gain.
5. **Leave the general test for network calls to its own item.** `docs/product/prd.md:337` (SAF-005) plans it for Stage 1. Here, the import and settings checks cover AWS.

None of these is project-wide, so none goes to the decision register. The removal itself was decided by the author (`roadmap-item.md`, `## Decisions`).

## Non-functional requirements

- **Security:** this changes access control by removal. It deletes the only code that uses credentials or the network, and adds no access, permission or secret. The review phase confirms that no path to AWS remains. No step needs real credentials. Error messages contain no paths or values from the environment.
- **Compatibility:** the interface table lists every change. An existing checkout may still have a compiled `dist/tools/src/backends/aws-readonly.js`. Nothing loads it, and `npm run clean` removes it.
- **Platforms:** the script tests use only Bash and standard commands, so they run on Linux with Node 22 and on macOS.
- **Accessibility:** both HTML pages keep their headings, landmarks and table labels. The diagram's text alternative matches what it shows.

## Risks

| Risk | How it is handled |
|---|---|
| Something offline also uses is removed | The reference results, the kept offline tests and the script tests (AC-13 to AC-16). |
| A guide describes live AWS in words the search does not know | Every section found is listed above by file; the search covers the known names. |
| A test passes on everything | During implementation, each new check is run against a deliberate breakage and must fail. |
| The edited diagram has a stray arrow or overlapping text | It is opened in a browser at desktop and phone width during implementation. |
| Launcher tests depend on what is installed | They supply their own Node.js link, and accept any supported Node.js the launcher finds. |

## Acceptance criteria

| Criteria | Component |
|---|---|
| AC-1, AC-2 | 1, 6 |
| AC-3, AC-4, AC-14 | 1, 6 |
| AC-5, AC-16 | 3, 6 |
| AC-6, AC-15 | 2, 6 |
| AC-7 | 2, 3, 4, 6 |
| AC-8 to AC-12 | 4, 5, 6 |
| AC-13 | Existing reference tests; no file under `evaluation/reference-results/` or `evidence/` is edited |

Nothing open.
