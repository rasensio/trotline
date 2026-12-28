# Requirements: guidance for removing a feature

Source: `roadmap-item.md`.

A **guidance layer** is a Markdown file in `.aidlc/guidance/` that agents read while they work. An **on-demand** layer is read only when the work gives a reason to. The others are read at the start of every phase.

## What happens today

Read in this branch at `2a1d993`:

- **There is no guidance on removing a feature.** `.aidlc/guidance/removing-a-feature.md` does not exist, although `.aidlc/guidance/lessons.md` already names it as the fix for a lesson from `20261227-remove-live-aws`.
- **The list of files missed a source.** The requirements for `20261227-remove-live-aws` (AC-10) named the generated `adapters/claude-code/prompt.md` and one of its sources, `prompt-preamble.md`. They did not name `workflow/system-prompt.md`, which `adapters/claude-code/compose-prompt.sh` also copies into the prompt.
- **The word search passed anyway.** The prompt still told analysts to reconnect to an account, and the review found it by reading (`code-review.md.review.md` F3 of that instance). The search in `tools/src/__tests__/guides.test.ts:69-83` now covers that file and that wording. Other wording would still pass.
- **The earlier case was fixed by comparing with expected text.** `tools/src/__tests__/ci-workflow.test.ts:94-105` compares the CI settings with the full expected list.
- **On-demand layers are marked in the index.** `.aidlc/guidance/index.yaml` lists `mermaid-diagrams.md` with a `file`, a `name` and `on_demand: true`.

## User story

- As a maintainer, or an agent building a roadmap item, I want short guidance on removing a feature, so that I list every affected file at the start and find leftover instructions before the review.

## Acceptance criteria

- AC-1: `.aidlc/guidance/removing-a-feature.md` exists and says all of the following:
  - List the files that describe the feature, including the sources of generated files.
  - Read each listed file in full.
  - Compare with an expected or allowed list where one is possible. Otherwise, treat a word search as a safety net only.
- AC-2: `.aidlc/guidance/index.yaml` lists the file as an on-demand layer, with the same fields as the `mermaid-diagrams.md` entry. The other entries do not change.
- AC-3: `.aidlc/guidance/removing-a-feature.md` fits on one page: at most 50 lines and 450 words, including its front matter.
- AC-4: The front matter of `.aidlc/guidance/removing-a-feature.md` has a `name` and a `description`, and the description says to read the file when a feature is removed or renamed.

AC-1 and AC-3 together are AC-1 of the roadmap item, and AC-2 is its AC-2. AC-4 follows the existing layers. It addresses the item's main risk, a file that nobody reads.

## Non-functional requirements

- **Security:** no code, permission, credential or data handling changes. Examples in the guidance contain no secrets or account details.
- **Performance:** the file adds nothing to sessions that do not need it, because it is on-demand.
- **Accessibility and compatibility:** not affected.

## Out of scope

- Changing `tools/src/__tests__/guides.test.ts`. Tests for these criteria go in another file.
- A general test for network calls, which `20261227-offline-safety-and-scale` covers.
- The missing `lessons.md` entry in `.aidlc/guidance/index.yaml`. Earlier retrospectives left it for a person to add.
- The list of guidance layers in `CLAUDE.md`. The item does not ask for it, and phases find layers through the index.
- Removing or renaming any feature.

No spec delta: the product behaves as before. Only guidance for the people and agents who build it changes.

Nothing open.
