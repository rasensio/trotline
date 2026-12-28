# The decision-register rule

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

Most design decisions are knowledge-graph entries. The few that bind the whole project go to one readable file, `.aidlc/decisions/decision-register.md`, where a person can see what was rejected, approve the choice, and know what would reopen it.

## Which decisions go to the register

A decision is project-wide when it is any of these:

- a **one-way door** — costly or impossible to undo once shipped;
- a **new runtime or dev dependency**;
- a **new service** the project runs or calls;
- a **change to a stated constraint** — in the constitution, the architecture doc, or an Accepted entry.

Everything else is recorded as a `decision` entity exactly as before. When unsure, it is not project-wide.

## Writing an entry

1. If `.aidlc/decisions/decision-register.md` does not exist, create it and its folder by copying `.aidlc/resources/templates/decision-register.md`, leaving out its `aidlc:generated` line: the register belongs to the project, and `aidlc update` never touches it. Only a project-wide decision creates the file.
2. Add the entry from the skeleton, numbered one past the highest in the file, with every option considered and "What would reopen it" filled in. Add its row to the status table in the same edit. If another branch merged the same number first, take the next free number before merging; a number is fixed once its entry is on the main branch.
3. Write it with status **Proposed**. Ask the person whether to accept it, through the **Question Protocol** (`.aidlc/resources/rules/question-protocol.md`) in `design-questions.md`. Their answer is the only thing that makes it **Accepted**; no gate or transition does. Record the answer by changing the entry's status-table row — to Accepted, or to Rejected with the design following their choice. The status table is the only place the current status lives.
4. Record a pointer in the knowledge graph, never a copy: `aidlc knowledge add --type decision --id adr-<nnnn>-<slug> --name "ADR-<nnnn>: <title>" --description "ADR-<nnnn> in .aidlc/decisions/decision-register.md: <title>" --source .aidlc/decisions/decision-register.md`. The options, reason and reopen line live in the register only.

## Superseding

A reversed decision is a new entry with a `Supersedes: ADR-<n>` line, asked like any other. The old entry keeps its text unedited; only its status-table row changes, to "Superseded by ADR-<m>", and its graph entity is renamed to say so (`aidlc knowledge update <id> --name "ADR-<n> (superseded by ADR-<m>): <title>"`).

A person may ask to change an Accepted entry at any time, not only when design meets its reopen condition; that request runs this same flow.

## Before changing what an entry covers

Read the register head first: the status table, then only the entries the work touches. Never inline it into a skill or `CLAUDE.md`.

For each entry the work touches, read "What would reopen it". If the work meets that condition, or picks an option the entry rejected, stop before it reaches `design.md`: name the entry by number and ask whether to keep it or supersede it, through the Question Protocol.

## Unattended

With `AIDLC_UNATTENDED=1` (`.aidlc/resources/rules/unattended.md`):

- A new entry stays Proposed. Its acceptance question is logged as an `open-question`, and no `(unattended default)` answer accepts it: its `[Answer]:` reads `Left Proposed for the owner (unattended default)`, and the row changes only when a person answers.
- An Accepted entry counts as what was agreed for **The departure rule** (`.aidlc/resources/rules/departures.md`). Work that keeps to every Accepted entry is no stop. Work that cannot is the `departs-from-agreed` hard stop. Work that meets the reopen condition of a Proposed entry keeps the entry and logs the question as an `open-question`.
