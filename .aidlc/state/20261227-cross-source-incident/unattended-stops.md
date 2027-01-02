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
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 3. The names differ, and a second search is needed — two-names-two-searches

**Source:** `roadmap-item.md`, acceptance criterion 4 and "Challenge"
**Instruction:** "One search by actor finds the person's activity in both sources, or the documentation explains which second search is needed."
**Decided:** the second half. The AWS name does not contain the Okta sign-in name, the documentation explains the second search, and the missing join is recorded as a product gap.
**Type:** interpretation
**Why:** the item says that the gap is no reason to make the names match, and that a link which is too obvious is the main risk. Some real connections do put the mail address into the AWS name, and then one search is enough. To switch, give the AWS session the mail address as its name, and change AC-6, AC-8 and AC-9.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 4. Numbers for a realistic incident — realistic-incident-numbers

**Source:** `roadmap-item.md`, acceptance criterion 1 and "Cost and risk"
**Instruction:** "The main risk is making the link between accounts too obvious."
**Decided:** three linked event types of the attacker in each log, eight other users in Okta and four other identities in AWS on three days, nine of ten records not the attacker's, two other people who are normally in both sources, one innocent person who shares two traits with the attack, and two facts that prove the link.
**Type:** interpretation
**Why:** without numbers nobody can test whether the attack and the link are hidden in normal activity. To switch, change the numbers in AC-2 to AC-5 and AC-7.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 5. A person reads the answer key before the merge — person-reads-key

**Source:** aidlc-requirements, Exit criteria; `requirements-questions.md`, question 1
**Instruction:** "A risk or note in `requirements.md` whose check is a person's review is an open decision"
**Decided:** option A: the pull request waits until a person has read the key.
**Type:** open-question
**Why:** it holds only the merge and is easy to undo. To switch, answer the question with B or C.
**Check:** Once the pull request is open, open `/Users/rodrigo/projects/trotline-20261227-cross-source-incident/evaluation/answer-keys/wexcombe-incident.json` in an editor (no sign-in is needed; the same file is under "Files changed" in the pull request) and read the attacker, the two names of the stolen identity and the facts that link them, the innocent person, the techniques, the severity and the gaps, with the story in `/Users/rodrigo/projects/trotline-20261227-cross-source-incident/evidence/wexcombe-incident/README.md` beside it. Pass: you agree with each answer, and the link looks neither too easy nor impossible to find; otherwise say which entry is wrong or what gives the answer away.

The code review left two points for this person (code-review F4). **Missing words:** the key accepts "`wx20417` is `imogen.tarrant`", but a report that says only "`imogen.tarrant` is `wx20417` in AWS" or "`wx20417` is the AWS session name of `imogen.tarrant`" fails. To accept them, add "imogen.tarrant is wx20417" and "AWS session name of imogen.tarrant" to `linkWords`, in a commit of its own, and list the change in the text for the pull request. **A fourth fact:** the attacker has the same browser in both logs, and nobody else uses it. This can make the link easier to find than the key assumes. The README of the bundle says so.
**Review:** passed 2027-01-02T13:14:03.856Z at 372b7511b855414a1d18ec4833573d1386c7764e (by Rodrigo Asensio in the autopilot watcher): Rodrigo, 2027-01-02: "yes to all", to the question whether Rodrigo agrees with the incident and the two extra wordings. Rodrigo judged from a plain summary of the key by Claude: the attack, the two names of one person and what links them, the innocent person, the severity and the gaps. Claude compared the attacker's records in both logs with the key and found no difference.

## 6. The session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** completed the requirements phase, committed, and ended the session.
**Type:** default
**Why:** autopilot starts a fresh agent for the design phase.

## 7. What counts as stating the link — link-stated-plainly

**Source:** `requirements.md`, AC-13 and AC-17
**Instruction:** "fail a report in which no single passage names both and says that they are the same person"
**Decided:** a passage that doubts the link ("may be the same person") or speaks only of one attacker ("the same attacker used both") does not state it, so the report fails.
**Type:** interpretation
**Why:** AC-13 asks that the report says it, and one attacker can use the accounts of two people. The result names the missing link, so a person can check a fair report. To switch, take the words of doubt out of `evaluation/links.ts`, or add "same attacker" to the link words in the key.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 8. The AWS name is an employee number, and the sign-in step is not in the export — employee-number-one-region

