# Design: guidance for removing a feature

Source: `requirements.md`.

## Summary

One new Markdown file, `.aidlc/guidance/removing-a-feature.md`, one new entry in `.aidlc/guidance/index.yaml`, and one small test file. The product does not change.

## Existing files this builds on

| What exists | What happens to it |
|---|---|
| `.aidlc/guidance/index.yaml` | Gets one entry at the end. The other entries do not change. |
| `.aidlc/guidance/mermaid-diagrams.md` | Unchanged. It is the model for an on-demand layer: `name` and `description` in the front matter, and a description that says when to read it. |
| `.aidlc/guidance/lessons.md` | Unchanged. Its entry from `20261227-remove-live-aws` already points to the new file by this path. |
| `tools/src/__tests__/ci-workflow.test.ts` | Unchanged. It is the model for checking YAML as text, without a parser, and the guidance names it as an example. |
| `tools/src/__tests__/guides.test.ts` | Unchanged, as the roadmap item says. The guidance names it as the example of a word search. |
| `adapters/claude-code/compose-prompt.sh` | Unchanged. It is the guidance's example of a script that shows the sources of a generated file. |

No existing guidance covers removing a feature.

## Components

### 1. The guidance file (AC-1, AC-3, AC-4)

New. The full text, 45 lines and 325 words:

```markdown
---
name: removing-a-feature
description: How to remove or rename a feature without leaving instructions for it behind. Read when a feature is removed or renamed.
---
# Removing a feature

Read this when you write the requirements for removing or renaming a feature, and again when you
review the change.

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
files that describe the feature without naming it.

## 2. Read each file in full

Read every listed file from start to end, not only the lines a search found. Look for steps, choices
and warnings that make sense only if the feature still exists.

Correct the sources, then generate the generated files again and read the result.

## 3. Choose the check

- **Compare with an expected or allowed list where one is possible**, such as for settings, commands
  or packages. This also catches what nobody thought of. Example:
  `tools/src/__tests__/ci-workflow.test.ts`.
- **Otherwise, treat a word search as a safety net only.** It can stop known wording from coming
  back, but a pass does not show that nothing is left. Example: `tools/src/__tests__/guides.test.ts`.

A passing word search never replaces step 2.
```

### 2. The index entry (AC-2)

Added at the end of `.aidlc/guidance/index.yaml`, with the fields in the same order as the `mermaid-diagrams.md` entry:

```yaml
  - file: removing-a-feature.md
    name: removing-a-feature
    on_demand: true
```

### 3. The test (AC-1 to AC-4)

New file: `tools/src/__tests__/guidance.test.ts`. `vitest.config.ts` already includes that folder. Test names carry `20261228-feature-removal-guidance/AC-<n>`, as in the other tests.

- **AC-1:** the text, with line breaks joined, contains the instruction for each of the three points: list every file that describes the feature, list the sources of each generated file, read every listed file from start to end, compare with an expected or allowed list where possible, and otherwise treat a word search as a safety net only. The repository paths named in the text are the expected five, and each one exists.
- **AC-2:** the index, split into entries, has exactly one entry for the file, and it equals the three lines above. The `mermaid-diagrams.md` entry has the same field names.
- **AC-3:** the file has at most 50 lines and 450 words, counted as `wc` counts them.
- **AC-4:** the front matter has the `name`, and a `description` that says to read the file when a feature is removed or renamed.

The test cannot show that the other index entries did not change. The testing phase checks that part of AC-2 once, with `git diff main -- .aidlc/guidance/index.yaml`: only three added lines.

## Interfaces and data flow

A phase reads the index at its start and skips layers marked `on_demand: true`. An agent whose work removes or renames a feature opens this one by its name. Nothing else reads it. No diagram is drawn, because no service, store, data flow or boundary changes.

## Decisions

1. **Name real files from this repository as examples.** They show what a source of a generated file is and what each kind of check looks like. *Rejected:* general advice only, which is easier to agree with than to follow.
2. **Test the entry, not the whole index.** The missing `lessons.md` entry is left for a person to add, and `aidlc update` can add layers. A test of the whole file would fail on both. *Rejected:* comparing the whole index with expected text.
3. **Read the index as text.** The project has no YAML parser, and `ci-workflow.test.ts` already works this way. *Rejected:* a new dependency.

None of these is project-wide.

## Non-functional requirements

- **Security:** no code that runs in the product, credential, permission or data handling changes. The text holds no secrets or account details. Implementation needs no security confirmation.
- **Performance:** the layer is on-demand, so it adds nothing to other sessions.
- **Accessibility and compatibility:** not affected.

## Risks

| Risk | How it is handled |
|---|---|
| Nobody reads the file | Its name and description say when to read it, and the lesson in `lessons.md` points to it. It says to read it while writing the requirements, which is when the list of files is made. |
| A file named as an example is moved or deleted | The AC-1 test also compares the repository paths named in the text with the expected list, and checks that each one exists. |
| The AC-1 test checks wording, so a later rewording fails it | Accepted. Whoever rewords the file then confirms that the three points are still there. |

Nothing open.
