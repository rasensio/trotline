# Implementation questions

## 1. One session or one agent per task?

- **The decision:** Does one session do all four tasks, or does a fresh agent do each task and a second one review it?
- **What it is:** a way of working. With one agent per task, T1 (the catalog data) would go to an agent that knows only T1, and another agent would check its diff before T2 (the prompt) starts.
- **Why it matters:** it changes the cost and who checks each task. It does not change what is built.
- **What the repo already says:** `.aidlc/config.yaml` has no `task_agents`. The launch prompt and `roadmap-item.md` name no mode.

1. **One session** (recommended) — every task runs here, and the review phase checks the whole change. It is cheapest, and T1 to T3 all add to the same test file.
2. **One agent per task** — each task gets its own reviewer, for about twice the tokens.

**If you say nothing:** One session.

[Answer]: One session (unattended default)
