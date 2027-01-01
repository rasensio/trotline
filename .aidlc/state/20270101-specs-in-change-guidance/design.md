# Design: name the specs in the guidance on changing a feature

Source: `requirements.md`.

## Summary

Two files change: the page, `.aidlc/guidance/removing-a-feature.md`, and its test, `tools/src/__tests__/guidance.test.ts`. This phase adds one knowledge entry for decision 1 below, `.aidlc/knowledge/decisions/guidance-specs-in-step-one.yaml`. The product does not change.

## Existing files this builds on

| What exists | What happens to it |
|---|---|
| `.aidlc/guidance/removing-a-feature.md` | Extended. Step 1 already has the list of texts to check. |
| `tools/src/__tests__/guidance.test.ts` | Extended. `step(1)` already returns the text of step 1, and the test for the knowledge entries already reads only its list. |
| `.aidlc/guidance/index.yaml` | Unchanged. |
| `.aidlc/knowledge/modules/feature-removal-guidance.yaml` and the six `guidance-*` decisions that `requirements.md` names | Unchanged. Read against the new text below: all seven remain true. |

## Components

### 1. The page (AC-1, AC-3, AC-4, AC-5)

The full new text, 50 lines and 448 words as `wc` counts them:

````markdown
---
name: removing-a-feature
description: How to remove or change a feature without leaving outdated text about it behind. Read when a feature is removed, renamed, replaced, or changes what it covers, or when a statement about a feature is corrected.
---
# Removing or changing a feature

Read this when a feature is removed, renamed, replaced, or changes what it covers: while you write
the requirements, and again when you review the change. Read it also when a statement about a
feature is corrected.

A word search finds only the wording someone thought of. When live AWS access was removed, the
search passed while the agent's prompt still told people to reconnect to an account.

## 1. List the files first

In the requirements, list every file that describes the feature or tells someone to use it:

- guides, web pages, prompts, help text, error messages and tool descriptions
- settings, scripts, package descriptions, tests and examples
- the knowledge entries in `.aidlc/knowledge/`
- the specs in `.aidlc/specs/`: each requirement the change makes untrue belongs in the spec delta

For each generated file, also list every source it is built from. Open the script that writes it to
find them. Example: `adapters/claude-code/compose-prompt.sh` builds `adapters/claude-code/prompt.md`
from several files. The list for live AWS missed the one with the leftover text,
`workflow/system-prompt.md`.

A search for the feature's name only starts the list. Also look for files that describe the feature
without naming it. When only some features change, check the text they share with others: it may no
longer be true for all of them. When a statement about a feature is corrected, also after a review
finding, look for every other file that repeats it.

The criterion for these files must cover what they say, not only the names in them. When a search
grew from one log to several, its criterion allowed only new names, so the prompt stayed wrong.

## 2. Read each file in full

Read every listed file from start to end, not only the lines a search found. Look for text about
how the feature worked before, and steps, choices or warnings that make sense only if it exists.
Correct the sources, then generate the generated files again and read the result.

## 3. Choose the check

- **Compare with an expected or allowed list where one is possible**, such as for settings, commands
  or packages. This also catches what nobody thought of. Example:
  `tools/src/__tests__/ci-workflow.test.ts`.
- **Otherwise, treat a word search as a safety net only.** It can stop known wording from coming
  back, but a pass does not show that nothing is left. Example: `tools/src/__tests__/guides.test.ts`.

A passing word search never replaces step 2.
````

What differs from today, all of it in step 1:

| Change | Lines | Words |
|---|---|---|
| New list line for the specs and the spec delta (AC-1) | +1 | +16 |
| The list lines "guides, web pages and prompts" and "help text, error messages and tool descriptions" become one. Every item stays. | -1 | -2 |
| "is a good start for the list, but not the end of it" becomes "only starts the list". The instruction that follows it stays word for word. | 0 | -9 |
| The example of live AWS: "named only one of them, and the leftover text was in another, `workflow/system-prompt.md`" becomes "missed the one with the leftover text, `workflow/system-prompt.md`". | 0 | -5 |

No instruction is lost (AC-4). The front matter, the opening and steps 2 and 3 are as they were (AC-5). Some lines only break at another place.

The page again has no free line and 2 free words, so the next addition has to shorten something first.

### 2. The test (AC-2 to AC-5)

| Criterion | Check |
|---|---|
| AC-1, AC-2 | New, beside the test for the knowledge entries: one line of the list in step 1 contains "the specs in `.aidlc/specs/`: each requirement the change makes untrue belongs in the spec delta". Only lines of step 1 that start with `- ` are read. |
| AC-1 | The list of paths that the page names gets `.aidlc/specs/` as its second entry. The existing check that each path exists covers it. |
| AC-3 | The size check keeps its limits. |
| AC-4 | The checks of today's phrases stay as they are. |
| AC-5 | The checks of the `name`, the "Read when" sentence of the description and the index entry stay as they are. No test reads the first sentence of the description; the diff shows that it is unchanged. |

The new test is tagged `20270101-specs-in-change-guidance/AC-<n>`. An existing test that also covers a criterion here keeps its tags and gets the new one beside them.

**Tried in a copy outside the repository**, with the new test and the changed list of paths:

| Page | Result |
|---|---|
| The new page | All 17 tests of the file pass. |
| The page as it is today | 2 fail: the new test and the list of paths. |
| New page, line removed | The new test fails, and so does the list of paths. |
| New page, line without `.aidlc/specs/` | The new test fails, and so does the list of paths. |
| New page, line without the part on the spec delta | The new test fails, and nothing else does. |
| New page, line moved to step 2 | The new test fails. |
| New page, same words in a paragraph of step 1 and not in the list | The new test fails. |

Only this test file was run, not the whole suite. `tsc` reported nothing about it. It did report errors in `catalog/sigma-files.ts`, because the installed packages that were copied for the trial lack `yaml`. This worktree has no `node_modules`, so implementation starts with `npm ci`.

## Interfaces and data flow

No change. Every phase reads the page on entry, as today. No diagram is drawn, because no service, store, data flow or boundary changes.

## Decisions

1. **The list line itself says what belongs in the spec delta.** Whoever lists the specs reads in the same line what to do with them. Recorded as `guidance-specs-in-step-one`. *Rejected:* a separate sentence further down, which needs more room on a full page and can be missed by someone who reads only the list.
2. **Room comes from joining two list lines and shortening two explanations.** No instruction is touched. *Rejected:* removing the last line of the page, "A passing word search never replaces step 2", which is an instruction (AC-4), and raising the limits, which AC-3 rules out.

Neither is project-wide. The decision register has one entry, on reading YAML, which this does not touch. Neither departs from the requirements or the roadmap item.

## Non-functional requirements

- **Security:** no code that runs in the product, credential, permission or data handling changes. The page holds no secrets or account details. Implementation needs no security confirmation.
- **Performance:** the page stays within its limits, and has as many words as before.
- **Accessibility and compatibility:** not affected.

## Risks

| Risk | How it is handled |
|---|---|
| The new line is not followed | Accepted in the roadmap item. The line stands where the files are listed, while the requirements are written. |
| The check is word for word, so a later rewording fails it | Accepted, as for the other phrases. The comment in the test says what to do. |

Nothing open.
