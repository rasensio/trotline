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
