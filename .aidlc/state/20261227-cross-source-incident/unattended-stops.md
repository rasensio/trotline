# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked today's behaviour in the code. Its statement that no incident needs two vendors is right.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The scorer gets a check for the link — scorer-requires-link

**Source:** `roadmap-item.md`, "What success looks like" and acceptance criteria 2 and 3
**Instruction:** "A report passes only if it links the same person's activity in both sources."
**Decided:** an answer key can name a required link, and the scorer fails a report without it, whatever its scores. The check is optional in a key and names no vendor.
**Type:** interpretation
**Why:** the item does not name the scorer, but its success cannot be reached without this: today a missing finding only lowers one of four scores. Results for the other incidents do not change (AC-25). To switch, drop AC-13 and AC-14, and raise the threshold for analytical accuracy in the key until a report without the link fails. Then other small mistakes fail a report too.

## 3. The names differ, and a second search is needed — two-names-two-searches

**Source:** `roadmap-item.md`, acceptance criterion 4 and "Challenge"
**Instruction:** "One search by actor finds the person's activity in both sources, or the documentation explains which second search is needed."
**Decided:** the second half. The AWS name does not contain the Okta sign-in name, the documentation explains the second search, and the missing join is recorded as a product gap.
**Type:** interpretation
**Why:** the item says that the gap is no reason to make the names match, and that a link which is too obvious is the main risk. Some real connections do put the mail address into the AWS name, and then one search is enough. To switch, give the AWS session the mail address as its name, and change AC-6, AC-8 and AC-9.

## 4. Numbers for a realistic incident — realistic-incident-numbers

**Source:** `roadmap-item.md`, acceptance criterion 1 and "Cost and risk"
**Instruction:** "The main risk is making the link between accounts too obvious."
**Decided:** three linked event types of the attacker in each log, eight other users in Okta and four other identities in AWS on three days, nine of ten records not the attacker's, two other people who are normally in both sources, one innocent person who shares two traits with the attack, and two facts that prove the link.
**Type:** interpretation
**Why:** without numbers nobody can test whether the attack and the link are hidden in normal activity. To switch, change the numbers in AC-2 to AC-5 and AC-7.

## 5. A person reads the answer key before the merge — person-reads-key

**Source:** aidlc-requirements, Exit criteria; `requirements-questions.md`, question 1
**Instruction:** "A risk or note in `requirements.md` whose check is a person's review is an open decision"
**Decided:** option A: the pull request waits until a person has read the key.
**Type:** open-question
**Why:** it holds only the merge and is easy to undo. To switch, answer the question with B or C.
**Check:** Once the pull request is open, open `/Users/rodrigo/projects/trotline-20261227-cross-source-incident/evaluation/answer-keys/wexcombe-incident.json` in an editor (no sign-in is needed; the same file is under "Files changed" in the pull request) and read the attacker, the two names of the stolen identity and the facts that link them, the innocent person, the techniques, the severity and the gaps, with the story in `/Users/rodrigo/projects/trotline-20261227-cross-source-incident/evidence/wexcombe-incident/README.md` beside it. Pass: you agree with each answer, and the link looks neither too easy nor impossible to find; otherwise say which entry is wrong or what gives the answer away.

## 6. The session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** completed the requirements phase, committed, and ended the session.
**Type:** default
**Why:** autopilot starts a fresh agent for the design phase.
