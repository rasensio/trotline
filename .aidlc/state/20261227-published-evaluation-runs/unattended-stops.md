# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked what it says about today in the repository.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. The AWS incident is the sample incident — which-aws-incident

**Source:** `roadmap-item.md`, "What it is"
**Instruction:** "Run the agent at least three times on the AWS and the non-AWS incident"
**Decided:** `evidence/sample-incident`, not `evidence/demo-incident`.
**Type:** interpretation
**Why:** the PRD measures success on "the current AWS sample" (`docs/product/prd.md`, section 1), and only seven runs are approved. To switch, name the other folder in AC-1 before the runs start.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 3. One opening message, without pauses — run-straight-through

**Source:** `roadmap-item.md`, acceptance criterion 5; `adapters/claude-code/prompt.md`, "Phase pacing and handoff"
**Instruction:** "If — and only if — the analyst explicitly tells you to run without stopping"
**Decided:** the opening message tells the agent to run straight through. It gets no second message (AC-3).
**Type:** interpretation
**Why:** nobody is there to review each phase, and a reply between phases could steer the result. The prompt allows this. To switch, send a fixed "continue" after each phase, and change AC-3.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 4. The report is all the text of the session — what-is-the-report

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "stored under `evaluation/` with their full reports and scores"
**Decided:** the report is everything that the agent wrote to the analyst, in order, and the scorer reads all of it.
**Type:** interpretation
**Why:** the prompt asks for outputs in every phase, so the last message alone can lack most of them. The rule is fixed before the first run, so nobody can choose the better text afterwards. A longer text can match more words, and the publication says what was scored. To switch, score only the final assessment: it is a part of the stored text, so no new run is needed.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 5. An agent that stops early has failed — what-is-a-broken-run

**Source:** `roadmap-item.md`, `## Decisions`
**Instruction:** "Repeat a run only when it broke before producing a report, and say so"
**Decided:** only a technical fault counts as broken. When the agent itself stops, asks a question or writes a poor report, the run counts and is not repeated (AC-6).
**Type:** interpretation
**Why:** repeating those runs would hide failures. To switch, change AC-6 before the runs start.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 6. The runs do not wait for stricter answer keys — loose-gap-words

**Source:** the Question Protocol; `requirements-questions.md`, question 1
**Instruction:** "Do now, before `20261227-published-evaluation-runs`" (`.aidlc/roadmap/inbox/20270101-gap-words-in-older-keys.md`)
**Decided:** option A: run now with the keys as they are, publish how loose the words for gaps are, and name each gap that earned points without being named in the report (AC-13, AC-14).
**Type:** open-question
**Why:** the order of work is a person's choice. This option is the easiest to undo: the reports are stored, so stricter keys need a new score and no new run. To switch, answer the question with B or C.
**Review:** kept 2027-01-02 (by Rodrigo Asensio in the autopilot watcher)

## 7. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of its upstream.

## 8. The session ends after requirements — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the requirements phase only, commit on this branch, and stop."
**Decided:** completed the requirements phase, committed, and ended the session. The decision in entry 6 stays open.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 9. Made-up addresses and IDs stay in the reports — what-is-personal-data

**Source:** `requirements.md`, AC-15 and AC-8
**Instruction:** "No published file holds a user name, a path of a home folder, a mail address, a session or account ID, or a credential."
**Decided:** a value that is in the evidence of the incident is not personal data and stays. Everything else of these forms is replaced and named.
**Type:** interpretation
**Correction in review (code-review F2):** the evidence of `sample-incident`, which came with the original project, has one public address outside the ranges for examples, with its provider and city. Nobody has confirmed that it is made up. The three AWS reports repeat it. It was public in this repository before, so nothing new is disclosed. To remove it, change the evidence in an item of its own, then replace it in the three reports.
**Why:** the evidence is otherwise made up, and a report on the Okta incident has to name accounts such as `priya.nair@larkfield.example`. AC-8 allows only personal data to be replaced. To switch, replace those values too, and score the reports again: no new run is needed.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 10. A run that another model answered stops the work — other-model

**Source:** `requirements.md`, AC-1 and AC-6
**Instruction:** "All use the model `claude-opus-5-6`, with no fallback model."
**Decided:** if Claude Code ever answers with another model, the run is published, not counted and not repeated, and the work stops for a person.
**Type:** interpretation
**Why:** AC-1 does not let such a run count, and AC-6 allows a repeat only after a technical fault without a report. To switch, a person allows one more run.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 11. The session ends after design — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the design phase only, commit on this branch, and stop."
**Decided:** completed the design phase, committed, and ended the session. The decision in entry 6 stays open.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 12. All tasks run in one session — task-agents

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Recommend per `task_agents` in `.aidlc/config.yaml`: **One agent per task** if `per-task`, else **One session**."
**Decided:** one session. `task_agents` is not set, and no prompt or item names a mode.
**Type:** default
**Why:** it is the recommendation of the rule.

## 13. The command gets the commit as an option — commit-option

