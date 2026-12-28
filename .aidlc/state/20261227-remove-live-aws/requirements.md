# Requirements: remove live AWS access and keep exported AWS logs

Source: `roadmap-item.md` (PRD requirement FND-007, `docs/product/prd.md:165`).

**Live AWS** is the mode in which the tool server calls AWS APIs with the user's credentials. **Offline** is the mode in which it reads a **bundle**: a folder of exported log files, such as `evidence/sample-incident/` or `evidence/demo-incident/`. This change removes live AWS and keeps offline.

## What happens today

Read in this branch, which matches `main` at `71f1548`:

- **Live AWS is the only live connection.** `tools/src/config.ts:30` accepts two backends, `local` and `aws`. The second is `tools/src/backends/aws-readonly.ts`, the only source file that imports an AWS SDK package. `package.json:30-35` lists six of them.
- **`SEC_BACKEND=aws` wins over a bundle.** It selects live AWS even when `SEC_BUNDLE` is also set (`tools/src/config.ts:30`). With nothing set, the error message suggests live AWS as an option (`:40`).
- **The Claude Code start script has three live options:** `--aws`, `--region` and `--profile` (`adapters/claude-code/start.sh:34-37`).
- **The launcher prepares AWS access in every mode, offline included.** It points at the AWS configuration files (`bin/sec-tools-server.sh:53-54`) and searches for the `aws` command (`:66-84`). It also restores `HOME`, which its search for Node.js needs.
- **Offline shares code with live AWS.** The offline backend uses `tools/src/time-window.ts`, and three test files mix offline and live cases: `account.test.ts`, `time-window.test.ts` and `local-bundle.test.ts`. Every case in `window-cache.test.ts` tests the live backend.
- **More guides describe live AWS than the roadmap item names:** also `workflow/README.md:53` and `:66-70`, `docs/product/manual.html`, `docs/product/architecture.html`, and `adapters/claude-code/prompt-preamble.md:19`, from which `prompt.md` is generated.
- **The reference results use the offline backend only** (`evaluation/reference-results.ts`), so they can detect an accidental change to it. They store tool answers, not tool descriptions.

## User stories

- As a security lead, I want the tool to have no path into a cloud account, so that I can approve it without reviewing AWS permissions.
- As a maintainer, I want the live AWS code, dependencies and tests gone, so that later work does not have to convert, test and secure them.
- As an analyst with exported AWS logs, I want offline investigation to work exactly as before, so that I lose nothing I use.
- As someone who used live AWS, I want a clear message when I try it, so that I know it was removed and what to do instead.

## Acceptance criteria

### Code and dependencies

- AC-1: `tools/src/backends/aws-readonly.ts` does not exist, and neither `package.json` nor `package-lock.json` contains an `@aws-sdk` package.
- AC-2: IF any TypeScript or JavaScript source file in the repository imports an `@aws-sdk` package, statically or dynamically, THEN THE SYSTEM SHALL fail `npm test` and name the file.

### Asking for live AWS

- AC-3: IF the server starts with `SEC_BACKEND=aws`, in any letter case and whether or not `SEC_BUNDLE` is set, THEN THE SYSTEM SHALL exit with a non-zero status before it accepts a connection, and say on standard error that live AWS access was removed and that exported files still work with `SEC_BACKEND=local` and `SEC_BUNDLE`.
- AC-4: IF the server starts with no backend selected, THEN THE SYSTEM SHALL exit with an error that explains the offline settings and does not suggest live AWS.
- AC-5: IF `adapters/claude-code/start.sh` is given `--aws`, `--region` or `--profile`, THEN THE SYSTEM SHALL exit with a non-zero status without starting Claude Code. Its help text lists none of them.

### Launcher and settings

- AC-6: `bin/sec-tools-server.sh` does not read or set any `AWS_*` variable, does not look in `~/.aws`, and does not look for the `aws` command.
- AC-7: No file under `tools/src/` (outside tests), `bin/`, `adapters/` or `demo/` reads an `AWS_*` environment variable.

### Guides

