# Code complete: an investigation workflow without vendor wording

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `docs/workflow-safeguards.md` (new), `workflow-safeguards.test.ts` | AC-5, AC-7, AC-24 |
| T2 | `vendor-names.ts` (new), `vendor-names.test.ts`, `neutral-tools.test.ts` | AC-1 |
| T3 | `workflow/guidance/aws.md` (new), `guidance.ts` (new), `tools.ts`, `list-sources.ts`, `guidance-for-sources.test.ts`, two stored answers, `docs/ocsf-aws-mapping.md` | AC-13 to AC-17, AC-19, AC-21, AC-23, AC-26 |
| T4 | `compiled-server.ts`, `start-server.test.ts` | AC-22 |
| T5 | `workflow/system-prompt.md`, `coverage-prompt.test.ts` | AC-18 |
| T6 | the four report formats, `neutral-workflow.test.ts` | AC-1, AC-2, AC-4, AC-6, AC-20, AC-25 |
| T7 | `workflow/system-prompt.md`, `adapters/claude-code/prompt-preamble.md`, `neutral-workflow.test.ts` | AC-1, AC-3, AC-4, AC-6, AC-8, AC-15, AC-20, AC-24 |
| T8 | `workflow/system-prompt.md`, `workflow/schemas/triage-report.md`, `coverage-prompt.test.ts` | AC-9 to AC-12 |
| T9 | `workflow/README.md`, `README.md`, `docs/ARCHITECTURE.md`, `adapters/claude-code/README.md`, `docs/product/manual.html`, `AGENTS.md` | AC-21 |
| T10 | this file | AC-5, AC-6 |

Files without a folder are in `tools/src/` or `tools/src/__tests__/`. The generated `adapters/claude-code/prompt.md` was made again in T5 to T8. There is no new package.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

## The list of safeguards, compared with the old files (T10)

- **Every old text is in the old files.** A script that is not kept read the finished document and looked for the old words of each entry in `git show 0f959d2:<file>`. It found all 173. 148 entries have the same words now, and 25 have new ones.
- **No safeguard without an entry was found.** The old text that no entry covers was printed and read. It is the list of tools with their filters, introductions, the columns of tables and examples. A first pass had missed seven texts, such as "Read these signs before you conclude anything" and the measured words for a stakeholder. They were added before the workflow changed.
- **Each of the 25 pairs was compared.** One was weaker with the words of the design, and was corrected: see entry 11 in `unattended-stops.md`. The author made this comparison, so the review phase made it again. It found two more that were weaker, SG-008 and SG-082, and they were corrected too: see entry 17 and code-review F2.

## What to know when reviewing

- **Start with the entries marked `Words: changed`** in `docs/workflow-safeguards.md`. The old and the new words are side by side.
- **The approved list of vendor names is empty.** Every example has a neutral form.
- **The new rules have entries of their own**, `SG-174` to `SG-189`, marked `Words: new`. The review added them (code-review F3), so the counts above are of the older entries. `coverage-prompt.test.ts` also checks the words of the coverage report and the guidance.
- **Two stored answers were rewritten**, those of `list_sources`. A test compares a digest of each, without the guidance, with the answer stored before the change.
- **No phrase in an existing test of a safeguard changed.** `neutral-tools.test.ts` only lost the lists that moved to `vendor-names.ts`.
- **The longest answer of `list_sources` is 29,055 characters**, with 30 planted scopes in every source. The limit is 50,000.

## Differences from the design

- The rule about the primary source also names changes of users and roles: entry 11 in `unattended-stops.md`.
- Two more rules, SG-008 and SG-082, name changes of users and roles: entry 17.
- Phase 2 and Phase 3 have one more sentence each, SG-188 and SG-189: entry 18.
- `guidanceFor()` returns its result directly and not as a promise. It reads one small file, and the check of the modules that the server loads allows no `node:fs/promises`.
- The coverage report also says what to write for the comparison of the snapshot of resources: `cannot tell`.

## What was checked

On macOS with Node 24: the build passes, and so do all 2,619 tests in 72 files. They include the scores of both sample reports and the check that the server opens no connection.

## Not checked yet

- **A real Claude Code session with the new prompt.** The tests read the wording. They do not show that a model calls `list_sources` first, gives the coverage report or follows the guidance.
- **The Docker image.** A test reads the `Dockerfile`. The design asks the testing phase to build the image once and ask the server in it.
- **Linux with Node 22.**

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks, before the first task and after the last.

## Dead code

None found that was there before.
