# Implementation questions

## 1. Who carries out the tasks?

**What it is:** the five tasks in `tasks.md` can be done one after another in this session, or each by a fresh agent with a second one that reviews it.
**Why it matters:** one agent per task costs about twice the tokens.
**What the repo says:** `.aidlc/config.yaml` does not set `task_agents`. Neither `roadmap-item.md` nor the launch prompt names a mode.
**Options:** One session (recommended: the tasks are small and share the same files) / One agent per task.
**If you say nothing:** One session.

[Answer]: One session (unattended default)
