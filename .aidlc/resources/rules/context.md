# The context rule

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

This file is the only statement of the rule. Every phase skill points here instead of
restating it, so there is no second copy to drift — and so the rule does not itself
become resident bytes in seven places.

**A phase boundary is where you start a fresh session.** Not a suggestion about tidiness:
91% of what a lifecycle run costs is re-reading the conversation it is already carrying,
and that carry only grows. Measured across 20,920 attributed records, average context per
unit of work runs 80k tokens in ideation, 164k in requirements, 259k in implementation,
395k in deployment and 791k in maintenance. Deployment is the most expensive phase in the
lifecycle — more than implementation — not because it does more, but because it runs last
and inherits everything before it. The one phase that reliably starts fresh does
comparable work at 76k.

Three things follow:

1. **Cross a phase boundary in a new session** whenever the platform allows it. The
   lifecycle is designed for this: state lives in files, not in the conversation. The one
   exception is an instance whose `flow` is `continuous`: it crosses in the same chat, as
   **The next-steps rule** says, and `aidlc cost context` is still reported at each
   boundary, as information only.
2. **Re-read only what the phase you are entering names.** Each phase skill lists exactly
   that under *Entering in a fresh session*. The list is the whole list — an artifact not
   on it is not needed to start, and reading it "for context" is the charge this rule
   exists to avoid.
3. **Check the budget when you are unsure**: `aidlc cost context` reports the context this
   session is carrying against a budget (default 150,000 tokens, configurable as
   `cost.context_budget_tokens`). It reads the transcript, so it answers before any cost
   capture has run.

**The budget never fails a gate and never blocks a transition.** Its whole force is that
somebody read it out at the right moment — the same force the constitution has, and for
the same reason. Going over budget is information, not a violation: a long
implementation phase may legitimately exceed it. What is not legitimate is carrying
requirements' conversation into deployment because nobody stopped to notice.

A caveat worth stating, because it decides whether the rule is worth following: a fresh
session re-reads some of what it would otherwise still hold, and that spends back part of
the saving. Every phase list below is bounded for exactly that reason. If re-reading turns
out to cost more than a third of the saving, the threshold should move — measure it rather
than assuming either way.
