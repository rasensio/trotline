# Design: name the knowledge entries in the guidance on changing a feature

Source: `requirements.md`.

## Summary

Two files change: the page, `.aidlc/guidance/removing-a-feature.md`, and its test, `tools/src/__tests__/guidance.test.ts`. One is added: a knowledge entry for decision 1 below, `.aidlc/knowledge/decisions/guidance-corrected-statement-in-step-one.yaml`. The product does not change.

## Existing files this builds on

| What exists | What happens to it |
|---|---|
| `.aidlc/guidance/removing-a-feature.md` | Extended. Step 1 already has the list of texts, and a paragraph on files that a search does not find. |
| `tools/src/__tests__/guidance.test.ts` | Extended. It already checks phrases, paths, size, front matter and the index entry, and reads step 2 on its own. |
| `.aidlc/guidance/index.yaml` | Unchanged. |
| `.aidlc/knowledge/modules/feature-removal-guidance.yaml` and the four `guidance-*` decisions that `requirements.md` names | Unchanged. Read against the new text below: all five remain true. |

## Components

### 1. The page (AC-1, AC-2, AC-4 to AC-7)

The full new text, 50 lines and 448 words as `wc` counts them:

```markdown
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

- guides, web pages and prompts
- help text, error messages and tool descriptions
- settings, scripts, package descriptions, tests and examples
- the knowledge entries in `.aidlc/knowledge/`

For each generated file, also list every source it is built from. Open the script that writes it to
find them. Example: `adapters/claude-code/compose-prompt.sh` builds `adapters/claude-code/prompt.md`
from several files. The list for live AWS named only one of them, and the leftover text was in
another, `workflow/system-prompt.md`.

A search for the feature's name is a good start for the list, but not the end of it. Also look for
files that describe the feature without naming it. When only some features change, check the text
they share with others: it may no longer be true for all of them. When a statement about a feature
is corrected, also after a review finding, look for every other file that repeats it.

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
```

What differs from today:

- **Step 1, the list (AC-1).** A line of its own names the knowledge entries. To make room, the lines on settings and on tests become one line. Nothing is dropped from the list.
- **Step 1, a corrected statement (AC-2).** One sentence, at the end of the paragraph on files that a search for the name does not find.
- **Description and opening (AC-4).** Both also name a corrected statement. The four cases they name today stay (AC-7).
- **Step 2.** Its two paragraphs become one, to save a line. The words are the same.

The page now has no free line and 2 free words (AC-5). The next addition has to shorten something first.

### 2. The test (AC-3 to AC-7)

| Criterion | Check |
|---|---|
| AC-1, AC-3 | New: a line of the list in step 1 contains "the knowledge entries in `.aidlc/knowledge/`". Only lines of step 1 that start with `- ` are read. |
| AC-2, AC-3 | New: step 1 contains "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it." |
| AC-4 | The front matter check expects the new end of the description. The check of the opening also expects "Read it also when a statement about a feature is corrected." |
| AC-5 | The size check keeps its limits. |
| AC-6 | The checks of the `name` and of the index entry stay as they are. |
| AC-7 | The checks of today's phrases stay as they are. |

- A small function, `step(number)`, returns the text of step 1 or 2. It takes the place of the expression that the test for step 2 has today. It ends at the next step heading, so it does not work for step 3, which no check needs.
- The list of paths that the page names gets `.aidlc/knowledge/` as its first entry. The existing check that each path exists covers it.
- New tests are tagged `20261229-knowledge-entries-in-guidance/AC-<n>`. An existing test that also covers a criterion here keeps its old tags and gets the new one beside them.

**Tried in a copy outside the repository:**

| Page | Result |
|---|---|
| The new page | All 15 tests pass, and `tsc` reports nothing. |
| The page as it is today | 5 fail: the two new tests, the description, the opening and the list of paths. 10 pass. |
| New page, list line removed, or moved to step 2 | The test for AC-1 fails, and so does the list of paths. |
| New page, entries named in a paragraph of step 1 and not in the list | The test for AC-1 fails. |
| New page, sentence of AC-2 removed, or moved to step 2 | The test for AC-2 fails. |

## Interfaces and data flow

No change. An agent whose work fits the description opens the page. No diagram is drawn, because no service, store, data flow or boundary changes.

## Decisions

1. **The sentence on a corrected statement goes in step 1.** Step 1 is where the files are listed, and a copy that is not listed is not read in step 2. *Rejected:* step 2, which starts from a finished list, and a section of its own, which decision `guidance-change-in-same-steps` already rejected for changed features.
2. **The knowledge entries get their own line in the list.** They were missed twice, and a line of their own is easier to see than one more item in a long line. *Rejected:* adding them to the line on tests and examples, which would have left the other lines alone.

Neither is project-wide, and there is no decision register to check against. Neither departs from the requirements or the roadmap item.

## Non-functional requirements

- **Security:** no code that runs in the product, credential, permission or data handling changes. The page holds no secrets or account details. Implementation needs no security confirmation.
- **Performance:** the page stays on-demand, so it adds nothing to other sessions.
- **Accessibility and compatibility:** not affected.

## Risks

| Risk | How it is handled |
|---|---|
| The page is still not read at the right moment | Accepted in the roadmap item. The description and the opening now name the case that was missed. |
| The checks are word for word, so a later rewording fails them | Accepted, as before. The comment in the test says what to do. |

Nothing open.
