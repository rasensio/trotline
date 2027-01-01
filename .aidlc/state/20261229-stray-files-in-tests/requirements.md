# Requirements: keep three tests from failing on a stray .DS_Store

Source: `roadmap-item.md`.

The Mac file browser can leave a hidden file, `.DS_Store`, in a folder that somebody opens. Three tests list a folder and fail when they find it, although nothing is wrong. They will skip this one file name, and still report everything else.

## What happens today

Read in this branch at `0d43caa`, the same as `main`. The full test suite was also run in a copy of it: all 4027 tests pass without the file. With an empty `.DS_Store` in `workflow/schemas/`, `adapters/` and `evaluation/reference-results/`, exactly three fail:

| Test | Where it lists the folder | Why it fails |
|---|---|---|
| `tools/src/__tests__/workflow-safeguards.test.ts`, "has a kind, both places and the words of each safeguard, and each is in its section" | `:24`, compared at `:117` | The list of files with rules has one more file than the document names |
| `tools/src/__tests__/generated-prompts.test.ts`, "has one adapter, for Claude Code" | `:129-133` | `.DS_Store` is not under `claude-code/` |
| `evaluation/__tests__/reference-results.test.ts`, "writes the same files again and removes leftover ones" | `filesIn`, `:282-289`, compared at `:414` | The stored results have one more file than the new ones |

- The third test lists subfolders too. It also fails with the file in `evaluation/reference-results/demo-incident/`. The second passes with the file in `adapters/claude-code/`.
- Git ignores `.DS_Store` (`.gitignore`), so `git status` does not show the cause.

## User stories

- As a maintainer who works on a Mac, I want the tests to skip the file that the file browser leaves, so that a failing test means that something is wrong.
- As a maintainer, I want these tests to keep reporting any other new file, so that a second adapter or a leftover result is still noticed.

## Acceptance criteria

- AC-1: WHILE `workflow/schemas/` holds a `.DS_Store`, THE SYSTEM SHALL pass every test in `tools/src/__tests__/workflow-safeguards.test.ts`.
- AC-2: WHILE `adapters/` holds a `.DS_Store`, THE SYSTEM SHALL pass every test in `tools/src/__tests__/generated-prompts.test.ts`.
- AC-3: WHILE `evaluation/reference-results/` or a folder inside it holds a `.DS_Store`, THE SYSTEM SHALL pass every test in `evaluation/__tests__/reference-results.test.ts`.

### Unchanged behaviour

- AC-4: IF one of these folders holds another unexpected file, THEN THE SYSTEM SHALL fail the test that lists it, as today. This covers a new file in `workflow/schemas/`, a second adapter, and a leftover result. It also covers other hidden files, and names that only contain `.DS_Store`, such as `a.DS_Store`: only the exact name is skipped.

## Non-functional requirements

- **Security:** nothing changes in the product. Only test files change, and no check is removed.
- **Data safety:** no test creates or deletes a file in the three real folders, because other tests read them at the same time and a stopped run would leave the file behind.
- **Compatibility:** the tests give the same result on macOS and on Linux, where CI runs.

## Out of scope

- Other tests that list folders. All of them pass with the file in these three folders.
- Other files that a system can leave, such as `Thumbs.db`. The item names only `.DS_Store`.
- The code that compares and updates the reference results. It already looks only at `.json` files (`evaluation/reference-results.ts:113`).

No `## Spec delta` section: the change alters tests only, not what the system does.

## Open decisions

Nothing open
