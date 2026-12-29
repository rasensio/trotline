# Requirements: extend the removal guidance to features that change

Source: `roadmap-item.md`.

"The page" is `.aidlc/guidance/removing-a-feature.md`. It is an **on-demand** guidance layer: agents read it only when the work gives a reason to.

## What happens today

Read in this branch at `120addb`:

- **The page covers only removing and renaming.** Its description (`.aidlc/guidance/removing-a-feature.md:3`) and its opening (lines 7-8) name those two cases. Step 2 (lines 32-33) asks for text that makes sense "only if the feature still exists", which does not fit a feature that stays and works differently.
- **It does not say what a criterion for the listed files must allow**, and it does not mention text that several features share.
- **A replaced check left old text in the manual.** The fifth review pass of `20261227-typed-scopes` found it (`retrospective.md:12` of that instance). Line 94 there notes that the page does not mention replacing a feature.
- **A criterion kept the agent's prompt wrong.** AC-20 of `20261227-neutral-tools` allowed new names in the prompt and no other change of wording. The prompt went on describing `evidence_search` as a search of CloudTrail events, although it now covers seven classes of event (`code-review.md.review.md` F6). AC-28 replaced that criterion.
- **A shared sentence stopped being true for two tools.** The text that `scopes.found` ignores filters was corrected in the tool descriptions first (F19), and in `docs/ARCHITECTURE.md` and the spec one review pass later (F25, F26).
- **The page has 45 lines and 325 words.** `tools/src/__tests__/guidance.test.ts` allows 50 lines and 450 words. It also checks five instructions, the description, the example paths and the index entry.

## User story

- As a maintainer, or an agent building a roadmap item, I want the page to cover features that are replaced or change what they cover, so that the requirements list every text that describes the feature and let its meaning be corrected.

## Acceptance criteria

- AC-1: The description in the front matter of the page, and its opening paragraph, both say to read it when a feature is removed, renamed, replaced, or changes what it covers.
- AC-2: The page says that a criterion for the affected texts covers what they say, not only the names in them.
- AC-3: The page says to check text that several features share when only some of them change.
- AC-4: Step 2 of the page says to look for text that describes how the feature worked before, as well as text that makes sense only if the feature still exists.

### Unchanged behaviour

- AC-5: The page keeps its file name, its `name` and its entry in `.aidlc/guidance/index.yaml`, and no other entry of the index changes.
- AC-6: The page still has at most 50 lines and 450 words, including its front matter.
- AC-7: The page still gives its existing instructions: list every file that describes the feature, list the sources of generated files, read every listed file in full, compare with an expected or allowed list where possible, and otherwise treat a word search as a safety net only.

`tools/src/__tests__/guidance.test.ts` checks these criteria and passes.

AC-1 to AC-3 are those of the roadmap item. AC-5 and AC-6, with the sentence on the test, are its AC-4. AC-4 here applies the item's aim to the one instruction that fits only a removed feature. AC-7 protects what the page already says.

## Texts that describe the page

The page asks for this list, and this change is of the kind it will cover.

| File | What happens to it |
|---|---|
| `.aidlc/guidance/removing-a-feature.md` | Changes: AC-1 to AC-4. |
| `tools/src/__tests__/guidance.test.ts` | Changes: it expects the old description word for word, and needs checks for the new instructions. |
| `.aidlc/guidance/index.yaml` | Stays: it has only the file, the name and the on-demand mark. |
| `.aidlc/knowledge/modules/feature-removal-guidance.yaml` and the two decisions `guidance-names-real-files.yaml` and `guidance-index-entry-test.yaml` | Stay: they describe the steps, the examples and the tests, which remain true. Check again once the new text is written. |
| `.aidlc/guidance/lessons.md`, finished instances and finished roadmap items | Stay: they record what was true at the time. |

## Non-functional requirements

- **Security:** no code that runs in the product, permission, credential or data handling changes. The page holds no secrets or account details.
- **Performance:** the page stays on-demand, so it adds nothing to other sessions.
- **Accessibility and compatibility:** not affected.

## Out of scope

- Correcting any guide, prompt or tool description.
- A general test that a document is true.
- Making agents open the page at the right moment by any means other than its description and opening. The item names this as the main risk and accepts it.

No spec delta: the product behaves as before. Only guidance for the people and agents who build it changes.

Nothing open.
