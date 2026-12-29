# Implementation questions

## 1. Does each task go to its own agent, or does one session do them all?

**What it is:** the two tasks in `tasks.md` can be done one after another in this session, or each by a fresh agent with a second one that reviews it.
**Why it matters:** separate agents cost about twice the tokens. One session keeps what it learned in the first task.
**What the repo already says:** `.aidlc/config.yaml` sets no `task_agents`, and neither the prompt nor `roadmap-item.md` names a mode. Then `.aidlc/resources/rules/task-agents.md` recommends one session.

- **One session** (recommended): both tasks run here. They are small, and the second uses the first.
- **One agent per task**: a second agent reviews each task before it counts as done.

**If you say nothing:** one session.

[Answer]: One session (unattended default)
