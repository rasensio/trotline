---
name: aidlc-overview
description: Framework overview and state protocol for the AI Development Lifecycle
phase: ideation
priority: 100
---
<!-- aidlc:generated version=2.108.0 sha256=a99a037cf079 -->
<!-- Generated file — do not edit; the next `aidlc update` overwrites it.
     Framework prose: edit the canonical body in @rasensio/aidlc-content.
     Project prose: edit .aidlc/context/*.md — those survive regeneration. -->
# AIDLC Framework Overview

You are operating within the AI Development Lifecycle (AIDLC) framework. This skill defines how you read and write lifecycle state.

## The words this framework uses

Three of these mean something else elsewhere in software: read those definitions even if the word looks familiar.

- **instance** — one unit of work, such as a single feature or fix, with its own folder of files under `.aidlc/state/` tracking how far it has got. Not an instantiated object, a running server, or a copy of the application.
- **scope** — which phases of the lifecycle apply to a piece of work: micro runs implementation and testing only, standard starts at requirements, full starts at ideation. Not how large or how ambitious the change is.
- **claim** — a lock saying which session is currently working on an instance, so two sessions in one repository cannot tread on each other. Not an assertion, a support ticket, or an expense claim.
- **phase** — one named step of the lifecycle, such as requirements or implementation, each with its own conditions for starting and for being finished.
- **artifact** — a document a phase is required to produce, such as requirements.md or test-results.md, committed alongside the code it describes.
- **gate** — a check that must pass before work moves to the next phase, run by `aidlc gate` in CI or by `aidlc transition` locally.
- **template** — a named workflow that fixes which phases a piece of work runs through: micro-task, bugfix, quick-feature, full-feature, or spike.
- **retrospective** — a short written review captured when an instance finishes, which appends durable lessons to the guidance layer for the next instance to read.

## Lifecycle Phases

Eight ordered phases. Not all apply to every task:

1. **Ideation** — Problem exploration, goals, constraints
2. **Requirements** — Acceptance criteria, user stories, scope
3. **Design** — Architecture, interfaces, data flow; register: `.aidlc/resources/rules/decision-register.md`, kept in `.aidlc/decisions/decision-register.md`
4. **Implementation** — Code following the design; agent per task: `.aidlc/resources/rules/task-agents.md`
5. **Review** — Whole-change review, security first, on the review tier's model (`aidlc-code-review`)
6. **Testing** — Verification against requirements
7. **Deployment** — Release preparation and execution
8. **Maintenance** — Monitoring, iteration, documentation updates

## Cycle Scopes

| Scope | Starting Phase | Applicable Phases |
|---|---|---|
| Full | Ideation | All eight phases |
| Standard | Requirements | Requirements through Deployment |
| Micro | Implementation | Implementation and Testing only |

## Lifecycle or Skill?

Whether a request is a lifecycle instance or an operational skill, and what to do when an operation turns out to need a new capability. The rule is in `.aidlc/resources/rules/lifecycle-or-skill.md`.

## State Protocol

All state lives in `.aidlc/state/<instance-name>/`. Read and write state as follows:

### Reading State

1. Read `instance.yaml` to determine: current phase, template, scope, owner, claim
2. Read `phase-<name>.yaml` for per-phase status and artifact completion
3. Read `transitions.log` (NDJSON) for history — one JSON object per line

### Writing State

1. **Before mutating state**, check whether another session already holds a claim on the instance. Claims live in `<git-common-dir>/aidlc/claims/<instance>.yaml` (resolve via `git rev-parse --git-common-dir`) so every worktree of the repo sees the same claims; outside a git repo (or on instances not yet migrated) the claim is the `claim:` field in `instance.yaml`. If another session holds a non-stale claim, warn and request override confirmation.
2. Claim with `aidlc claim <instance>` (release with `aidlc release <instance>`) — it writes the claim file and appends the claim event in one step. Without the CLI, do both: write the claim file (fields: `session`, `claimed_at`, `id_source`, optional `renewed_at`/`worktree_path`), then append `{"event":"claim|release","session_id":"...","id_source":"agent","agent":"<platform>","timestamp":"<ISO 8601 UTC>"}` to `<git-common-dir>/aidlc/records/<key>/state/<instance>/sessions.ndjson` (`<key>`: `@root`, or the project's URL-encoded path; outside git, `.aidlc/state/<instance>/`). Append only. Renew with `aidlc claim --renew <instance>` at every phase transition and before long operations; a claim older than `claim_timeout_minutes` is stale.
3. Update phase state files as you produce artifacts.
4. Append a transition record to `transitions.log` only on successful phase transitions. `aidlc transition` writes the phase's end time (`completed_at`) and elapsed time (`metrics.elapsed_seconds`) from the clock; leave both to it.
5. After a successful phase transition, fire lifecycle actions: `on-phase-exit` for the phase you left, then `on-phase-enter` for the phase you entered (see **Lifecycle Actions**).
6. **Cost fallback (once per session):** run `aidlc cost providers status`. If no metered provider is ACTIVE for your platform, then at each phase transition record usage via `aidlc cost record --manual --instance <name> --session - --fidelity estimated --units '<json>'` when your platform surfaces usage numbers to you (e.g. a per-turn credit trailer), else `--fidelity unknown` (no `--units`). Never invent numbers — an `unknown` interval marker lets `aidlc cost sync` attribute usage later.

### Transition Records

Each line in `transitions.log` is a JSON object:
```json
{"timestamp":"<ISO 8601 UTC>","author":"<session-id>","from":"<phase>","to":"<phase>","type":"normal|skip|upgrade","criteria":["..."]}
```

### Creating an Instance

Creating an instance by hand when the `aidlc start` CLI is not available. The rule is in `.aidlc/resources/rules/creating-an-instance.md`.

## Lifecycle Actions

`.aidlc/actions.yaml` declares automation the user wants to run on lifecycle events. The `aidlc` CLI fires these automatically; **when you manage state directly (without the CLI), you are the event dispatcher** and must fire them yourself.

On each lifecycle event — `on-instance-start`, `on-phase-enter`, `on-phase-exit`, `on-instance-complete`, `on-artifact-created`:

1. Read `.aidlc/actions.yaml` (if absent, skip this protocol).
2. Select actions where `enabled: true`, `event` matches, and any `phase` filter matches the current phase.
3. For each matched action with a `run` script: execute it as a shell command with these environment variables set: `AIDLC_EVENT`, `AIDLC_INSTANCE`, `AIDLC_PHASE`, `AIDLC_TEMPLATE`.
4. Actions marked `use` (built-ins) require the CLI — run `aidlc transition`/`aidlc start` for those, or tell the user the action needs the CLI.
5. If a `blocking: true` action fails on `on-phase-exit`, do not move; on `on-phase-enter` or `on-instance-complete`, keep the move. Non-blocking: carry on.
6. Report every action you ran and its outcome — never run configured automation silently.

## Question Protocol

When and how to ask the user: `.aidlc/resources/rules/question-protocol.md`. With nobody there: `.aidlc/resources/rules/unattended.md`. Before departing from what was agreed: `.aidlc/resources/rules/departures.md`.

## Ending a Phase or a Review

How to end a turn: decisions asked, fixes offered together, and one next command. The rule is in `.aidlc/resources/rules/next-steps.md`.

## Roadmap Capture

When the user shares an idea tangential to the current work, offer to record it in `.aidlc/roadmap/inbox/` (see **aidlc-roadmap**) and continue the current phase — do not derail into ideation. Capture touches no instance state, so it is safe at any point in any phase.

Safe for the instance is not the same as free for the person, so two rules bind every item an instance writes, exactly as they bind the capture flow:

- **Merge first.** If an open item already owns the area, append a dated `## Received from <instance>` section to that item instead of writing a new one.
- **No item enters `inbox/` without its six-line executive summary** (the labels are in **aidlc-roadmap**). Write it from what you know; `Not yet decided.` is a valid value for any label, an absent section is not. An item nobody can triage from the top of the file is not a captured idea, it is a decision deferred onto somebody else.

## Amendments — changing a completed phase's artifact

A completed phase's artifact is changed **only through an amendment**, never edited in
place. The gates check that artifacts exist, not that they still agree with each other, so a
direct edit leaves the phase `complete`, the downstream artifacts describing the old
requirement, and every gate passing.

The protocol: retire the criterion in place (`- AC-<n> (retired YYYY-MM-DD, superseded by
AC-<m>): ...`), issue its replacement with a fresh ID, append an
`## Amendment <n> — YYYY-MM-DD` section carrying `Retires:` / `Issues:` / `Reopens:` /
`Reason:` bullets, then run `aidlc amend <instance>`. Start with `aidlc amend <instance>
--impact`, which is read-only and lists every task, test and artifact still citing the
retired criteria. See **aidlc-requirements** for the grammar.

Reopening a phase sets it and every phase between it and the current one back to
`in-progress`, which re-arms the gates that already exist, and
appends a `type: reopen` record so churn is legible in history. Amendments apply in order,
a second run is a stated no-op, and a completed instance is refused: its change is new work.

## Instance Completion and Retrospective

An instance's **completion moment** is when the last applicable phase (template × scope) reaches `complete` — except when that phase is maintenance: maintenance is open-ended, so maintenance-terminal instances complete on maintenance **entry**. At the completion moment, run the **aidlc-retrospective** skill *before* any cleanup (worktree removal, claim release) and fire `on-instance-complete`. If a retro cannot run (declined, absent), completion proceeds anyway — the retro never blocks. Pending retros are tracked as markers in `<git-common-dir>/aidlc/retro-pending/`; the entry-point and continue skills pick them up.

## Context and Guidance

- Project context lives in `.aidlc/context/` (style-guide.md, architecture.md)
- Guidance layers live in `.aidlc/guidance/` — load only those listed in `index.yaml`
- Why AIDLC works as it does: `aidlc explain` lists topics, `aidlc explain <topic>` prints one

### The always-read rule

Which guidance layers to read on entering a phase, and when to reach for the full `lessons.md`. The rule is in `.aidlc/resources/rules/always-read.md`.

### The constitution rule

What to do before shaping work when `.aidlc/context/constitution.md` exists. The rule is in `.aidlc/resources/rules/constitution.md`.

## Security

Before executing any sensitive operation (infrastructure changes, permission modifications, file deletions), you MUST:
1. Describe the operation and its impact to the user
2. Wait for explicit confirmation
3. If cancelled, halt and log the cancellation

Never store credentials, tokens, or secrets in state files or artifacts.

## Token Efficiency

- Read compact state files, not full artifacts, to determine progress
- Use artifact summaries (`<artifact>.summary.md`) when available
- Load only the skill for the current phase, not all skills at once

### The context rule

Why a phase boundary is where a fresh session starts, and what to re-read after one. The rule is in `.aidlc/resources/rules/context.md`.
