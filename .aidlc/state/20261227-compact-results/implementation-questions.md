# Implementation questions

## 1. Does each task go to its own agent, or does one session do them all?

**What it is:** the nine tasks in `tasks.md` can be done one after another in this session, or each by a fresh agent with a second one that reviews it. For example, T3 would then be written by one agent and checked by another.
**Why it matters:** separate agents cost about twice the tokens. One session keeps what it learned in earlier tasks.
**What the repo already says:** `.aidlc/config.yaml` sets no `task_agents`, and neither the prompt nor `roadmap-item.md` names a mode. Then `.aidlc/resources/rules/task-agents.md` recommends one session.

- **One session** (recommended): every task runs here. Most tasks change `tools/src/tools.ts`, so what one learned helps the next.
- **One agent per task**: a second agent reviews each task before it counts as done.

**If you say nothing:** one session.

[Answer]: One session (unattended default)
