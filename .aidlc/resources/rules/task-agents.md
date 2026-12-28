# The task-agents rule

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

This file is the only statement of the rule.

**One agent per task** hands each task in `tasks.md` to a fresh agent, then has a second fresh agent review it. Its author never decides it is done. It is off unless chosen.

## When it is offered

Only for an instance with a task-bearing `tasks.md`, and only where the platform's entry for the skill says sub-agents are available — a line at the top of the loaded skill file. Without it, every task runs in the session.

## Choosing, once per instance

**One session** — every task runs here; cheapest; later tasks inherit earlier context. **One agent per task** — roughly twice the tokens.

Recommend per `task_agents` in `.aidlc/config.yaml`: **One agent per task** if `per-task`, else **One session**. The starting prompt or `roadmap-item.md` asking for the other wins. An `[Answer]:` already recorded is followed, never re-asked. Unattended, take the recommendation as the open-question default — so autopilot follows the repo.

Do not ask when `task_agents` is set, the prompt or `roadmap-item.md` names a mode, or an `[Answer]:` is recorded: take that mode, name it and its source in one line and in `code-complete.md`, and start. Otherwise ask, before the first task, through the **Question Protocol** (`.aidlc/resources/rules/question-protocol.md`) in `.aidlc/state/<instance>/implementation-questions.md`.

## The loop, task by task

Take open tasks in number order. For each one:

1. **Record where it starts.** `BASE=$(git rev-parse HEAD)`.
2. **Implement, in a fresh agent.** Give it only: the task line; the text of each criterion it cites, from `requirements.md`; the `design.md` sections it names; `.aidlc/context/style-guide.md`; the files it touches. Tell it:
   - change no test file that already exists unless the task's own text says to — add a new one;
   - do not edit `requirements.md` or `tasks.md`;
   - do not commit and do not tick the checkbox;
   - reply with the files it changed.
3. **Review, in a second fresh agent that edits nothing.** Use `aidlc-reviewer`, which cannot edit files (Claude Code: `subagent_type`; Codex: `spawn_agent`); where it is not loaded, tell a fresh agent to edit nothing. First run `git add --intent-to-add .`, so new files show in the diff. Then give the reviewer the same task line and criteria text, the output of `git diff $BASE`, and this command's output:

   ```
   git diff --name-status --diff-filter=MDR $BASE -- '*test*' '*spec*' .aidlc/state/<instance>/requirements.md .aidlc/state/<instance>/tasks.md
   ```

   It lists test and spec files, and the two files that define done, that the diff modifies, deletes or renames. Adding a test is never a flag. Tell the reviewer:
   - judge the diff against each cited criterion — met, or not and why;
   - every listed file is flagged; it fails the task unless the task's own text calls for that change — a loosened assertion, a skipped test, a narrowed criterion;
   - list by file and hunk each hunk neither the task line nor a cited criterion needs (a needed import or test traces) and each unasked-for option or abstraction; a behaviour change among them fails the task, a reformat alone does not;
   - reply `PASS` or `REJECT`, the reasons, and the flagged files and hunks with a verdict on each.
4. **On `REJECT`**, a new implementing agent, given the reviewer's reasons, fixes what is on disk; review again from the same `BASE`. **After a second `REJECT`**, stop handing the task out: finish it in this session and review it once more, or defer it in place with a dated reason.
5. **On `PASS`**, tick the task's checkbox and commit the task — one commit per task, on the instance branch.

## Waves

Adjacent open tasks carrying the same `(wave: <n>)` may be handed out at once, in this one checkout — never in separate worktrees. `BASE` is where the wave starts. Each task still gets its own reviewer, told which files its implementer reported, to judge within the shared diff; run the listing command once and give every reviewer its output. Commit task by task as each passes, staging only the files its implementer reported. A task failing twice holds up no other: it is finished in the session.

## The record

Add a `## Task reviews` section to `code-complete.md`, one line per task:

```
- T5: REJECT → PASS — attempts 2 — flagged: test/parser.test.ts (task asks to update it)
```
