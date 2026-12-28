# Code complete: remove live AWS access

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `tools/src/backends/aws-readonly.ts` and `window-cache.test.ts` (deleted), `config.ts`, `index.ts`, `tools.ts`, `types.ts`, `package.json`, `package-lock.json`, three existing test files | AC-1, AC-3, AC-4, AC-10, AC-14 |
| T2 | `tools/src/__tests__/no-live-aws.test.ts` (new) | AC-1, AC-2 |
| T3 | `bin/sec-tools-server.sh`, `tools/src/__tests__/start-server.test.ts` (new) | AC-3, AC-4, AC-6, AC-15 |
| T4 | `adapters/claude-code/start.sh`, tests in the two new files | AC-5, AC-7, AC-16 |
| T5 | Three files in `docs/` (deleted), `README.md`, `docs/ARCHITECTURE.md`, `adapters/claude-code/README.md` | AC-8, AC-9, AC-11, AC-12 |
| T6 | `workflow/README.md`, `prompt-preamble.md`, `prompt.md` (regenerated), `manual.html`, `architecture.html` | AC-10 |
| T7 | `tools/src/__tests__/guides.test.ts` (new) | AC-8 to AC-12 |
| T8 | Checks below; a type error in a new test fixed | AC-13, AC-14 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`. No separate agent reviewed the tasks.

## What was checked

- **Build and tests:** `npm run build` and `npm test` pass on macOS with Node 24.15.0: 12 test files, 198 tests. `npm audit` reports no vulnerabilities.
- **Lock file:** 31 packages removed, none added, no version moved. Only `tslib` changed otherwise: it is now marked as an optional development package. This is what the design's trial found.
- **Reference results (AC-13):** they still match, and `evaluation/` and `evidence/` have no changes on this branch.
- **Removed test cases (AC-14):** the four live cases in `account.test.ts` and `time-window.test.ts`, "throws for aws without region" in `local-bundle.test.ts`, and all of `window-cache.test.ts`. Every offline case stays.
- **Start script (AC-16):** the three "as before" cases also pass against the old `start.sh`, so they describe its real behaviour.
- **Architecture page:** opened in Chrome at 1280 and 500 pixels wide. The diagram has no stray arrow or overlapping text. On the narrow page it scrolls sideways.
- **Guided tour:** `node demo/tour.mjs` starts and shows its first phase.

**Each new check was made to fail once,** and every breakage was undone:

| Breakage | Result |
|---|---|
| A file that imports an AWS package | Fails and names the file |
| An AWS package in `package.json`; the backend file restored | 2 tests fail |
| `aws` no longer refused, and suggested in the "no backend" message | 8 tests fail |
| The old launcher | Fails for the AWS wording and for the missing `HOME` |
| The launcher without its nvm search | The nvm case fails |
| The old `start.sh` | 6 tests fail |
| A changed argument to `claude` | The three "as before" cases fail |
| The old guides, descriptions and prompt | 16 tests fail, at least one for each guide |
| Three broken links | Fails and names all three |

The AWS check on `package-lock.json` was not broken separately. It is the same check as for `package.json`.

## Not checked yet

- **Linux with Node 22.** The tests ran on macOS only.
- **The Docker images.** They were not rebuilt.
- **A real Claude Code session.** `start.sh` was tested with a stand-in for `claude`.

## For the reviewer

- **The nvm test edits its copy of the launcher.** It removes the fixed system locations of Node.js, so that a Node.js installed on the machine cannot hide a failure. The launcher itself has no test switch.
- **The guide search knows only the listed wording.** A new description of live AWS in other words would pass.
- **Not changed, already there:** `bin/sec-tools-server.sh` expands `USER` with `eval` to find the home folder. The value comes from the host that starts the script.
- **Not changed, by plan:** `workflow/README.md` still says flow logs are not read. The roadmap item `20261227-correct-tool-docs` corrects it.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
