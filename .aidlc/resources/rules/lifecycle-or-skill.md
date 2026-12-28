# Lifecycle or Skill?

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

**The rule: lifecycle for changes to the system; skills for repeatable operations of the system.**

Not every task belongs in a lifecycle instance. Ask which of the two a request is:

- **A change to the system** — a new capability, a fix, a refactor, anything that alters what the
  system can do. This goes through the lifecycle: phases, artifacts, gates.
- **A repeatable operation of the system** — running a chore the system already supports, over and
  over, with the same steps each time. This belongs in a **skill**, not an instance.

Worked example, a blog application:

| Request | Which | Why |
|---|---|---|
| "Add a series feature so posts can belong to a series" | **Lifecycle** | The system cannot do this yet. New capability → requirements, design, tests. |
| "Publish a post about last week's release" | **Skill** | The system already supports posts. Same steps every time. Wrapping each post in phases is ceremony. |

Running an operational skill is **never** a lifecycle instance. Do not create an instance, claim, or
phase artifacts to publish a post, rotate a log, or regenerate a report.

## The escape hatch

An operation sometimes reveals a missing capability — you go to publish a post and discover the system
has no way to mark it as a draft. When that happens, the *operation* stops being the work and the
missing capability re-enters the lifecycle as a normal instance. Capture it with **aidlc-roadmap** or start
an instance; do not quietly extend the skill into building the feature.

## Quality mechanisms live inside the skill

An operational skill's output still needs checking — facts verified, schema validated, the build run,
links resolved. Those checks belong **inside the skill's own instructions**, not as lifecycle phases
wrapped around each invocation. A skill that carries its own verification produces checked output every
time it runs; a skill that relies on a review phase produces checked output only when someone remembers
to run one.

`aidlc add skill` scaffolds an operational skill with verification steps already embedded.