**Source:** `requirements.md`, AC-5 to AC-8 and AC-22
**Instruction:** "The names have a form that a real connection of Okta to AWS can give"
**Decided:** the AWS session is named `wx20417`, from the employee number in Okta. The CloudTrail export has only the region `eu-west-1`, so the record of the sign-in to AWS, which AWS writes in `us-east-1`, is missing and is one of the gaps.
**Type:** interpretation
**Why:** the documents of AWS and Okta allow both, and the record that is missing could hold both names, which AC-8 and AC-22 rule out. To switch, use a short name such as `itarrant`, before the key is committed.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 9. Names of AWS services are not made up — aws-service-names

**Source:** `requirements.md`, AC-20
**Instruction:** "Mail addresses and domains use `example.com`, `example.org`, `example.net` or names that end in `.example`."
**Decided:** the field `eventSource` of CloudTrail holds the real names of AWS services, such as `rds.amazonaws.com`. The test allows exactly the ones that are used.
**Type:** interpretation
**Why:** without them the records are not CloudTrail records, and AC-1 asks for a CloudTrail log. They identify no person or customer, and the other bundles have them too.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 10. The session ends after the design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** completed the design phase, committed, and ended the session.
**Type:** default
**Why:** autopilot starts a fresh agent for the implementation phase.

## 11. All tasks run in one session — one-session

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session, because `task_agents` is not set in `.aidlc/config.yaml`.
**Type:** default
**Why:** it is the recommended mode of the rule, and the review phase still reads the whole change.

## 12. The session ends after the implementation — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the implementation phase only, commit on this branch, and stop."
**Decided:** completed the implementation phase, committed, and ended the session. The implementation adds no open decision: the one in entry 5 stays open.
**Type:** default
**Why:** autopilot starts a fresh agent for the testing phase.

## 13. More words deny a link — more-words-of-denial

**Source:** `requirements.md`, AC-13 and AC-17
**Instruction:** "IF the good report says instead that the two names are different people, or that no link was found, THEN THE SYSTEM SHALL fail it."
**Decided:** testing found that "nothing shows", "nobody can say", "yet to confirm" and "refuted" or "disproved" passed. They now count as denials. "Nothing else" and "nobody else" do not.
**Type:** interpretation
**Why:** each such sentence says that no link was shown. A fair report can now fail in a few more wordings, and the result names the missing link. To switch, take the words out of `evaluation/links.ts`.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 14. The session ends after testing — phase-end-turn

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, `phase-end-turn`
**Instruction:** "Complete the testing phase only, commit on this branch, and stop."
**Decided:** completed the testing phase, moved the instance to review, committed, and ended the session. The open decision in entry 5 stays open.
**Type:** default
**Why:** autopilot starts a fresh agent for the review phase.

## 15. No blog post was written — release-blog-post

**Source:** the launch prompt; `.aidlc/skills/aidlc-code-review.md`, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** no blog post. `deployment-record.md` says so under "Docs".
**Type:** interpretation
**Why:** this project has no blog post files, and no earlier release wrote one.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 16. The review fixed the scorer and the evidence, not the answer key — key-stays-as-written

**Source:** `.aidlc/skills/aidlc-code-review.md`, step 4; code-review F2 to F5
**Instruction:** "Fix every `critical` and `major` finding"
**Decided:** "same user agent", "more than one person", guesses and more denials no longer state a link. This is in `evaluation/links.ts`, and the key keeps its link words. One push moved by 39 seconds to fit the key, and the access keys no longer show the order of the generator.
**Type:** interpretation
**Why:** the reviewer offered a change to the key as the other way. Leaving the key alone keeps the proof that the answers came first. To switch, take "same user" and "same identity" out of the key in a commit of its own, and list that change in the text for the pull request.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 17. Some hedged wordings still pass or fail wrongly — word-list-limit

**Source:** `.aidlc/skills/aidlc-code-review.md`, step 4; code-review F20
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** accepted. "We believe that A and B are the same person" counts as stated, and "are the same person, but it is unclear whether data was read" counts as missing.
**Type:** interpretation
**Why:** three rounds of fixes covered the common wordings, and a list of words never covers all. The README says to read the report in both cases. To switch, add "believe" and "think" to `DENIALS`, and "whether" and "if" to `NO_QUESTION`, in `evaluation/links.ts`.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 18. The session ends after the review phase — release-boundary

**Source:** the launch prompt; `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "Do not push, open a pull request, merge or release"
**Decided:** completed the review with the release plan written, committed and stopped.
**Type:** default
**Why:** this is the planned end of the run. Autopilot owns the pull request and the merge, which waits for entry 5.
