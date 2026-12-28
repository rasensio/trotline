# Implementation questions

## 1. Does one session build all ten tasks, or does each task get its own agent?

**What it is.** The tasks in `tasks.md` can all be built in this session, or each one by a fresh agent, whose work a second agent then reviews.

**What the repo already says.** `.aidlc/config.yaml` has no `task_agents`, and neither the roadmap item nor the launch prompt names a mode.

- **A. One session (recommended).** Cheapest, and later tasks know what earlier ones did. The review phase still reads the whole change.
- **B. One agent per task.** Each task is reviewed on its own, for about twice the tokens.

**If you say nothing:** A.

[Answer]: A. One session (unattended default)
