# Implementation questions

## 1. Should each task go to its own agent, or should one session do them all?

- **What it is:** with one agent per task, a fresh agent writes T1, a second one reviews it, and so on for all six tasks. With one session, the same agent does T1 to T6 in a row.
- **Why it matters:** separate agents give an independent check of each task, for about twice the tokens.
- **What the repo says:** `.aidlc/config.yaml` does not set `task_agents`, and `roadmap-item.md` names no mode. `.aidlc/resources/rules/task-agents.md` recommends one session in that case.
- **Options:** One session (recommended: the rule's default, and the review phase still checks the whole change); One agent per task.
- **If you say nothing:** one session.

[Answer]: One session (unattended default)
