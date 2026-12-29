# Requirements: name the knowledge entries in the guidance on changing a feature

Source: `roadmap-item.md`.

"The page" is `.aidlc/guidance/removing-a-feature.md`. It is an **on-demand** guidance layer: agents read it only when the work gives a reason to. "Knowledge entries" are the short descriptions of parts and decisions in `.aidlc/knowledge/`.

## What happens today

Read in this branch at `aebe743`:

- **Step 1 of the page does not name the knowledge entries.** Its list has guides, web pages, prompts, help text, error messages, tool descriptions, settings, scripts, package descriptions, tests and examples (`.aidlc/guidance/removing-a-feature.md:17-20`).
- **The page does not mention a corrected statement.** Its description (line 3) and its opening (lines 7-8) name only a feature that is removed, renamed, replaced, or changes what it covers.
- **An entry kept the old number of tools.** `20261227-evidence-honesty` added a tool, and `.aidlc/knowledge/modules/reference-results.yaml` still said eight (`code-review.md.review.md` F12 of that instance, fixed in `877e79a`).
- **An entry kept a claim that was corrected elsewhere.** In `20261229-no-short-test-limits`, commit `1e1868a` corrected in `AGENTS.md` what a new check can find. `.aidlc/knowledge/modules/test-time-limits-check.yaml` kept the wider claim until the second review pass (F8 there, fixed in `899b71c`). No feature had changed: a review finding (F2) had corrected the statement.
- **The page has 49 lines and 403 words.** `tools/src/__tests__/guidance.test.ts` allows 50 lines and 450 words. It also expects the exact end of the description, and the exact list of paths that the page names.

## User story

- As a maintainer, or an agent building a roadmap item, I want the page to send me to the knowledge entries when I change a feature or correct a statement about one, so that no entry keeps telling the next reader something that is no longer true.

## Acceptance criteria

- AC-1: The list in step 1 of the page names the entries in `.aidlc/knowledge/`.
- AC-2: The page says to look for other copies of a statement when it is corrected, also when a review finding is the reason.
- AC-3: `tools/src/__tests__/guidance.test.ts` checks the instructions of AC-1 and AC-2, each only in the text of the step it belongs to, so that the test fails when the instruction is removed or moved to another step.
- AC-4: The description in the front matter of the page, and its opening paragraph, both say to read it also when a statement about a feature is corrected.

### Unchanged behaviour

- AC-5: The page still has at most 50 lines and 450 words, including its front matter, and the test keeps these two limits.
- AC-6: The page keeps its file name, its `name` and its entry in `.aidlc/guidance/index.yaml`.
- AC-7: The page still gives every instruction that `guidance.test.ts` checks today, and its description and opening still name a feature that is removed, renamed, replaced, or changes what it covers.

AC-1 to AC-3 are those of the roadmap item; AC-5 is the part of its AC-3 on length. AC-4 is added: the item wants someone who corrects a statement to be told, and an on-demand page tells only those who have a reason to open it (`unattended-stops.md`, entry 2). AC-6 and AC-7 protect what the page already does.

## Texts that describe the page

The page asks for this list.

| File | What happens to it |
|---|---|
| `.aidlc/guidance/removing-a-feature.md` | Changes: AC-1, AC-2, AC-4. |
| `tools/src/__tests__/guidance.test.ts` | Changes: AC-3. It also expects the old end of the description, and a list of paths without `.aidlc/knowledge/`. |
| `.aidlc/guidance/index.yaml` | Stays: it has only the file, the name and the on-demand mark. |
| `.aidlc/knowledge/modules/feature-removal-guidance.yaml` | Stays: it names the three steps and what the test checks, which remain true. |
| `.aidlc/knowledge/decisions/`: `guidance-change-in-same-steps.yaml`, `guidance-index-entry-test.yaml`, `guidance-names-real-files.yaml`, `guidance-prompt-example-in-words.yaml` | Stay: they record decisions that this change keeps. Read them again once the new text is written. |
| `.aidlc/guidance/lessons.md`, finished instances and finished roadmap items | Stay: they record what was true at the time. |

## Non-functional requirements

- **Security:** no code that runs in the product, permission, credential or data handling changes. The page holds no secrets or account details.
- **Performance:** the page stays on-demand, so it adds nothing to other sessions.
- **Accessibility and compatibility:** not affected.

## Out of scope

- Correcting any knowledge entry.
- A test that a knowledge entry is true.
- Making agents open the page by any means other than its description and opening.

No spec delta: the product behaves as before. Only guidance for the people and agents who build it changes.

Nothing open.
