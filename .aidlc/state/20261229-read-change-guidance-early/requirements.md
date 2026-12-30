# Requirements: read the guidance on changing a feature at the start of each phase

Source: `roadmap-item.md`.

"The page" is `.aidlc/guidance/removing-a-feature.md`. It says how to change or remove a feature without leaving outdated text behind. The **index** is `.aidlc/guidance/index.yaml`, which lists the guidance pages. An agent that enters a phase reads every page in the index, except those marked `on_demand: true`. It opens those only when the work gives a reason to.

## What happens today

Read in this branch at `e36d65a`:

- **The page is marked on-demand** (`.aidlc/guidance/index.yaml:14-16`). The rule that skips such pages is in `.aidlc/resources/rules/always-read.md`. The skill of every phase refers to that rule.
- **The test expects the mark.** `tools/src/__tests__/guidance.test.ts`, "is in the index once, as an on-demand layer", expects exactly `file`, `name` and `on_demand: true`. It also expects the same fields as the entry of `mermaid-diagrams.md`, which is on-demand too.
- **One knowledge entry calls the page on-demand:** `.aidlc/knowledge/modules/feature-removal-guidance.yaml`. A search of `.aidlc/knowledge/` for "on-demand" and "always-read" finds no other.
- **The page was not used where it was needed.** The requirements of `20261227-attack-catalog` name four documents in AC-21 and do not mention the page. The review phase found the texts that were missed (F8 in its `code-review.md.review.md`, and entry 13 in its `unattended-stops.md`).
- **Only the three items that wrote the page name it** in a `requirements.md` or `design.md`. This does not prove that no other agent read it.
- **The page has 2,700 bytes.** The four pages that every phase reads today have 13,973 bytes together.

## User story

- As a maintainer, I want agents to read the page when they enter a phase, so that they list every text about a changed feature at the start, and not only when a reviewer finds one that was missed.

## Acceptance criteria

- AC-1: The entry of the page in `.aidlc/guidance/index.yaml` has no `on_demand` field, so the always-read rule covers it.
- AC-2: `tools/src/__tests__/guidance.test.ts` expects the entry without `on_demand`, and fails when `on_demand: true` is put back. The name of the test no longer calls the page on-demand.
- AC-3: No entry in `.aidlc/knowledge/` calls the page on-demand, and `feature-removal-guidance.yaml` says that every phase reads it on entry.

### Unchanged behaviour

- AC-4: The page itself does not change.
- AC-5: The page is still in the index exactly once, with the same file and name, and the other entries do not change. `mermaid-diagrams.md` stays on-demand.

AC-1 to AC-3 are those of the roadmap item. AC-4 is its "Out of scope", and AC-5 protects the rest of the index.

This change replaces one earlier decision: `20261228-feature-removal-guidance` AC-2 asked for an on-demand entry, and `20261229-changed-feature-guidance` AC-5 and `20261229-knowledge-entries-in-guidance` AC-6 kept it. Those documents stay as they are, because they record what was true then.

## Texts that describe when the page is read

The page asks for this list.

| File | What happens to it |
|---|---|
| `.aidlc/guidance/index.yaml` | Changes: AC-1. |
| `tools/src/__tests__/guidance.test.ts` | Changes: AC-2. |
| `.aidlc/knowledge/modules/feature-removal-guidance.yaml` | Changes: AC-3. |
| `.aidlc/knowledge/decisions/guidance-*.yaml` about the page, and `.aidlc/knowledge/relationships/` | Stay: none says when the page is read. |
| `.aidlc/guidance/removing-a-feature.md` | Stays: AC-4. Its "Read this when a feature is removed…" still says when its steps apply. |
| `.aidlc/resources/rules/always-read.md` and the phase skills | Stay: they point to the index and do not name the page. `aidlc update` overwrites them. |
| `CLAUDE.md`, "Guidance Layers" | Stays: it does not list the page today, and the rule goes by the index. |
| `.aidlc/guidance/lessons.md`, finished instances and finished roadmap items | Stay: they record what was true at the time. |

## Non-functional requirements

- **Cost:** each phase reads 2,700 bytes more, also when no feature changes. The roadmap item accepts this.
- **Security:** no product code, permission, credential or data handling changes.
- **Accessibility and compatibility:** not affected.

## Out of scope

- Changing what the page says.
- A test that finds outdated text.
- A pointer to the page in `AGENTS.md` or `CLAUDE.md`.

## Risk

- **Reading the page does not mean following it.** `20261229-knowledge-entries-in-guidance` had the page in hand and still missed a copy. This change makes sure only that the rule tells agents to read it. The review phase still checks the result.

No spec delta: the product behaves as before. Only guidance for the people and agents who build it changes.

Nothing open.
