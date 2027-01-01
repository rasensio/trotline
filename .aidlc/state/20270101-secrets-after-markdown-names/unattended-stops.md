# Unattended stops

## 1. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of its upstream.

## 2. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 3. More ways to write a name in bold or in backticks — forms-beyond-the-table

**Source:** `roadmap-item.md`, "What success looks like" and AC-1
**Instruction:** "A value that is hidden after a plain name is also hidden when the name is in bold or in backticks." and "in each form of the table"
**Decided:** AC-2 to AC-4 of `requirements.md` also cover forms that the table does not list: `` `name:` V ``, `__name:__ V`, bold and backticks together, a phrase such as `**Admin password:** V`, and a value in quotes or backticks.
**Type:** interpretation
**Why:** the success statement names bold and backticks without a limit, and these are the same two things. A build of `main` leaves the values of `` `name:` V `` and `__name:__ V` readable.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 4. An option without = or : is left out — option-in-backticks

**Source:** `roadmap-item.md`, "What success looks like"
**Instruction:** "A value that is hidden after a plain name is also hidden when the name is in bold or in backticks."
**Decided:** `` `--password` V `` stays out of scope, although `--password V` is hidden.
**Type:** interpretation
**Why:** every form in the item's table has `=` or `:`, and its cause is about what stands before these signs. Text such as "use `--password` to sign in" would lose a word, and hiding evidence that is no secret is the main risk that the item names. To switch, move the line from "Out of scope" to a new criterion.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 5. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 6. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 7. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.


## 8. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 9. All tasks in one session — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session. The question is in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and neither the prompt nor the roadmap item names a mode.

## 10. A value in backticks ends later than the design says — end-of-a-value-in-backticks

**Source:** `design.md`, "How a value is found", step 3, and "Interfaces"
**Instruction:** "The closing backtick must not be followed by a letter, a digit or a backtick; otherwise the value is read as a word, so that no part of it stays."
**Decided:** the value is also read as a word when up to 20 other signs stand between that backtick and a letter, a digit or a backtick. Blanks, commas, semicolons, `&` and quotes still end it. Also, a sign that closed behind a name opens nothing for the next name on the line.
**Type:** deviation
**Why:** random texts showed that a value such as `` `ab`{cd `` kept its last part readable, which AC-4 rules out. The purpose of the step stays the same. The price is that a word joined to the closing backtick by such a sign is hidden too, as in `` `V`/next ``.

## 11. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 12. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop.

## 13. A value in backticks with a word joined to it is hidden whole — joined-backtick-value

**Source:** `design.md`, "How a value is found", step 3
**Instruction:** "otherwise the value is read as a word, so that no part of it stays."
**Decided:** the value now runs from the opening backtick to the end of the word behind the closing one, and is still read again for names when short.
**Type:** deviation
**Why:** reading one word left the later words of a value readable, which breaks AC-4. The purpose of the step stays. The price: with an unpaired backtick, more of the line can be hidden.

## 14. Random texts where a value becomes readable are left as they are — random-text-differences

**Source:** `roadmap-item.md`, AC-2
**Instruction:** "What is hidden today stays hidden with the same marker"
**Decided:** read as AC-7 of `requirements.md` does, for secrets as logs and people write them. Scrambled texts with an ARN or `--password` are not handled.
**Type:** interpretation
**Why:** an ARN stays by AC-9, as after a plain name, and no written form showed the difference. Details in `test-results.md`.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 15. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, "Every known stop"
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once testing was complete; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 16. The main branch of the primary checkout is not updated — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, "The step"
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** left the primary checkout alone, because it has uncommitted changes, and went on.
**Type:** default
**Why:** the rule says that this is information, not a stop. After a fetch, local `main` has every commit of its upstream.

## 17. No blog post files — no-release-blog

**Source:** launch prompt, and aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none, and said so in `deployment-record.md`.
**Type:** interpretation
**Why:** the repository has no blog folder, and the deployment records of earlier instances say that this project does not write them.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 18. A long text in quotes that begins with an ARN is not searched for a second secret — limit-of-200-characters

**Source:** `roadmap-item.md`, AC-2, and `design.md`, "How a value is found", step 5
**Instruction:** "What is hidden today stays hidden with the same marker"
**Decided:** kept the design's limit of 200 characters. In `**password:** "<ARN>,password=V"`, also in backticks, `V` is hidden up to that length. In a longer text it stays readable, although the code on `main` hides it.
**Type:** interpretation
**Why:** the review fixed the form itself (code-review F2, F11). The limit keeps the time of a search in step with the length (AC-6), and the form is unlikely. To switch, raise `MOST_READ_AGAIN` in `tools/src/secrets/hide.ts` and run the timing tests. The gap is named in `test-results.md` and `deployment-record.md`.
**Review:** kept 2027-01-01 (kept by the autopilot watcher, not a person)

## 19. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** ended the session once review was complete. Nothing was pushed, merged or released.
**Type:** default
**Why:** whatever runs the agent owns the pull request and the release.
