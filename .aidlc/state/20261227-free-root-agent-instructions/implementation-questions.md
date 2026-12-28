# Implementation questions

## 1. Should each task go to its own agent?

**What it is.** The tasks can all be done in this session, or each can go to a fresh agent with a second agent reviewing it. For example, T4 (the stale-prompt test) would be written by one agent and checked by another.

**Why it matters.** Separate agents cost roughly twice as much, and give each task an independent check before it is ticked.

**What the repo already says.** `.aidlc/config.yaml` does not set `task_agents`, and `roadmap-item.md` names no mode. `.aidlc/resources/rules/task-agents.md` recommends one session in that case.

- **A. One session (recommended).** All tasks are done here. The review phase still checks the whole change from a fresh session.
- **B. One agent per task.** Each task is reviewed separately before it is ticked, at about twice the cost.

**Why A:** it is the rule's default for this repository, and the four tasks are small and depend on each other.

**If you say nothing:** A.

[Answer]: A. One session (unattended default)
