# Unattended stops

## 1. How long a value may be before it is shortened — value-limit

**Source:** aidlc-requirements, step 3, "Define acceptance criteria"
**Instruction:** "Each criterion must be: Specific and unambiguous"
**Decided:** A value of at most 1,024 characters, as written in the answer, is always whole. The design sets the exact limit, which can be higher.
**Type:** interpretation
**Why:** The item gives no number. The longest real value in the five bundles has 1,003 characters, and the item says that no stored answer may change. CloudTrail cuts its own user agents at 1 KB.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 2. Two tools with the same fault stay as they are — other-tools

**Source:** unattended rule, a situation that no listed stop covers
**Instruction:** "A situation no stop below covers is decided and logged when its choice lies inside the roadmap item's \"What success looks like\"."
**Decided:** `evidence_aggregate` and `inventory_search` are out of scope and recorded in `requirements.md`.
**Type:** interpretation
**Why:** The item's criteria name the five search tools. Adding two more would make the scope larger than the item.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 3. The scope ID of an event is left out whole — scope-id

**Source:** aidlc-requirements, step 3, "Define acceptance criteria"
**Instruction:** "Each criterion must be: Specific and unambiguous"
**Decided:** A scope ID that is too long is not cut. It is left out whole with its length, as `scopes.found` already does.
**Type:** interpretation
**Why:** The item says "any returned text field", and the scope ID is one. A part of an ID could look like the ID of another customer. The rule exists already in `tools/src/tools.ts`.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 4. End after the requirements phase — phase-end-turn

**Source:** unattended rule, "Every known stop", `phase-end-turn`
**Instruction:** "continue into the next phase, unless [...] the launch prompt names one phase: end when it completes"
**Decided:** The session ends after requirements.
**Type:** default
**Why:** The launch prompt asks for the requirements phase only.

## 5. The limit is 1,024 for every value, and the mark stands at the front — limit-and-mark

**Source:** aidlc-design, step 7, "Design decisions"
**Instruction:** "Record each significant decision with rationale and alternatives considered."
**Decided:** A value, also a scope ID, is whole up to 1,024 characters as written in the answer. A longer text starts with `[shortened] `.
**Type:** interpretation
**Why:** The requirements left the exact limit to the design and rule out a lower one. At the end of a value, the mark could be taken for a part of a secret and be hidden itself.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 6. End after the design phase — phase-end-turn

**Source:** unattended rule, "Every known stop", `phase-end-turn`
**Instruction:** "continue into the next phase, unless [...] the launch prompt names one phase: end when it completes"
**Decided:** The session ends after design.
**Type:** default
**Why:** The launch prompt asks for the design phase only.

## 7. One session does all tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session. The answer is in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, and neither the launch prompt nor the roadmap item names a mode. It does not change what is built.

## 8. End after the implementation phase — phase-end-turn

**Source:** unattended rule, "Every known stop", `phase-end-turn`
**Instruction:** "continue into the next phase, unless [...] the launch prompt names one phase: end when it completes"
**Decided:** The session ends after implementation.
**Type:** default
**Why:** The launch prompt asks for the implementation phase only.

## 9. End after the testing phase — phase-end-turn

**Source:** unattended rule, "Every known stop", `phase-end-turn`
**Instruction:** "continue into the next phase, unless [...] the launch prompt names one phase: end when it completes"
**Decided:** The session ends after testing, with the instance moved to review.
**Type:** default
**Why:** The launch prompt asks for the testing phase only.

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
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 12. Two minor findings of the last pass stay as they are — accepted-risk

**Source:** aidlc-code-review, Instructions, step 4
**Instruction:** "A `minor` finding may instead be `accepted-risk`, with one line saying why."
**Decided:** accepted F11 (time tests) and F12 (a wrong comment in a test), and F7 (the agent's prompt) from the first pass.
**Type:** interpretation
**Why:** none changes what the tool does. The time was measured for F11, and the requirements leave the prompt out of scope for F7.
**Review:** kept 2027-01-02 (kept by the autopilot watcher, not a person)

## 13. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, "The release boundary"
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** ended the session once review was complete. Nothing was pushed, merged or released.
**Type:** default
**Why:** whatever runs the agent owns the pull request and the release.
