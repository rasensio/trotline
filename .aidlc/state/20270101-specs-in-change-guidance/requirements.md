# Requirements: name the specs in the guidance on changing a feature

Source: `roadmap-item.md`.

"The page" is `.aidlc/guidance/removing-a-feature.md`, which every phase reads on entry. "The specs" are the files in `.aidlc/specs/`, which say what the system does today. The "spec delta" is the section at the end of an item's `requirements.md` that lists its changes to the specs. They are applied when the item is finished.

## What happens today

Read in this branch at `cb85042`, which is also `main`:

- **Step 1 of the page does not name the specs.** Its list has guides, web pages, prompts, help text, error messages, tool descriptions, settings, scripts, package descriptions, tests, examples and the knowledge entries (`.aidlc/guidance/removing-a-feature.md:18-21`). Nothing else on the page names the specs or the spec delta.
- **The page already says when and how to read.** It is to be read while the requirements are written (lines 7-8), and step 2 says to read every listed file from start to end (line 39). A file that is added to the list is covered by both.
- **The miss happened as the item says.** In `20261227-bundle-manifest`, the review found three statements of the specs that the change made untrue and the spec delta did not cover (F15). The next pass found two more (F25).
- **The earlier item corrected three sentences, not one.** The roadmap item says that `20261229-spec-text-for-list-sources` was for one such sentence. Its own title and text say three. The problem is the same.
- **The page is full.** It has 50 lines and 448 words. `tools/src/__tests__/guidance.test.ts` allows 50 lines and 450 words. The same test expects the exact list of paths that the page names.

## User story

- As a maintainer, or an agent that writes requirements or reviews a change, I want the page to send me to the specs about the feature, so that the spec delta covers every requirement that the change makes untrue.

## Acceptance criteria

- AC-1: The list in step 1 of the page names `.aidlc/specs/`, and says there that each requirement the change makes untrue belongs in the spec delta.
- AC-2: `tools/src/__tests__/guidance.test.ts` checks both parts of AC-1 in the list of step 1 only, so that it fails when the line is removed, loses one of the parts, or moves to another step.

### Unchanged behaviour

- AC-3: The page still has at most 50 lines and 450 words, including its front matter, and the test keeps these two limits.
- AC-4: The page still gives every instruction that it gives today. Text that is shortened to make room keeps its meaning, and every phrase that `guidance.test.ts` checks today is still on the page and still checked.
- AC-5: The page keeps its file name, its `name`, its description and its entry in `.aidlc/guidance/index.yaml`.

AC-1 and AC-2 are those of the roadmap item. AC-3 to AC-5 protect what the page already does. AC-3 means that other text on the page has to become shorter (`unattended-stops.md`, entry 3).

## Texts that describe the page

The page asks for this list.

| File | What happens to it |
|---|---|
| `.aidlc/guidance/removing-a-feature.md` | Changes: AC-1, and shorter text elsewhere for AC-3. |
| `tools/src/__tests__/guidance.test.ts` | Changes: AC-2. Its list of paths also needs `.aidlc/specs/`. |
| `.aidlc/guidance/index.yaml` | Stays: it has only the file and the name. |
| `.aidlc/knowledge/modules/feature-removal-guidance.yaml` | Stays: it names the three steps and what the test checks, which remain true. |
| `.aidlc/knowledge/decisions/`: `guidance-change-in-same-steps.yaml`, `guidance-corrected-statement-in-step-one.yaml`, `guidance-index-entry-test.yaml`, `guidance-names-real-files.yaml`, `guidance-prompt-example-in-words.yaml`, `guidance-read-on-entry.yaml` | Stay: they record decisions that this change keeps. Read them again once the new text is written, because the shortening could touch the examples that two of them describe. |
| `.aidlc/specs/` | Stays: no spec describes the page. |
| `.aidlc/roadmap/backlog/20261229-name-for-change-guidance.md` | Stays: it renames the page and does not depend on its list. |
| `.aidlc/guidance/lessons.md`, finished instances and finished roadmap items | Stay: they record what was true at the time. |

## Risk

The new line may not be followed, as the roadmap item says itself. The test shows only that the line is there. Later reviews will show whether spec deltas still miss requirements.

## Non-functional requirements

- **Security:** no code that runs in the product, permission, credential or data handling changes. The page holds no secrets or account details.
- **Performance:** every phase reads the page, so its size limit stays (AC-3).
- **Accessibility and compatibility:** not affected.

## Out of scope

- Renaming the page, which is `20261229-name-for-change-guidance`.
- Checking the specs against the code automatically.
- Correcting any spec.
- The phase skills and rules that AIDLC manages.

No spec delta: the product behaves as before. Only guidance for the people and agents who build it changes.

Nothing open.
