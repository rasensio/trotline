# Implementation questions

## 1. One session or one agent per task?

- **The decision:** Does one session do all six tasks, or does a fresh agent do each task and a second one review it?
- **What it is:** a way of working. It does not change what is built. For example, T1 is either written here, or by one agent and then checked by another.
- **Why it matters:** it changes the cost and who checks each task.
- **What the repo already says:** `.aidlc/config.yaml` has no `task_agents`. The launch prompt and `roadmap-item.md` name no mode.

1. **One session** (recommended): every task runs here, and the review phase checks the whole change. It is cheapest, and the texts are already written in `design.md`.
2. **One agent per task**: each task gets its own reviewer, for about twice the tokens.

**If you say nothing:** One session.

[Answer]: One session (unattended default)
