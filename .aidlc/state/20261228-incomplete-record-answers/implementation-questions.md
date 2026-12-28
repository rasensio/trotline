# Implementation questions

## 1. Should each task go to its own agent?

`.aidlc/config.yaml` does not set `task_agents`, and neither the prompt nor `roadmap-item.md` names a mode. `.aidlc/resources/rules/task-agents.md` recommends one session in that case.

- **A. One session (recommended).** The four tasks are done here, in order. The review phase still checks the whole change from a fresh session.
- **B. One agent per task.** A second agent reviews each task before it is ticked, at about twice the cost.

[Answer]: A. One session (unattended default)
