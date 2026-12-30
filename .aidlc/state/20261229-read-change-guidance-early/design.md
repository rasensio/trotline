# Design: read the guidance on changing a feature at the start of each phase

Source: `requirements.md`. "The page" is `.aidlc/guidance/removing-a-feature.md`, and "the index" is `.aidlc/guidance/index.yaml`.

## Summary

One line leaves the index, so the always-read rule covers the page. The test of the index entry and one knowledge entry change to match. One knowledge entry is added, for decision 1 below. The product does not change.

## Existing files this builds on

| What exists | What happens to it |
|---|---|
| `.aidlc/resources/rules/always-read.md` | Unchanged. It already tells each phase to read every page in the index without `on_demand: true`. No new mechanism is needed. |
| `.aidlc/guidance/index.yaml` | Changed: one line removed. |
| `tools/src/__tests__/guidance.test.ts` | Changed: one of its tests, which already reads the index entry as text. |
| `.aidlc/knowledge/modules/feature-removal-guidance.yaml` | Changed: its description. |
| `.aidlc/guidance/removing-a-feature.md` | Unchanged (AC-4). |

## Components

### 1. The index (AC-1, AC-5)

The entry of the page becomes:

```yaml
  - file: removing-a-feature.md
    name: removing-a-feature
```

It keeps its place at the end. No other line changes.

### 2. The test (AC-2, AC-5)

The test "is in the index once, as an on-demand layer" becomes "is in the index once, as a layer that every phase reads". Its first part, which splits the index into entries, stays. The rest becomes:

```ts
// Without `on_demand`, the always-read rule covers the page.
expect(entriesFor(FILE)).toEqual([[`file: ${FILE}`, "name: removing-a-feature"]]);
expect(entriesFor("mermaid-diagrams.md")).toEqual([
  ["file: mermaid-diagrams.md", "name: mermaid-diagrams", "on_demand: true"],
]);
```

- Today the test expects both entries to have the same fields. That is no longer true, so each is compared with its own expected value. The helper `fields` is then unused and is removed.
- The test gets the tags `20261229-read-change-guidance-early/AC-1`, `/AC-2` and `/AC-5`. Its three old tags go, because the criteria behind them asked for the on-demand entry or kept it. The front matter test keeps its tags: the file name and `name` have not changed.

**Tried in a copy outside the repository:**

| Index | Result |
|---|---|
| As it is today, with `on_demand: true` | The changed test fails, 14 pass. |
| With the line removed | All 15 tests of the file pass, and `tsc` reports nothing. |
| `on_demand: false` on the page | The changed test fails. |
| The page listed twice | The changed test fails. |
| `mermaid-diagrams.md` without `on_demand` | The changed test fails. |

The full test suite was not run on the copy. Implementation runs it.

### 3. The knowledge entry (AC-3)

`aidlc knowledge update feature-removal-guidance` sets this description:

> Guidance layer .aidlc/guidance/removing-a-feature.md, which every phase reads on entry: list the files, read them in full, choose the check. Its wording, size, example paths and index entry are checked by tools/src/__tests__/guidance.test.ts.

No test covers AC-3. Implementation searches `.aidlc/knowledge/` for "on-demand", "on demand" and `on_demand`, and reads each entry about the page in full.

## Interfaces and data flow

No interface changes. An agent that enters a phase reads the index, as today, and now opens the page with the other always-read pages. No diagram is drawn, because no service, store, data flow or boundary changes.

## Decisions

1. **The page becomes always-read by removing `on_demand`.** The roadmap item asks for this. *Rejected:* a line in `AGENTS.md` that points to the page, because an agent would still have to decide to open it. Recorded as `guidance-read-on-entry`.
2. **The field is removed, not set to `false`.** The other always-read entries have no such field, and AC-1 asks for none.
3. **The test compares two entries, not the whole index.** This keeps to the earlier decision `guidance-index-entry-test`: a person or `aidlc update` may add pages. That the other entries do not change (AC-5) is checked once, in the diff.

None is project-wide, and there is no decision register or constitution to check against. None departs from the requirements or the roadmap item.

## Non-functional requirements

- **Cost:** the pages that every phase reads grow from 13,973 to 16,673 bytes.
- **Security:** no product code, credential, permission or data handling changes. Implementation needs no security confirmation.
- **Accessibility and compatibility:** not affected.

## Risks

| Risk | How it is handled |
|---|---|
| An agent reads the page and does not follow it | Accepted in the requirements. The review phase still checks the result. |
| `on_demand: true` comes back, for example when a tool rewrites the index | The changed test fails. |

Nothing open.
