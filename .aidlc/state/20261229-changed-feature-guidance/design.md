# Design: extend the removal guidance to features that change

Source: `requirements.md`.

## Summary

Two files change: the page, `.aidlc/guidance/removing-a-feature.md`, and its test, `tools/src/__tests__/guidance.test.ts`. The product does not change.

## Existing files this builds on

| What exists | What happens to it |
|---|---|
| `.aidlc/guidance/removing-a-feature.md` | Extended. It already has the three steps that a changed feature needs: list the files, read them in full, choose the check. |
| `tools/src/__tests__/guidance.test.ts` | Extended. It already checks phrases, example paths, size, front matter and the index entry. |
| `.aidlc/guidance/index.yaml` | Unchanged. |
| `.aidlc/knowledge/modules/feature-removal-guidance.yaml`, `.aidlc/knowledge/decisions/guidance-names-real-files.yaml` and `guidance-index-entry-test.yaml` | Unchanged. Read against the new text below: all three remain true. |

## Components

### 1. The page (AC-1 to AC-7)

The full new text, 49 lines and 403 words as `wc` counts them:

```markdown
---
name: removing-a-feature
description: How to remove or change a feature without leaving outdated text about it behind. Read when a feature is removed, renamed, replaced, or changes what it covers.
---
# Removing or changing a feature

Read this when a feature is removed, renamed, replaced, or changes what it covers: while you write
the requirements, and again when you review the change.

A word search finds only the wording someone thought of. When live AWS access was removed, the
search passed while the agent's prompt still told people to reconnect to an account.

## 1. List the files first

In the requirements, list every file that describes the feature or tells someone to use it:

- guides, web pages and prompts
- help text, error messages and tool descriptions
- settings, scripts and package descriptions
- tests and examples

For each generated file, also list every source it is built from. Open the script that writes it to
find them. Example: `adapters/claude-code/compose-prompt.sh` builds `adapters/claude-code/prompt.md`
from several files. The list for live AWS named only one of them, and the leftover text was in
another, `workflow/system-prompt.md`.

A search for the feature's name is a good start for the list, but not the end of it. Also look for
files that describe the feature without naming it. When only some features change, check the text
they share with others: it may no longer be true for all of them.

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

- **Description, title and opening (AC-1).** The description and the opening name all four cases. The title becomes "Removing or changing a feature". The file name and the `name` field stay (AC-5).
- **Step 1, shared text (AC-3).** One sentence, added where the page already asks for files that describe the feature without naming it.
- **Step 1, the criterion (AC-2).** One short paragraph, with the `20261227-neutral-tools` case as its reason.
- **Step 2 (AC-4).** The sentence on what to look for now starts with text about how the feature worked before. The part about text that makes sense only if the feature exists stays.

Everything else is word for word as it was, including the five instructions in AC-7. One line and 47 words of the limit remain free (AC-6).

### 2. The test (AC-1 to AC-7)

| Criterion | Check |
|---|---|
| AC-1 | The existing front matter check expects the new ending of the description: "Read when a feature is removed, renamed, replaced, or changes what it covers." A new check expects "Read this when a feature is removed, renamed, replaced, or changes what it covers" in the first paragraph after the title. |
| AC-2 | The page contains "must cover what they say, not only the names in them". |
| AC-3 | The page contains "When only some features change, check the text they share with others". |
| AC-4 | Step 2 of the page contains "Look for text about how the feature worked before, and steps, choices or warnings that make sense only if it exists." |
| AC-5 | The existing checks of the file, the `name` and the index entry stay as they are. |
| AC-6 | The existing size check stays as it is. |
| AC-7 | The existing check of the five phrases stays as it is. |

The new phrases for AC-2 and AC-3 go in an `it.each` of their own, so that each test name carries its criterion. AC-4 names a place, so it has a test that reads step 2 only (changed in review, `code-review.md.review.md` F2). New and changed tests are tagged `20261229-changed-feature-guidance/AC-<n>`. An existing test that also covers a criterion here keeps its old tag and gets the new one beside it, as `aws-guardduty.test.ts` does. The `describe` title becomes "the guidance for removing or changing a feature". The list of example paths does not change, because the new text names no new path.

The test cannot show that the other index entries did not change (AC-5). The testing phase checks that once: `git diff main -- .aidlc/guidance/index.yaml` prints nothing.

**Tried in a copy outside the repository:** with the new page, all 13 tests pass. With the page as it is today, the five checks for AC-1 to AC-4 fail and the other eight pass.

## Interfaces and data flow

No change. A phase reads the index and skips on-demand layers. An agent whose work fits the description opens the page. No diagram is drawn, because no service, store, data flow or boundary changes.

## Decisions

1. **Add the new case to the existing steps, not in a section of its own.** A changed feature needs the same three steps, and a separate section could be read without them. *Rejected:* a section "When a feature changes", which would repeat the steps and use up the page.
2. **Tell the prompt example in words, without a path.** The prompt has since been corrected, so opening the file would not show the mistake. *Rejected:* naming the prompt file again. Decision `guidance-names-real-files` still holds: it is about examples of generated files and of checks, and those keep their paths.

Neither is project-wide, and there is no decision register to check against. Neither departs from the requirements or the roadmap item.

## Non-functional requirements

- **Security:** no code that runs in the product, credential, permission or data handling changes. The page holds no secrets or account details. Implementation needs no security confirmation.
- **Performance:** the page stays on-demand, so it adds nothing to other sessions.
- **Accessibility and compatibility:** not affected.

## Risks

| Risk | How it is handled |
|---|---|
| The page is still not read at the right moment | Accepted in the roadmap item. The description and the opening now name the two cases that were missed. |
| The checks are word for word, so a later rewording fails them | Accepted, as before. The comment in the test says what to do. |

Nothing open.
