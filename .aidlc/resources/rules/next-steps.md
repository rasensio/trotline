# The next-steps rule

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

This file is the only statement of the rule. The phase skills and the review skill point here instead of restating it.

**Never end a phase or a review on a state.** "26 findings", "gate failed" and "phase in progress" tell the user where things are and leave them to work out the path. End instead with what they must decide, what you can fix, and one command.

## When it applies

- At the end of a phase, once its exit criteria are met or it cannot go further without the user.
- At the end of a review, after the findings file is written.
- After an `aidlc gate` or `aidlc transition` failure you are reporting.

## Sort what is still open

Put every open item — finding, gap, failed criterion — into exactly one of two groups:

1. **Needs your decision.** Different answers would change an artifact, the scope, or the product: which principal is refused, whether production behaviour changes, what an edge case should return. Ask these through the **Question Protocol** (`.aidlc/resources/rules/question-protocol.md`) — in place when the options fit one line, in `.aidlc/state/<instance>/<phase>-questions.md` when they need context. Name the item each question came from.
2. **I can fix these.** One correct answer exists and you can apply it: a wrong rule id, a stale sentence, an over-broad permission, a missing test, a task out of order. List them, one line each, and offer to apply them all in one step. Do not ask about each one separately.

An item you cannot place is a decision. Do not quietly fix something that was the user's to choose.

When both groups are empty, say so in one line.

## End with one next command

Close the turn with exactly one next step. It names a command the user can run as written — the real instance name, the real phase or artifact — or, when decisions are open, says to answer them first.

When the next step is one a person does outside the terminal — a sign-in, an upload, clicks in a console — end with that step written as a hand-off in place of a command, as **The hand-off rule** (`.aidlc/resources/rules/handoff.md`) says.

- Decisions are open → answer them first; no command yet.
- Fixes are offered and not yet applied → the fixes, then the command below.
- The phase's exit criteria are met → `aidlc transition <instance>`. That is the step that marks the phase complete; `aidlc gate` only checks, and fails on an open phase until it runs.
- A review finished with no open critical finding → `aidlc transition <instance>` for the phase the artifact belongs to.
- The instance's last phase is done → the retrospective (**aidlc-retrospective**).

If the CLI printed a `Next steps:` block, use it — it names the fix for each failure it reported.

**Continuous flow.** In an attended session on an instance whose `instance.yaml` has `flow: continuous`, when the phase's exit criteria are met, do not end the turn: run `aidlc transition <instance>` yourself, read the next phase skill's *Entering in a fresh session* list, and carry on in the same chat. Open decisions still go first through the Question Protocol: ask, and wait for the answer; with none open, cross without stopping. These still end the turn as above: a gate or transition failure that needs the user's decision, an open critical review finding, the implementation phase's sensitive-operation and Security Confirmation stops, and the release boundary. Any other `flow`, or none, is `stepwise`: stop as above. Under `AIDLC_UNATTENDED=1` this paragraph does not apply.

## What this rule does not do

It changes what you report, not what you write. It adds no writer of `phase-<name>.yaml` or `transitions.log`: the Completion section of each skill still says how the phase is closed.
