# The unattended rule

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

This file is the only statement of the rule.

Unattended mode is on exactly when the environment variable `AIDLC_UNATTENDED` is `1`. The launch prompt says so (`AIDLC_UNATTENDED=1`); run `printenv AIDLC_UNATTENDED` only when the prompt does not say, since a preset may refuse it. Otherwise every skill behaves as written. Nobody answers in this mode, so every place a skill would stop for a person has one outcome:

- **Default and log** — take the named default, log it, carry on.
- **Decide and log** — choose inside the item's scope, log a typed entry, carry on.
- **Hard stop** — log it, park the item, release the claim, end the session.
- **Release boundary** — the normal end of an unattended run. Not a hard stop, and the item is not parked.
- **Review boundary** — a planned stop for a person's review, part way through. Not a hard stop, and the item is not parked.

A situation no stop below covers is decided and logged when its choice lies inside the roadmap item's "What success looks like". Outside it, or in a hard-stop class, it is a hard stop: guessing about scope is what this mode exists to prevent.

## The log

Append one entry per default, decision or hard stop to `.aidlc/state/<instance>/unattended-stops.md`: a `## <n>. <title> — <slug>` heading, then **Source:** (skill and section, or rule), **Instruction:** (the exact text), **Decided:** (the default, the choice, or "hard stop"), **Type:** (`default` for a listed stop or a hard stop; for a decision, `interpretation` — how an unclear requirement was read, `deviation` — a design detail not followed that changes no scope and no chosen option, never a departure, or `open-question` — needs a person), **Why:** (why it is safe, or which hard-stop class). A Question Protocol answer also carries `(unattended default)` in its `[Answer]:` — how a reviewer finds every choice nobody made. An `open-question` builds the option easiest to undo, says how to switch, and still reaches a pull request, which autopilot does not merge until a person has answered.

## Waiting for a command

Unattended, the end of the turn is the end of the session, and a command still running dies with it. Run a long command in the foreground, or poll it inside the turn until it ends. Never end the turn while it runs, or to wait for a wakeup or a notification.

This binds unattended agents. The one exception is the attended session watching an autopilot run (`aidlc-autopilot`): it ends its turn to wait for `aidlc autopilot wait --pending`.

## Hard stop

Always a hard stop:

1. Crossing a prohibition in `.aidlc/context/constitution.md`.
2. Deleting or overwriting data this session did not create.
3. Changing authentication, secrets, permissions or CI tokens, or handling real credentials.
4. Growing scope beyond the roadmap item's "What success looks like".

To stop:

1. Append the log entry, with a person's step as a hand-off (`.aidlc/resources/rules/handoff.md`).
2. Run `aidlc roadmap park <instance> --reason "<slug>: <one line>"`. Asked before parking (launch prompt): add that file's ask fields instead.
3. Run `aidlc release <instance>`.
4. End the session. Commit nothing more; try no other route to the same outcome.

## The release boundary

The release phase precedes deployment: review if it follows testing, else testing. At its end, write the deployment record's release plan and end the session. Do not push, open a pull request, merge or release: whatever runs the agent owns those, and two actors on one release lane is how two releases collided on 2026-10-01.

## The review boundary

`AIDLC_PAUSE_AFTER` is a comma-separated list of phase names, set by whatever runs the agent and stated in its launch prompt: `AIDLC_PAUSE_AFTER=<list>`, or in words when empty. Run `printenv AIDLC_PAUSE_AFTER` only when the prompt does not state it. Empty, or unset when `printenv` runs, names none, and every phase boundary is the `phase-end-turn` default: carry on. A list read from neither — the prompt is silent and `printenv` is refused — names every phase: each completed phase is a review boundary. A wait costs less than a skipped review.

When it names the phase that just completed, that boundary is a **review boundary**. A person reads the artifact and approves it; the run carries the work on afterwards, in a later session. So:

1. Append the log entry.
2. Commit on the instance branch. Never push, open a pull request, merge or release.
3. Run `aidlc release <instance>` — a review can outlast the claim's 60-minute staleness, and the next session must not find a claim it has to override.
4. End the session. Do **not** park the item: it is waiting, not failed.

The phase is still completed and transitioned first, so the next session resumes from the next phase.

## Every known stop

Each bullet begins with its one outcome; a condition after it is part of the rule.

- `entry-menu` — **default and log**: route to what the prompt names.
- `instance-name-taken` — **hard stop**: another session's work or an abandoned start, indistinguishable from here.
- `template-choice` — **default and log**: what the item or prompt names, else `defaults:` in `.aidlc/config.yaml`.
- `worktree-hand-off` — **default and log**: when the prompt says to continue, continue in the worktree.
- `roadmap-move-uncommitted` — **default and log**: leave it uncommitted; the caller commits.
- `roadmap-item-unlinked` — **default and log**: use `aidlc start --roadmap-item`; never move the item by hand.
- `requirements-input` — **default and log**: read `roadmap-item.md`; with neither it nor an ideation artifact, hard stop.
- `open-question` — **default and log**: the recommended option, marked `(unattended default)`; if it is a hard-stop class, hard stop — never another option.
- `requirements-confirmation` — **hard stop** when the requirements exceed the roadmap item; inside it, nothing is confirmed or logged.
- `design-confirmation` — **hard stop** when the design exceeds the roadmap item; inside it, nothing is confirmed or logged.
- `phase-end-turn` — **default and log**: continue into the next phase, unless `AIDLC_PAUSE_AFTER` names the phase just completed, which is a review boundary, or the launch prompt names one phase: end when it completes, at the release boundary for the release phase and deployment.
- `review-boundary` — **review boundary**: `AIDLC_PAUSE_AFTER` names the phase just completed.
- `fresh-session` — **default and log**: continue; the runner decides where sessions start.
- `own-change-revert` — **default and log**: reverting this session's own change, after keeping a copy.
- `generated-output-discard` — **hard stop**: discarding output this session did not write.
- `sensitive-operation` — **hard stop**: deletions, infrastructure, permissions, credentials — except `own-change-revert`.
- `shared-state-prune` — **default and log**: it removes only entries whose worktree is gone and branch merged or deleted; log the names it prints.
- `commit-incrementally` — **default and log**: on the instance branch only; never `main`, never push.
- `testing-security` — **hard stop**: production-like environments, real credentials, destructive operations.
- `platform-unknown` — **default and log**: carry on; the runner sets `AIDLC_AGENT`.
- `release-boundary` — **release boundary**: completing the release phase.
- `departs-from-agreed` — **hard stop**: design or implementation cannot keep to what was agreed (`.aidlc/resources/rules/departures.md`); keeping to it is no stop.
- `caused-by` — **hard stop**: the bugfix `caused_by` question; only a person names which instance caused a bug.
