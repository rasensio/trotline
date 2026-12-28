# The constitution rule

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

This file is the only statement of the rule. Other skills point here instead of restating it, so there is no second copy to drift.

When `.aidlc/context/constitution.md` exists, read it before shaping work. It records what this repo owns (`IN-<n>` entries) and what it must never do (`NOT-<n>` entries), each citing the vision statement it was derived from. **If the work in front of you crosses a prohibition, name that prohibition by its id and say plainly that it does, before going further.** The user may still choose to proceed, or to amend the constitution — but the crossing gets stated out loud at the start rather than discovered in review.

Once the user has chosen, record it in the instance: append one line to `.aidlc/state/<instance>/constitution-crossings.md` — `- NOT-<n>: exception | amend — <reason> — <YYYY-MM-DD>`. "exception" proceeds for this instance only; "amend" changes the entry through the **aidlc-constitution** skill's "Amending from work" section. Without the line, a prohibition waived five times looks the same as one never touched. A crossing found outside any instance, such as at roadmap triage, has nowhere to go and is not recorded. The retrospective reads these lines.

The constitution never fails a gate and never blocks a transition; its whole force is that somebody read it out at the right moment. An absent file is a normal state, not a gap to fill — it is written by the **aidlc-constitution** skill, from a vision document or, when there is none, from the user's answers to five questions.
