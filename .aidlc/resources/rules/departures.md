# The departure rule

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

What was agreed is what gets built. Changing it is the owner's call, never the agent's.

## What a departure is

A change that narrows, widens or replaces what one of three sources says:

- an acceptance criterion or a scope boundary in `requirements.md`;
- the roadmap item the instance came from (`roadmap-item.md`);
- a person's recorded answer in a question file — an `[Answer]:` not marked `(unattended default)`.

A choice those sources leave open is not a departure: internal names, file layout, the order of work, how something is tested. Decide it and record it as usual; do not ask.

Before a decision is recorded, read it against the SHALL text of each criterion it touches — what that criterion says must happen: a decision that does what that text rules out is a departure, and one that only chooses within it is not.

Example: the user picked the Cockpit layout, and building the one-column Stream instead, because Cockpit is harder, is a departure. Calling the module `cockpit.ts` or `dashboard.ts` is not.

## What to do

Stop before the change is written — in design, before it reaches `design.md`; in implementation, before the code. Ask through the **Question Protocol** (`.aidlc/resources/rules/question-protocol.md`) in that phase's question file. Quote the source and what it says, and make keeping what was agreed one of the options.

A change the person accepts that alters a completed `requirements.md` goes through an amendment (**Amending a Completed Phase**, in the requirements skill), never a silent edit. A criterion changed to answer a review finding goes through an amendment too, never rewritten in place.

## Unattended

With `AIDLC_UNATTENDED=1`, build what was agreed, even when another option looks better. A run that cannot is the `departs-from-agreed` hard stop in `.aidlc/resources/rules/unattended.md`, never a logged `deviation`.