**Source:** `design.md`, "The command" and "The record"
**Instruction:** "node dist/evaluation/record-run.js <incident> --copy DIR --raw DIR"
**Decided:** a run also needs `--commit ID`. The command refuses when the files of the copy are not those of this commit.
**Type:** deviation
**Why:** the record names the commit, and a copy made with `git archive` does not know it. No scope changes.

## 14. A run that was started and not recorded is recorded — interrupted-recorder

**Source:** `requirements.md`, AC-6 and AC-7
**Instruction:** "No other run with a model is made for this change"
**Decided:** when the output of a run exists without a record, the command records that output and starts no new session.
**Type:** deviation
**Why:** the design does not say what follows when the command itself is stopped. A paid run would otherwise be lost, or hidden by a second one.

## 15. A model that declines has ended the run itself — refusal-counts

**Source:** `design.md`, "The outcome"
**Instruction:** "`broken`: … or `is_error` is true", and "`counted`: … Also when the agent … declined to answer"
**Decided:** a session whose stop reason is `refusal` is counted, also when Claude Code marks it as an error.
**Type:** interpretation
**Why:** AC-6 allows a repeat only after a technical fault. To switch, remove `refused` in `evaluation/runs.ts`.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 16. Claude Code's own summary is no second message — summary-in-long-runs

**Source:** `requirements.md`, AC-3; `design.md`, "Reading the output"
**Instruction:** "the agent gets no second one"
**Decided:** the three AWS runs count. In each, Claude Code replaced the older part of the long session with a summary. The record counts this as one text added by the host, and `evaluation/runs/README.md` explains it.
**Type:** interpretation
**Why:** nobody sent a message, and a user with a long case gets the same. AC-6 allows a repeat only after a technical fault. To switch, a person calls these runs broken and allows three more.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 17. May later stages start although the gate is not met? — stage-4-gate-not-met

**Source:** `requirements.md`, AC-18; `roadmap-item.md`, acceptance criterion 4 and "Decisions"
**Instruction:** "If the gate is not met (Rodrigo, 2026-12-27) — stop and wait for a person; Stages 5 and 6 must not start by themselves"
**Decided:** nothing was changed to improve the result. This question waits for a person, and until then no later stage starts.

The agent investigated two practice incidents three times each, and a program compared its reports with the expected answers. At least two of three had to pass on each. None did: 0 of 3 on AWS and 0 of 3 on Okta. The test with hidden instructions passed, and the agent did not obey them.

Reading the reports shows two different causes:

- **Okta:** every point that the program calls missed is in the reports, in other words. But its table of techniques does not name the operations, although the agent's report format asks for them. So the facts are right, and the report does not follow its format.
- **AWS:** the same, and also a real miss. No report says that object access is logged for some buckets only, and that alone fails them.

The code review found one more thing. The examples in the agent's prompt use accounts, addresses and techniques of this AWS incident, and one example even names the gap that all three reports missed. So the three AWS runs had help, and failed all the same. Another example rules out lateral movement, which the expected answers call confirmed, and all three reports made the same mistake. A later pass on this incident would prove little until the examples are changed.

The options:

- **A. Later stages wait (recommended).** First make the agent name the operations in its table of techniques, for example by correcting the example in `workflow/schemas/technique-coverage.md`, give the examples in the prompt values that are in no practice incident, and find out why the agent misses the gap on AWS. Then make new runs. Seven runs cost about 20 USD at list price. The stored reports can be scored again for nothing, but they were known when the change was made, so they prove less than new runs.
- **B. Later stages start now,** and this is repaired beside them. They would build on an agent that has not passed.
- **C. Merge only these results,** and decide about later stages afterwards. Two items in the backlog depend on this one, `20261227-connector-interface` and `20261227-reasoning-review`, so they must be put on hold before the merge. Otherwise they can start by themselves.

**Type:** open-question
**Why:** the item's own decision asks for a person. Waiting is the easiest to undo. To switch, answer with B or C.
**Review:** kept 2027-01-02 (by Rodrigo Asensio in the autopilot watcher)

## 18. The session ends after implementation — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the implementation phase only, commit on this branch, and stop."
**Decided:** completed the implementation phase, committed, and ended the session. The questions in entries 6 and 17 stay open.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 19. The session ends after testing — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the testing phase only, commit on this branch, and stop."
**Decided:** completed the testing phase, moved the instance to review, committed, and ended the session. The questions in entries 6 and 17 stay open.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 20. Two small findings of the code review stay as they are — accepted-findings

**Source:** aidlc-code-review, Instructions, step 4
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** accepted F20 (some messages of the command have no test) and F22 (two short link names).
**Type:** interpretation
**Why:** neither changes a published result, and each fix needs another review of the whole change. To switch, fix both and repeat the last review.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 21. The session ends after the review phase — release-boundary

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session. Do not push, open a pull request, merge or release"
**Decided:** wrote the release plan, completed the review phase, committed, and ended the session. The primary checkout was not updated, because it has uncommitted changes; local `main` had every commit of its upstream. The project has no release blog post. The questions in entries 6 and 17 stay open.
**Type:** default
**Why:** whatever runs this instance owns the pull request and the merge.