- AC-8: `docs/IAM-POLICY.md`, `docs/iam-readonly-policy.json` and `docs/AUTHENTICATION.md` do not exist, and no file outside `.aidlc/` links to them or names them.
- AC-9: `README.md`, `docs/ARCHITECTURE.md` and `adapters/claude-code/README.md` describe offline use only: no instruction, setting, prerequisite or safety statement about connecting to AWS remains.
- AC-10: The same holds for `workflow/README.md`, `docs/product/manual.html`, the "Today" section of `docs/product/architecture.html`, `adapters/claude-code/prompt-preamble.md` and the `prompt.md` generated from it, the `package.json` description, and the comments and tool descriptions in `tools/src/`. Plans for future live connectors stay.
- AC-11: The safety text in `README.md` and `docs/ARCHITECTURE.md` says what now keeps the tool read-only: it reads local files, makes no network calls and takes no credentials. It no longer says that IAM enforces this.
- AC-12: Every relative link in the changed Markdown files, including links to a section, leads to something that exists.

### Unchanged behaviour

- AC-13: The stored reference results for both bundles still match, and no file under `evaluation/reference-results/` or `evidence/` changes.
- AC-14: Every offline test case in `account.test.ts`, `time-window.test.ts` and `local-bundle.test.ts` remains and passes. The only cases removed are those that test the live backend.
- AC-15: WHEN a host starts `bin/sec-tools-server.sh` with a minimal `PATH` and no `HOME`, THE SYSTEM SHALL still find a supported Node.js and start the offline server.
- AC-16: WHEN `adapters/claude-code/start.sh` runs with no options or with `--bundle DIR`, THE SYSTEM SHALL start Claude Code with the same bundle, tools and restrictions as before.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-2 |
| AC-2 | AC-3, AC-4 |
| AC-3 | AC-5, AC-6, AC-7, AC-15, AC-16 |
| AC-4 | AC-8, AC-9, AC-11, AC-12 |
| AC-5 | AC-13, AC-14 |
| "No code, setting or guide connects to AWS" | AC-7, AC-10 |

## Decisions

- **Remove all live AWS access; keep the samples, exported log support and the technique links** (`roadmap-item.md`, `## Decisions`).
- **The three guides and the backend file may be deleted** (`roadmap-item.md`, `## Decisions`). `window-cache.test.ts` goes too, because every case in it tests the live backend (`roadmap-item.md`, AC-5).
- **Until Stage 5 there is no live mode at all.** This is accepted (`roadmap-item.md`, `## Challenge`).
- **All guides that describe live AWS are corrected, not only the three the item names.** See entry 2 in `unattended-stops.md`.
- **The optional parts of the backend interface stay**, although no backend uses `coverage` after this change. See entry 3 in `unattended-stops.md`.

## Non-functional requirements

- **Security:** the change removes the only code that uses credentials or the network. It adds no access, permission or secret. The review phase must confirm that no path to AWS remains, because this is an access-control change. Tests and examples contain no credentials.
- **Compatibility:** existing offline setups keep working without a change to their settings. Live AWS setups stop working on purpose, with the message in AC-3 or AC-5. Tests run on Linux with Node 22 and on macOS.
- **Performance:** no target. Installing gets smaller.
- **Accessibility:** the two HTML pages keep their structure. Where the architecture diagram changes, its text alternative changes with it.

## Out of scope

- The AWS samples, exported AWS log support, technique links, and AWS wording that describes log content.
- The connector interface and the Elastic connector (Stage 5).
- How the server treats an unknown `SEC_BACKEND` value other than `aws`.
- The product plan, `docs/product/prd.md`. It records the starting point and already states this decision (FND-007, CON-002).
- The statement at `workflow/README.md:71` that flow logs are not read. The roadmap item `20261227-correct-tool-docs` corrects it next.

## Risks

- **Removing something offline mode also uses.** AC-13 to AC-16 are there to catch this, and tests check them.
- **A guide still describes live AWS after the change.** AC-8 to AC-10 name every file found; the tests search for the removed names and settings.

Nothing open.

## Spec delta

### ADDED evidence-access: Read exported files only

The tool server reads evidence only from a folder of exported files, selected with `SEC_BUNDLE` and optionally `SEC_BACKEND=local`. It has no live backend, makes no network calls and uses no credentials. `npm test` fails, naming the file, when a source file imports an `@aws-sdk` package.

### ADDED evidence-access: Refuse live AWS with an explanation

With `SEC_BACKEND=aws`, the server exits with an error before accepting a connection, even when a bundle is also set. The message says that live AWS access was removed and that exported files still work. The Claude Code start script rejects `--aws`, `--region` and `--profile`.

### ADDED evidence-access: Start from a reduced host environment

`bin/sec-tools-server.sh` finds a supported Node.js and starts the server when the host gives it a minimal `PATH` and no `HOME`. It reads no AWS configuration and does not look for the `aws` command.
