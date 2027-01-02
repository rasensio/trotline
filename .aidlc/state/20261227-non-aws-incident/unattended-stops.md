# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked today's behaviour in the code. There are three AWS incidents and not two, as the item says.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. What a careless agent is — careless-agent-meaning

**Source:** `roadmap-item.md`, "What success looks like"
**Instruction:** "A bundle and answer key exist that a careless agent would fail."
**Decided:** a careless report names the most visible activity of the attacker, blames the innocent user and names no gap. It must fail. Leaving out the gaps alone must fail too. Blaming the innocent user alone must lower the score and be named, but does not have to fail.
**Type:** interpretation
**Why:** the scorer gives that one mistake two points in one of four scores, and a change to the scorer is outside the item. To switch, raise the threshold for analytical accuracy in the key until that mistake alone fails, and change AC-16.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 3. Numbers for a realistic incident — realistic-incident-numbers

**Source:** `roadmap-item.md`, acceptance criterion 1 and "Cost and risk"
**Instruction:** "The main risk is an incident that is too easy."
**Decided:** at least five linked event types in three tactics for the attacker, eight normal users on three days, nine of ten records not the attacker's, and an innocent user who shares two traits with the attack.
**Type:** interpretation
**Why:** without numbers nobody can test whether the attack is hidden in normal activity. To switch, change the numbers in AC-3 to AC-5.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 4. A person reads the answer key before the merge — person-reads-key

**Source:** aidlc-requirements, Exit criteria; `requirements-questions.md`, question 1; `roadmap-item.md`, "Challenge"
**Instruction:** "A risk or note in `requirements.md` whose check is a person's review is an open decision"
**Decided:** option A: the pull request waits until a person has read the key.
**Type:** open-question
**Why:** it holds only the merge and is easy to undo. The next item in the backlog runs the agent on this incident, so a later check could come too late. To switch, answer the question with B or C.
**Check:** Once the pull request is open, open `/Users/rodrigo/projects/trotline-20261227-non-aws-incident/evaluation/answer-keys/larkfield-incident.json` in an editor (no sign-in is needed; the same file is under "Files changed" in the pull request) and read the attacker, the innocent user, the techniques, the severity and the gaps, with the story in `/Users/rodrigo/projects/trotline-20261227-non-aws-incident/evidence/larkfield-incident/README.md` beside it. Pass: you agree with each answer, and the case does not look too easy to you; otherwise say which entry is wrong or what gives the answer away. The code review found no wrong answer, and left four points for you, because a change to the key after the evidence should be a person's choice:
- **The reason why `tomas.lindqvist` is innocent** (`mustNotFlagAsMalicious`) gives two facts that are also true of the attack: known applications, and a session with a passed factor check. The other facts do tell them apart: the office, the same browser, and the new factor used in the office. The reason is not scored. Pass: you can leave it so.
- **Some words that earn a gap are loose** (`visibilityGaps`, `keywords`): "not recognized", "second password reset", "whose password" and "application logs". A report can use them without naming the gap. "not recognized" and "application logs" are worth 33 of 100 points each in the score for gaps, and "second password reset" or "whose password" 17. All together reach 83, and 75 is enough to pass, so a report that names no gap could pass this score by chance. "application logs" is also an expected remediation. The two sample reports are not affected. Pass: you can live with that; otherwise say which words to drop.
- **The application name `Fileharbor`** is also the name of an empty project on GitHub. The key calls the application `confirmed-unauthorized`, which means that the attacker opened it. Pass: you can leave it so; otherwise say that it needs another name, which changes the key.
- **Five people who forget their password** (`clara.novak`, `hanna.brandt`, `jonas.weber`, `ruth.adeyemi`, `samir.patel`) had signed in with it earlier the same day. An agent could find that suspicious, and the key does not say that they are innocent. Pass: you can leave it so; otherwise say so, and the log has to be written again.
**Review:** passed 2027-01-02T01:21:56.973Z at 24327e1b076b0b8fb823c08d216866e1b7a7c833 (by Rodrigo Asensio in the autopilot watcher): Rodrigo, 2027-01-02: "I agree with the answers, merge #51". Rodrigo judged the incident and the correct answers from a plain summary of the key that Claude wrote (the attack, the severity, the victims, the innocent user and the gaps), after the phrase "not recognized" was taken out on Rodrigo's choice. Claude compared the attacker's and the innocent user's records in the log with the key and found no difference.

## 5. The session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** completed the requirements phase, committed, and ended the session.
**Type:** default
**Why:** autopilot starts a fresh agent for the design phase.

## 6. The session ends after the design — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the design phase only, commit on this branch, and stop."
**Decided:** completed the design phase, committed, and ended the session. The design adds no open decision: the one in entry 4 stays open.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 7. All tasks run in one session — task-agents-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Recommend per `task_agents` in `.aidlc/config.yaml`: **One agent per task** if `per-task`, else **One session**."
**Decided:** one session. `task_agents` is not set, and neither the prompt nor the roadmap item names a mode.
**Type:** default
**Why:** it is the recommendation of the rule, and it changes only how the work is done.

## 8. The session ends after the implementation — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the implementation phase only, commit on this branch, and stop."
**Decided:** completed the implementation phase, committed, and ended the session. The implementation adds no open decision: the one in entry 4 stays open.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 9. The session ends after testing — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the testing phase only, commit on this branch, and stop."
**Decided:** completed the testing phase, ran the transition to review, committed, and ended the session. Testing adds no open decision: the one in entry 4 stays open.
**Type:** default
**Why:** the prompt names one phase, and autopilot starts the next one.

## 10. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of its upstream.

## 11. No blog post files — no-release-blog

**Source:** launch prompt, and aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none, and said so in `deployment-record.md`.
**Type:** interpretation
**Why:** the repository has no blog folder, and the deployment records of earlier instances say that this project does not write them.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 12. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** completed the review phase, committed, and ended the session. Nothing was pushed, merged or released. The decision in entry 4 stays open.
**Type:** default
**Why:** whatever runs the agent owns the pull request and the release.
