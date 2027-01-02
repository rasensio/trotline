---
name: changing-or-removing-a-feature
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

- guides, web pages, prompts, help text, error messages and tool descriptions
- settings, scripts, package descriptions, tests and examples
- the knowledge entries in `.aidlc/knowledge/`
- the specs in `.aidlc/specs/`: each requirement the change makes untrue belongs in the spec delta

For each generated file, also list every source it is built from. Open the script that writes it to
find them. Example: `adapters/claude-code/compose-prompt.sh` builds `adapters/claude-code/prompt.md`
from several files. The list for live AWS missed the one with the leftover text,
`workflow/system-prompt.md`.

A search for the feature's name only starts the list. Also look for files that describe the feature
without naming it. When only some features change, check the text they share with others: it may no
longer be true for all of them. When a statement about a feature is corrected, also after a review
finding, look for every other file that repeats it.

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
