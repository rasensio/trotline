# Question Protocol

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

Ask when **different answers would change an artifact, a design decision, or scope** — the trigger is consequence, not volume. A question whose answers change nothing is not asked. Building something other than what was agreed is always asked: `.aidlc/resources/rules/departures.md`. A step a person carries out is a hand-off: `.aidlc/resources/rules/handoff.md`.

**Before asking, check the sources:** `.aidlc/config.yaml`, the roadmap item, the starting prompt, the answers already recorded in this instance, and the code. If one answers it, do not ask: write the answer into the artifact it was for, citing `path:line` or `path`. A question whose recommendation could only quote one of them is already answered. Ask when they disagree or none decides; an earlier answer is not re-asked — ask only the narrow follow-up. An item's `decide:` can change this: `.aidlc/resources/rules/decide.md`.

## The spec

Every question is written first as a **spec** — platform-neutral, and never printed into the conversation. It carries, at minimum:

- **The decision**, as one interrogative sentence.
- **What it is** — what the thing being decided is and what it does, in plain words, shown on one concrete example with names, values or dates. Required on every question: the person answering owns the decision but was not in your research, and does not carry the vocabulary you just read. For an everyday concept this is one sentence; its length scales, its presence does not.
- **Why it matters** — what it blocks, and what goes wrong if it is guessed.
- **What the repo already says** — cited as `path:line`, or `path` when the whole file is the point. "Nothing found" is a valid citation; saying nothing is not. Schema terms, mechanism names and citations belong here, not in the options.
- **Two to four options**, each defined by its observable effect — who sees what, what gets rejected, what gets flagged — with its consequence spelled out. Say what would happen, not how it would be built.
- **A recommendation**, marked as such — exactly one, with the reason it wins.
- **If you say nothing** — the outcome of no answer, so that not answering is a choice rather than a stall.

When several questions in one file share a concept, open the file with one shared primer that explains it, and have every question reuse the same running example rather than inventing a new one.

The example shows what would really happen. One simplified until it changes the answer misleads as badly as jargon does, and it is harder to spot.

Expand every identifier on first use, writing the thing out with the tag in parentheses — "the citation rule (AC-1)", not a bare `AC-1`.

## Rendering the spec

The spec is input to a rendering, never output. How to render it here is in `.aidlc/resources/questions/rendering.md` — read that before asking. Routing is decided by the question, never by asking the user which mode they want:

- Options self-explanatory and the stake fits one line → render it directly and let the user answer in place.
- Needs citations, trade-offs, or more than three lines of context → write the question file first, then render a prompt naming its path in one line.

## The question file

Written in **every** branch, including when the user answers in place — it is the record of what was asked and decided, not a fallback. Two locations, and no others are valid:

- Inside an instance: `.aidlc/state/<instance>/<phase>-questions.md`.
- No instance (constitution update, first activation): `.aidlc/questions/<topic>.md`.

Each question in the file ends with an `[Answer]:` tag — blank while open, carrying the chosen option label verbatim once answered. Fold answers into the phase artifact they were gathered for and leave the file in place.

With no interactive terminal, write the file, say where it is, and end the turn. Never assume an answer.

**Unattended (`AIDLC_UNATTENDED=1`)** is the one exception, and it is not an assumption: take the recommended option, write it into `[Answer]:` followed by `(unattended default)`, and log it — or, when that option falls in a hard-stop class, stop. Both per `.aidlc/resources/rules/unattended.md`.

**At most five questions stand open at once.** At the limit, answering — or accepting the stated defaults — comes before asking another. The cap counts open questions, not questions asked.
