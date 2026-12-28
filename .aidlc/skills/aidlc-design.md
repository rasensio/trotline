---
name: aidlc-design
description: Guides the Design phase — architecture decisions, interfaces, and data flow
phase: design
priority: 50
---
<!-- aidlc:generated version=2.108.0 sha256=067dfc390bc3 -->
<!-- Generated file — do not edit; the next `aidlc update` overwrites it.
     Framework prose: edit the canonical body in @rasensio/aidlc-content.
     Project prose: edit .aidlc/context/*.md — those survive regeneration. -->
# Design Phase

## Purpose

Produce a technical design that satisfies the requirements. Define architecture, interfaces, data models, and integration points before writing code.

## Entry Criteria

> **instance** — one unit of work, such as a single feature or fix, with its own folder of files under `.aidlc/state/` tracking how far it has got. Not an instantiated object, a running server, or a copy of the application.

- Requirements phase complete
- The instance is claimed by this session

### Entering in a fresh session

Read only:

- `instance.yaml`
- `requirements.md` — in full; the acceptance criteria are what the design is traced against
- the always-read guidance layers named in `.aidlc/guidance/index.yaml` (see **The always-read rule** (`.aidlc/resources/rules/always-read.md`))
- `.aidlc/context/architecture.md` and `style-guide.md`
- `.aidlc/context/constitution.md`, when it exists
- the `decide:` line of `roadmap-item.md`, when the item has one — who makes this phase's choices
- the `## Decisions` section of `roadmap-item.md`, when the item has one — answers its author gave at capture
- the spec corpus files in `.aidlc/specs/` named by `requirements.md`'s `## Spec delta` section —
  the current spec, which is what the design is built against. Not a past instance's
  `requirements.md`: it describes a change, and later instances may have changed it again.
- `.aidlc/decisions/decision-register.md`, when it exists — head first: its status table, then only the
  entries the work touches. Never the whole file.
- `.aidlc/architecture/system.md`, when it exists — head first: its section headings, then only the
  diagrams the work touches. Never the whole file.

The seams the requirements touch are then read from the *source*, as step 3 of the
instructions says — a handful of files, not a survey, and not the previous phase's
transcript. See **The context rule** (`.aidlc/resources/rules/context.md`).

## Required Artifacts

- `design.md` — Architecture overview, component design, interfaces, data flow, and design decisions with rationale

### The change diagram

`architecture-diagram.md` is optional. Draw it only when the change adds or removes a service or a
store, adds a data flow between components, or moves a boundary (account, network, tenant or
trust). Otherwise, or when unsure, draw none.

Before drawing or changing one, read `.aidlc/guidance/mermaid-diagrams.md`; no other step reads it.
Draw against the current diagrams in `.aidlc/architecture/system.md` where that file exists. The
deployment phase carries what was built into that file, in this instance's own branch.

## Instructions

> **gate** — a check that must pass before work moves to the next phase, run by `aidlc gate` in CI or by `aidlc transition` locally.

1. **Review requirements.** Read `requirements.md` (or its summary if one exists). Identify the key technical challenges. When requirements carry `AC-n` IDs, note in each design section which criteria it addresses — that linkage is what reviewers and the testing phase trace against.
2. **Consult the knowledge graph, then check it against the source.** If the project has a knowledge graph (`.aidlc/knowledge/` exists), run `aidlc knowledge context --scope phase --phase design` for existing architecture, decisions, and conventions. The graph is an index into the code, not an authority over it: an entry naming a component, table, column, function, or registry is a pointer to open, and an entry written by an earlier instance may name something a later one renamed or deleted. Confirm a named symbol exists in the source before designing against it — `aidlc knowledge verify <id>` records that you did, and `aidlc knowledge update <id>` corrects an entry that no longer matches. A design built on a symbol that is not there produces code against an API nobody has, and nothing downstream catches it until implementation. Also read the always-read guidance layers from `.aidlc/guidance/index.yaml` — see **The always-read rule** (`.aidlc/resources/rules/always-read.md`) for which layers those are and when to reach for the full `lessons.md`. Read `.aidlc/context/constitution.md` when it exists and apply the constitution rule in `.aidlc/resources/rules/constitution.md`.
3. **Find the seams before proposing structure.** A project is brownfield from its second instance onwards, so start from the assumption that something in the codebase already does part of what the requirements ask for. For each capability in `requirements.md`, locate and read the existing code that carries any of it — the scheduler that already fires, the settings shape that already persists, the registry that already dispatches — and name those files in `design.md` before describing a single new component. Keep it narrow: the seams the requirements actually touch, a handful of files, not a survey. When nothing exists, write that down — "no existing seam" is a finding, and stating it is what separates a genuinely new component from one designed alongside the code that should have absorbed it.
4. **Define architecture.** Describe the high-level structure: components, their responsibilities, and how they communicate. Say for each one whether it extends a seam found in step 3 or is new. When the change alters the system's shape, draw `architecture-diagram.md` as **The change diagram** says.
5. **Specify interfaces.** For each component boundary, define the contract (function signatures, API shapes, data types).
6. **Data flow.** Document how data moves through the system — inputs, transformations, storage, outputs.
7. **Design decisions.** Record each significant decision with rationale and alternatives considered. A project-wide decision — a one-way door, a new runtime or dev dependency, a new service, or a change to a stated constraint — goes to the decision register, and work that touches a register entry is checked against it first: both as **The decision-register rule** (`.aidlc/resources/rules/decision-register.md`) says. Persist every other accepted decision as a `decision` entity: `aidlc knowledge add --type decision --id <slug> --name "<title>" --description "<rationale>"`. A decision that would build other than what was agreed — in `requirements.md`, the roadmap item or a person's answer — is asked before it is recorded, as **The departure rule** (`.aidlc/resources/rules/departures.md`) says. Before writing "Nothing open", read each decision against the criteria it touches, as that rule's **What a departure is** says. A design question the roadmap item's `## Decisions` section answers is not asked: write the answer into `design.md`, citing `roadmap-item.md` `## Decisions`. When `roadmap-item.md` has a `decide:` line, **The decide rule** (`.aidlc/resources/rules/decide.md`) says who makes this phase's choices.
8. **Address non-functional concerns.** Map performance, security, and accessibility requirements to design choices.
9. **Identify risks.** Note technical risks and mitigation strategies.
10. **Produce the task breakdown.** For templates that require it (full-feature, quick-feature), write `tasks.md` in the instance state directory as the final design step — the design is not done until it is actionable. Decompose the design into commit-sized tasks: each one reviewable in one sitting and independently verifiable. One task per line, in this exact grammar:

   ```
   - [ ] T<n>: <title>
   - [ ] T<n>: <title> (AC-1, AC-2)
   - [x] T<n>: <title> (AC-3)
   - [>] T<n>: <title> (AC-4) (deferred YYYY-MM-DD: <reason>)
   - [ ] T<n>: <title> (AC-5) (wave: 2)
   ```

   Number tasks sequentially (`T1`, `T2`, ...) — IDs are never renumbered or reused; a task overtaken by events is deferred with a reason, never deleted. Reference the acceptance criteria each task satisfies where any apply; chore or infrastructure tasks may legitimately have none (the implementation gate surfaces them as warnings, never failures).

   **Mark tasks that can run at the same time with `(wave: <n>)`**, `<n>` a whole number from 1. Tasks sharing a wave may be handed to separate agents at once, so give two tasks the same wave only when they touch different files and neither needs the other's output. A wave is a run of consecutive tasks — T4, T5 and T6, never T4 and T6 with T5 between them; the parser warns on a split wave. A task with no wave runs alone, in number order. Leave waves out when nothing can run alongside anything else: they matter only when implementation runs one agent per task.

## Exit Criteria

- `design.md` exists with architecture, interfaces, and at least one design decision with rationale
- `design.md` names the existing code the change extends, or states that no such code exists
- Every knowledge-graph symbol the design builds on was checked against the source
- The design addresses all acceptance criteria from `requirements.md`
- For templates requiring it: `tasks.md` exists and every active acceptance criterion is claimed by at least one task, or the gap is deliberate
- The phase ends by naming each open design decision — asked through the **Question Protocol** (`.aidlc/resources/rules/question-protocol.md`) in `.aidlc/state/<instance>/design-questions.md` — or by saying "Nothing open", written into `design.md` as a line of its own: autopilot reads that line to skip a pause with nothing to decide. Do not ask the user to confirm the design as a whole. Unattended (`AIDLC_UNATTENDED=1`): nothing is confirmed or logged; hard-stop when the design reaches beyond the roadmap item, per `.aidlc/resources/rules/unattended.md`.
- When the item says `decide: propose` and this phase listed a choice, it ends by showing that list, beside any decision still open. That ending replaces "Nothing open", which the phase does not write. Unattended, each listed choice is also logged in `.aidlc/state/<instance>/unattended-stops.md`.
- A risk or note in `design.md` whose check is a person's review is an open decision: the phase does not write "Nothing open" and asks that check through the Question Protocol in `.aidlc/state/<instance>/design-questions.md`. A risk whose mitigation is a test, a gate or code is not asked for that reason. Unattended (`AIDLC_UNATTENDED=1`), the check takes the recommended option marked `(unattended default)`, is logged in `.aidlc/state/<instance>/unattended-stops.md` with **Type:** `open-question`, not `default`, and the build carries on, so the pull request waits for a person (`.aidlc/resources/rules/unattended.md`, The log). When it is something the person must do by hand before the merge, and not a choice, the entry also has a `**Check:** <what to do>. Pass: <what a pass looks like>` line, on one line, with what a person needs to do it first time (`.aidlc/resources/rules/handoff.md`): autopilot asks the person what the check showed once the pull request is open, and does not merge before it passed. Never write its result yourself.

## Guidance

# Architecture Overview

## Tech Stack

Primary language(s): TypeScript, Python
Frameworks/tools: Node.js, Vitest

## Directory Structure

Layout: bin/ → binaries, docs/ → documentation

## Entry Points

- `tools/src/index.ts`

## Configuration

Approach: TypeScript config, Vitest

# Style Guide

## Languages

| Language | Files | Percentage |
|----------|-------|------------|
| TypeScript | 19 | 95% |
| Python | 1 | 5% |

## Conventions

- **Indentation**: 2-space
- **Naming convention**: camelCase
- **Import style**: ungrouped

## Frameworks & Tools

- Node.js
- Vitest

You MUST read `.aidlc/guidance/secure-defaults.md` (Security best practices and secure coding defaults) before continuing this phase, and apply it to every artifact you produce.
You MUST read `.aidlc/guidance/accessibility.md` (Web accessibility guidelines and inclusive design) before continuing this phase, and apply it to every artifact you produce.

## Security Confirmation

If the design involves:
- New authentication or authorization flows
- Data storage of sensitive information
- External service integrations with credentials
- Infrastructure provisioning

You MUST flag these explicitly in the design document and note that implementation will require security confirmation before proceeding.

## Completion

When exit criteria are met, update `phase-design.yaml` status to `complete` and append a transition record to `transitions.log`.

Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says.

**Changing a completed phase's artifact.** Do it only through an amendment — append an
`## Amendment <n> — YYYY-MM-DD` section to `requirements.md` with `Retires:`, `Issues:`,
`Reopens:` and `Reason:` bullets, then run `aidlc amend <instance>` (start with `--impact`
to see what still cites the retired criteria). Editing the artifact directly leaves every
gate passing while the requirements and the code disagree.

