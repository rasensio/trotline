# Code complete: correct the flow-log statement in the workflow guide

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `workflow/README.md` (one list item), `tools/src/__tests__/guides.test.ts` (one new group of tests) | AC-1, AC-2 |

The workflow guide now says that `network_search` reads flow logs from `flow-logs.jsonl` when the bundle includes it, and that an empty result is a visibility gap, not proof that nothing happened. The text is the one in `design.md`.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`. No separate agent reviewed the task.

## What was checked

- **Build and tests:** `npm run build` and `npm test` pass on macOS with Node 24.15.0: 12 test files, 202 tests.
- **Before the correction,** the AC-1 case for `workflow/README.md` and the AC-2 case failed on the old text. The AC-1 case for `docs/ARCHITECTURE.md` passed, because that guide was already correct.

**Each new check was also made to fail afterwards,** and every breakage was undone:

| Breakage | Result |
|---|---|
| "Flow logs cannot be searched." added to `docs/ARCHITECTURE.md` | AC-2 fails |
| "The tools do not read flow logs." added to `docs/product/manual.html` | AC-2 fails |
| "VPC Flow Logs are never read." added to `workflow/system-prompt.md` | AC-2 fails |
| "when the bundle includes it" changed to "always" in `docs/ARCHITECTURE.md` | AC-1 fails for that guide |

## Not checked yet

- **Linux with Node 22.** The tests ran on macOS only.

## For the reviewer

- **The AC-2 test knows only some wordings:** "not", "never", "cannot" or "n't", followed within a few words by "read" or "search". The same error in other words, such as "flow logs are ignored", would pass. `design.md` accepts this risk.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
