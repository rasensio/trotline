---
name: aidlc-continue
description: Resumes a lifecycle instance from the next incomplete step with minimal context loading
phase: implementation
priority: 70
---
<!-- aidlc:generated version=2.108.0 sha256=4d91cb0b71b3 -->
<!-- Generated file — do not edit; the next `aidlc update` overwrites it.
     Framework prose: edit the canonical body in @rasensio/aidlc-content.
     Project prose: edit .aidlc/context/*.md — those survive regeneration. -->
# Lifecycle Continuation

## Purpose

Resume an in-progress lifecycle instance efficiently. Determine where work left off and continue from that exact point without re-reading full artifacts or re-explaining context.

> **instance** — one unit of work, such as a single feature or fix, with its own folder of files under `.aidlc/state/` tracking how far it has got. Not an instantiated object, a running server, or a copy of the application.

## Instructions

> **claim** — a lock saying which session is currently working on an instance, so two sessions in one repository cannot tread on each other. Not an assertion, a support ticket, or an expense claim.

0. **Bring main up to date.** Before reading any state, run the step in **The fresh-main rule** (`.aidlc/resources/rules/fresh-main.md`).
1. **Load state.** Read `.aidlc/state/<instance>/instance.yaml` to get:
   - Current phase
   - Template name
   - Scope
   - Flow — `flow`; absent or any other value is `stepwise`. When it is `continuous`, cross each phase boundary as the continuous clause of **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says.

   Also check `<git-common-dir>/aidlc/retro-pending/` for markers. A marker for this instance → run the **aidlc-retrospective** skill first. A marker whose instance has no state dir and no registry entry is stale — remove it and report the cleanup in one line.
2. **Check claim.** Claims live in `<git-common-dir>/aidlc/claims/<instance>.yaml` (resolve via `git rev-parse --git-common-dir`); fall back to the `claim:` field in `instance.yaml` outside a git repo or for unmigrated instances. If another session holds the claim:
   - Check `renewed_at` against the staleness timeout (default: 60 minutes)
   - If stale: warn and request override confirmation before taking over
   - If active: warn and do NOT proceed without explicit override
3. **Claim the instance.** Prefer `aidlc claim <instance>` — it writes the claim and appends the claim event to `sessions.ndjson` (the durable session↔instance record cost attribution depends on). Without the CLI, do both: write the claim file (or `claim:` field in the fallback case), then append the claim event to the instance's `sessions.ndjson` in `<git-common-dir>/aidlc/records/` (append-only; the state protocol in **aidlc-overview** gives the path). Renew (`aidlc claim --renew`) at every phase transition. Release the same way when you stop (`aidlc release <instance>`).
4. **Determine next step.** Apply this priority:
   - If current phase has incomplete required artifacts → produce the next artifact
   - If the current phase is implementation and a task-bearing `tasks.md` exists → resume at the lowest-numbered open (`[ ]`) task; do NOT re-derive the plan from design.md
   - If current phase is complete but not transitioned → evaluate transition (check gates)
   - If transition is allowed → move to next pending phase
   - If the transition is the instance's **completion moment** (last applicable phase for the template × scope reaches complete; for maintenance-terminal instances, maintenance *entry*) → run the **aidlc-retrospective** skill before any cleanup, then fire `on-instance-complete`
   - If all phases complete → report instance complete; if no `retrospective.md` exists, offer the retro
5. **Load minimal context.** Read only:
   - The skill for the determined phase, and specifically its *Entering in a fresh session* list
   - Artifact summaries (`.summary.md`) instead of full artifacts where available
   - Compact state files, not full transition history
6. **Say where context stands when a phase boundary was just crossed.** If step 4 moved the
   instance to a new phase, run `aidlc cost context` and report the line it prints. Crossing a
   boundary is the one moment a fresh session is free, and the reading is what makes that
   visible instead of leaving it to be noticed on the bill. Over budget is information, never a
   blocker — see **The context rule** (`.aidlc/resources/rules/context.md`).
7. **Execute.** Follow the phase skill for the determined step.

## Multiple Instances

When multiple instances are active and the user did not specify which one:
- List all active instances: name, current phase, completion percentage
- Ask the user to select one
- Resume the selected instance

## Exit Criteria

- The next step is identified and executed (or the instance is reported as complete)
- State is updated to reflect progress
- Claim is held for the duration of work

## Security Confirmation

If continuation leads to a phase that involves sensitive operations (Deployment, infrastructure changes), apply the security confirmation rules of that phase's skill before executing.

## Token Efficiency

- Do NOT re-read unchanged files from prior sessions
- Use state fields to determine progress, not artifact content
- Load artifact summaries in place of full documents when summaries exist
