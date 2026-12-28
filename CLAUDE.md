<!-- aidlc:begin aidlc-lifecycle -->
# AIDLC Lifecycle

## State Protocol

- Lifecycle state lives in `.aidlc/state/<instance>/`
- Before mutating state, claim the instance (check `instance.yaml` claim field)
- After completing a phase, update `phase-<name>.yaml` and append to `transitions.log`
- Use `aidlc status` to see current progress across all instances

## Skills

- When an AIDLC skill sends you to another one that is not offered to you, read `.claude/skills/<skill>/SKILL.md` (for example `.claude/skills/aidlc-autopilot/SKILL.md`) and follow it.

## Context Documents

- `.aidlc/context/architecture.md` — architecture
- `.aidlc/context/style-guide.md` — style-guide

## Guidance Layers

- `.aidlc/guidance/accessibility.md` — accessibility
- `.aidlc/guidance/api-conventions.md` — api-conventions
- `.aidlc/guidance/lessons-digest.md` — lessons-digest
- `.aidlc/guidance/mermaid-diagrams.md` — mermaid-diagrams
- `.aidlc/guidance/secure-defaults.md` — secure-defaults

<!-- aidlc:end aidlc-lifecycle -->