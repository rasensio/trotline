---
name: aidlc-deployment
description: Guides the Deployment phase — release preparation, validation, and execution
phase: deployment
priority: 50
---
<!-- aidlc:generated version=2.108.0 sha256=117fb0d14d40 -->
<!-- Generated file — do not edit; the next `aidlc update` overwrites it.
     Framework prose: edit the canonical body in @rasensio/aidlc-content.
     Project prose: edit .aidlc/context/*.md — those survive regeneration. -->
# Deployment Phase

## Purpose

Prepare and execute the release. Ensure all preceding phases are complete, all gates pass, and the deployment itself is safe and reversible.

## Entry Criteria

- All preceding required phases have status `complete` in `.aidlc/state/<instance>/`
- Testing phase complete with all tests passing
- The review findings file has no open `critical` security finding (the adversarial
  review's security dimension is the sign-off; no template configures a separate
  security review phase)
- The instance is claimed by this session

### Entering in a fresh session

**Start deployment in a fresh session.** This phase has the most to gain from it of any in
the lifecycle: it averages 395k tokens per unit of work and is the single most expensive
phase — ahead of implementation — not because it does more, but because it runs last and
inherits every phase before it.

Read only:

- `instance.yaml` and the `phase-*.yaml` files — what is complete, and what this phase must
  assert
- `test-results.md` — the pass/fail record the release depends on
- the review findings file — the security sign-off named in the entry criteria above
- `tasks.md` — deferred tasks belong in the deployment record

Not `requirements.md`, not `design.md`, not `code-complete.md`. The release is prepared from
what the *preceding phases concluded*, and each of those conclusions is already a compact
artifact. Read one of them only if a specific question sends you there.
See **The context rule** (`.aidlc/resources/rules/context.md`).

## Required Artifacts

The artifacts your template's deployment phase declares in `required_artifacts` —
`deployment-record.md` for every built-in template. Read `phase-deployment.yaml` in the instance state
dir if unsure. Whatever the filename, the content is the release plan, rollback strategy, and
deployment checklist.

### The outcome section

`## Outcome` in `deployment-record.md` is the one section that holds the outcome: what
happened after the merge. It is written after the merge. The sections written before it,
`## Post-deployment verification` among them, are the plan and do not count.

- Before the merge, leave `## Outcome` followed by the placeholder line
  `Pending — written after the merge.`
- A change that deploys nothing writes `Nothing deployed — <reason>` there instead.
- Under autopilot the close-out writes `## Outcome` itself, from the merge commit, CI, the
  release step and the deploy workflow it checked. So the phase leaves the placeholder —
  unless the change deploys nothing, when it writes the nothing-deployed line.
- `aidlc transition` out of deployment refuses while the section is missing, empty, or the
  placeholder.

## Instructions

> **gate** — a check that must pass before work moves to the next phase, run by `aidlc gate` in CI or by `aidlc transition` locally.
> **artifact** — a document a phase is required to produce, such as requirements.md or test-results.md, committed alongside the code it describes.

1. **Load guidance.** Read the always-read guidance layers from `.aidlc/guidance/index.yaml` — see **The always-read rule** (`.aidlc/resources/rules/always-read.md`) for which layers those are and when to reach for the full `lessons.md`.
2. **Validate readiness.** Check the phase state files: every preceding required phase must be complete (all required artifacts `complete`). If any gate fails, address the gap before proceeding. (CLI shortcut: `aidlc gate <instance> deployment` — the phase name is the second argument, not the first.)
3. **Write release plan.** Document in the phase's required artifact (see Required Artifacts above):
   - What is being deployed (version, changes summary)
   - Target environment(s)
   - Deployment steps in order
   - Rollback procedure
   - Monitoring and verification steps post-deploy
4. **Update the affected topic page in `docs/`.** If this instance changed how a documented topic
   behaves — its interface, its failure modes, or the reason it is built the way it is — update that
   topic's page before releasing, and say in the deployment artifact which page you touched or that
   none applied. If the project keeps a docs manifest that maps each topic to the code it
   documents, start there to find the page. A design reason bought with a bugfix belongs in the page's "why"
   section: the knowledge graph records what the code looks like and cannot afford to record why, so
   a reason that lives nowhere else is one the next agent will simplify away. This is a checklist
   step, not a gate — no phase is blocked on it. An instance with `review_after_testing: true`
   made this update in review, before the reviewer's last pass: say which page it touched, and
   change no docs here, or the branch no longer matches the review record.
5. **Update the living system diagram.** Only when this instance drew `architecture-diagram.md`;
   otherwise skip this step. In this instance's own branch, before release:
   - Make `.aidlc/architecture/system.md` match what was built, not what design planned.
   - When the file does not exist, create it and its folder by copying
     `.aidlc/resources/templates/system.md`, leaving out the `<!-- aidlc:generated … -->` comment under its title. Then, when
     `.aidlc/context/architecture.md` exists and has no line naming `.aidlc/architecture/system.md`,
     add this section to it, and never a diagram:

     ```
     ## System Diagram

     The system as it stands is drawn in `.aidlc/architecture/system.md`. Read its section headings first, then only the diagrams the work touches.
     ```
   - Edit only the diagrams the work touched and leave the rest as written. Never regenerate the
     whole file.
   - Read `.aidlc/guidance/mermaid-diagrams.md` before editing.
   - Name the diagrams changed in the deployment artifact, or say none applied. No gate checks it.
6. **Pre-deployment checks.** Verify:
   - CI pipeline passes
   - No critical findings open from adversarial reviews
   - Dependencies are pinned and audited
7. **Execute deployment.** Follow the release plan step by step.
8. **Verify.** Confirm the deployment succeeded using the monitoring steps.
9. **Write the outcome.** After the merge, replace the placeholder under `## Outcome` with
   what happened — or `Nothing deployed — <reason>` — as **The outcome section** above says.

## Exit Criteria

- Every artifact the template's deployment phase requires exists, with release plan and rollback strategy
- Deployment executed successfully (or plan approved for manual execution)
- `## Outcome` says what happened after the merge, or why nothing deployed

## Security Confirmation

Unattended (`AIDLC_UNATTENDED=1`): nobody can confirm, so everything this section asks to confirm is a hard stop, per `.aidlc/resources/rules/unattended.md`.

Deployment is inherently sensitive. You MUST:
1. Confirm the target environment with the user (production vs. staging vs. dev)
2. Present the full list of changes being deployed
3. Confirm rollback procedure exists and is tested
4. Wait for explicit user approval before executing any deployment command
5. If deploying to production, require additional confirmation stating the environment name

Every step a person runs — a command, a console click path, an upload, a sign-in — is written as a hand-off, as **The hand-off rule** (`.aidlc/resources/rules/handoff.md`) defines.

Never deploy without explicit user confirmation. If the user cancels, halt and log the cancellation.

## Guidance

You MUST read `.aidlc/guidance/secure-defaults.md` (Security best practices and secure coding defaults) before continuing this phase, and apply it to every artifact you produce.

## Completion

When exit criteria are met, update `phase-deployment.yaml` status to `complete` and append a transition record to `transitions.log`.

Then check for the **completion moment**: derive the instance's applicable phases (template × scope). If deployment is the last applicable phase, or the next phase is maintenance (maintenance-terminal templates complete on maintenance *entry*, since maintenance is open-ended), this transition completes the instance — run the **aidlc-retrospective** skill now, before any completion cleanup (worktree removal, claim release), and fire the `on-instance-complete` event.

End the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says.
