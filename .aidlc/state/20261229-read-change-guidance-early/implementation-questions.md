# Implementation questions

## 1. Does the task go to its own agent, or does this session do it?

**What it is:** the one task in `tasks.md` can be done in this session, or by a fresh agent with a second one that reviews it.
**Why it matters:** separate agents cost about twice the tokens.
**What the repo already says:** `.aidlc/config.yaml` sets no `task_agents`, and neither the prompt nor `roadmap-item.md` names a mode. Then `.aidlc/resources/rules/task-agents.md` recommends one session.

- **One session** (recommended): there is only one task, and the design gives its full text.
- **One agent per task**: a second agent reviews the task before it counts as done.

**If you say nothing:** one session.

[Answer]: One session (unattended default)
