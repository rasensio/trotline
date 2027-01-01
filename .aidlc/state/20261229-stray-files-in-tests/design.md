# Design: keep three tests from failing on a stray .DS_Store

Source: `requirements.md`. Only test code changes: three test files, one small shared file and its test.

## Overview

1. **One shared function leaves out the file `.DS_Store`** from a list of paths, and nothing else. (AC-1 to AC-4)
2. **The three tests that list a folder use it** on what they listed, before they compare. (AC-1, AC-2, AC-3)
3. **A new test checks the function** with lists of names, so no file is put into a real folder. (AC-4)

## Existing code this builds on

| Need | Existing code | Use |
|---|---|---|
| The list of report formats | `FILES` in `tools/src/__tests__/workflow-safeguards.test.ts` | gets the filter |
| The list of adapter files | "has one adapter, for Claude Code" in `tools/src/__tests__/generated-prompts.test.ts` | gets the filter |
| The list of reference results | `filesIn` in `evaluation/__tests__/reference-results.test.ts` | gets the filter |
| Shared test code | files without `.test` in `tools/src/__tests__/`, such as `imports.ts` | the new file goes beside them |
| Skipping a stray file | `keysAmong` in `current-tactics.test.ts` keeps only `.json` files | not used: it would hide other unexpected files (AC-4) |

## Components

### `tools/src/__tests__/stray-files.ts` (new)

```ts
/** The paths without the file that the file browser of macOS leaves in folders. Every other file stays, hidden ones too. */
export function withoutStrayFiles(paths: string[]): string[];
```

It compares the last part of each path (`basename` of `node:path`) with the exact text `.DS_Store`. So it works for a name alone and for a path in a subfolder. `a.DS_Store`, `.DS_Store.md` and `.ds_store` stay in the list. It reads no file and keeps the order.

### `tools/src/__tests__/stray-files.test.ts` (new)

| Test | Shows |
|---|---|
| `.DS_Store`, and `.DS_Store` in a subfolder | both are left out (AC-1, AC-2, AC-3) |
| `a.DS_Store`, `.DS_Store.md`, `.ds_store`, `.hidden`, `Thumbs.db`, `other-adapter/start.sh`, `demo-incident/dns_search/leftover.json` | all stay, in the same order (AC-4) |

### Changed tests

- `workflow-safeguards.test.ts`: `FILES` filters the names from `workflow/schemas/`. The test reads every file in `FILES`, so the filter belongs here and not only at the comparison. (AC-1)
- `generated-prompts.test.ts`: `files` is filtered where it is made. A `.DS_Store` alone then does not count as an adapter file in the check that there is at least one. (AC-2)
- `reference-results.test.ts`: `filesIn` filters the paths before it reads the files. Its other uses get the filter too: two compare a temporary folder, and one looks for local paths in the stored results. None of them is about `.DS_Store`. (AC-3)

What each test expects does not change.

## Data flow

`readdirSync` lists a folder → `withoutStrayFiles` removes `.DS_Store` → the test compares the rest as today. Nothing is stored.

## What was tried

On 2027-01-01, in a copy of this branch outside the repository, with the function and the three changes. In `generated-prompts.test.ts` the filter stood at the comparison, one step later than designed here.

| Files added | Result of the three test files |
|---|---|
| none | all 133 tests pass |
| `.DS_Store` in `workflow/schemas/`, `adapters/`, `adapters/claude-code/`, `evaluation/reference-results/` and its `demo-incident/` | all 133 tests pass |
| also `a.DS_Store` in `workflow/schemas/`, `adapters/` and `evaluation/reference-results/` | the three tests named in the requirements fail |
| also `.hidden` there instead | the same three fail |
| also `other.md` there instead | the same three fail |

Implementation repeats this in a copy, because the new test checks the function and not that each of the three tests uses it. Since the review, the test of the reference results checks that itself (decision 3).

## Decisions

1. **Skip one exact name.** Skipping all hidden files, or keeping only known endings, is as short. Both would hide files that the tests must report (AC-4).
2. **One shared function, not the same condition three times.** Three conditions would need no new file, but nothing could test them without putting files into the real folders, which the requirements rule out.
3. **For two of the tests, the trial with real files stays a manual check.** `workflow-safeguards.test.ts` and `generated-prompts.test.ts` list fixed folders of the repository, so an automatic check would have to copy the project and start them again inside a test. That is slow for a fault that only costs a maintainer a moment. The test of the reference results already compares a temporary folder, so it puts a `.DS_Store` there itself (changed in review, F2).

None is project-wide: no dependency or service is added, and one commit undoes them.

## Non-functional requirements

- **Security:** no product code changes, and no sign-in, secret, connection or infrastructure is involved. No security confirmation is needed.
- **Data safety:** no test writes to the three real folders.
- **Compatibility:** `basename` splits paths with the separator of the system, the same one that `readdirSync` uses. Names are compared as text, so macOS and Linux give the same result.
- **Performance:** one comparison for each listed file.
- **Accessibility:** no user interface.

## Risks

| Risk | What limits it |
|---|---|
| The filter is made wider later and hides a real file. | The test of the function lists names that must stay. |
| One of the three tests loses the filter. | It fails again on a Mac with the file, as today. It hides nothing. |

## Acceptance criteria

| Criterion | Where |
|---|---|
| AC-1 | `FILES` in `workflow-safeguards.test.ts` |
| AC-2 | `files` in `generated-prompts.test.ts` |
| AC-3 | `filesIn` in `reference-results.test.ts` |
| AC-4 | the exact comparison in `withoutStrayFiles`; its test; the trial with other files |

## Open decisions

Nothing open
