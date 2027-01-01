# Design: give the guidance on changing a feature a name that fits

Source: `requirements.md`. "The page" is the guidance on changing or removing a feature, and "the index" is `.aidlc/guidance/index.yaml`. The **old name** is `removing-a-feature`; the **new name** is `changing-or-removing-a-feature`.

## Summary

The page is renamed with `git mv`, and its `name`, its index entry, the test and seven knowledge entries get the new name. One new test fails when the old name comes back. The product does not change.

## Existing files this builds on

| What exists | What happens to it |
|---|---|
| `.aidlc/guidance/removing-a-feature.md` | Renamed. Only line 2, `name`, changes. |
| `.aidlc/guidance/index.yaml` | Two lines change: `file` and `name` of the last entry. |
| `tools/src/__tests__/guidance.test.ts` | The old name is replaced in its four places, and one test is added. |
| `.aidlc/knowledge/`: one module and six decisions | The old name is replaced. IDs and names stay. |
| `.aidlc/resources/rules/always-read.md` | Unchanged. It sends agents to the index, so they find the page under its new name. |

A search of the source confirmed that these are the only files in use with the old name, apart from the roadmap item of `20270101-specs-in-change-guidance`, which stays (`requirements.md`, "Files that have the name").

## Components

### 1. The page and the index (AC-2, AC-4, AC-5)

The page moves to `.aidlc/guidance/changing-or-removing-a-feature.md`, and line 2 becomes `name: changing-or-removing-a-feature`. The index entry keeps its place at the end and has no `on_demand`:

```yaml
  - file: changing-or-removing-a-feature.md
    name: changing-or-removing-a-feature
```

### 2. The test (AC-2, AC-3, AC-5)

The constant `FILE`, the two expected index entries and the expected front matter get the new name. This test is added, and `readdirSync` is imported for it:

```ts
it("has its old name nowhere in use (20261229-name-for-change-guidance/AC-2, 20261229-name-for-change-guidance/AC-3)", () => {
  const oldName = /(?<!changing-or-)removing-a-feature/;
  const knowledge = join(ROOT, ".aidlc/knowledge");
  const entries = readdirSync(knowledge, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".yaml"));
  expect(entries).toContain(join("modules", "feature-removal-guidance.yaml"));
  expect(entries.filter((file) => oldName.test(readFileSync(join(knowledge, file), "utf8")))).toEqual([]);
  expect(read("index.yaml")).not.toMatch(oldName);
  expect(existsSync(join(ROOT, ".aidlc/guidance/removing-a-feature.md"))).toBe(false);
});
```

- The new name contains the old one, so the pattern leaves out matches that follow `changing-or-`.
- The line with `toContain` makes the test fail if the folder is moved and the search finds nothing for that reason.
- Tags: the front matter test also gets `20261229-name-for-change-guidance/AC-2` and `/AC-3`. The two index tests also get `/AC-2`, `/AC-3` and `/AC-5`. Existing tags stay.

**Tried in a copy outside the repository,** with only this test file run:

| State | Result |
|---|---|
| Everything renamed | All 17 tests pass. |
| Only the file renamed | 4 tests fail. |
| Old name in the front matter | 1 test fails. |
| Old name in the index entry | 3 tests fail. |
| An old index entry beside the new one | The new test fails. |
| An old copy of the page beside the new one | The new test fails. |
| One knowledge entry with the old name | The new test fails. |

The full test suite was not run on the copy. `tsc` reported errors only in `catalog/sigma-files.ts`, because the packages borrowed for the copy do not include `yaml`. Implementation installs the packages and runs the build and all tests.

### 3. The knowledge entries (AC-3)

The old name is replaced in the YAML files themselves: in each description, and in `source` of `feature-removal-guidance`. `aidlc knowledge update` has no option for `source`. Then `aidlc knowledge rebuild` updates the local index.

## Interfaces and data flow

No interface changes. An agent reads the index when it enters a phase, as today, and opens the page under its new name. No diagram is drawn, because no service, store, data flow or boundary changes.

## Decisions

1. **The test also searches the knowledge entries for the old name.** AC-3 asks for a failing test only for the front matter and the index. The wider search is needed because `20270101-specs-in-change-guidance` adds an entry with the old name (see "Risks"). *Rejected:* one search by hand during implementation, which cannot see an entry that arrives later. Recorded as `guidance-old-name-test`.
2. **Nothing is left at the old path.** *Rejected:* a short page that points to the new one. AC-2 allows no file with the old name, and older records that name the path are history.
3. **Names of knowledge entries stay,** such as "Feature-removal guidance". They describe the page in words and do not contain the old name.

None is project-wide. `ADR-0001`, the only entry in the decision register, is about reading YAML with a package; this test reads text and adds no package. There is no constitution. None departs from the requirements or the roadmap item.

## Criteria

| Criterion | Where it is met |
|---|---|
| AC-1 | Already met: the check and its result are in `requirements.md`, "Is the rename needed?". |
| AC-2 | Components 1 and 2 |
| AC-3 | Components 2 and 3 |
| AC-4 | Component 1. The diff of the page must show one changed line; the existing tests check its main instructions word for word. |
| AC-5 | Components 1 and 2. That the other index entries do not change is checked in the diff. |

## Non-functional requirements

- **Security:** no product code, credential, permission or data handling changes. Implementation needs no security confirmation.
- **Accessibility, performance and compatibility:** not affected.

## Risks

| Risk | How it is handled |
|---|---|
| `20270101-specs-in-change-guidance` is merged after this item and brings back the old name. Its branch already has such an entry, `guidance-specs-in-step-one`. | Tried in the copy: its branch, which has no code yet, merges without a conflict, and the new test then fails and names that entry. The entry has to be corrected on that branch. |
| That item is merged first | This branch brings in `main`, and the new test names what still has the old name. |
| The new name does not change what agents read | Accepted in the roadmap item. |

Nothing open.
