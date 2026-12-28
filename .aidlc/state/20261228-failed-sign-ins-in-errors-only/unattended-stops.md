# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The agent's instructions still read failure from `errorCode` — agent-instructions-unchanged

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "The tool's description of `errorsOnly`, `docs/ocsf-aws-mapping.md` and `tools/src/__tests__/incomplete-records.test.ts` state the new behaviour."
**Decided:** `workflow/system-prompt.md`, `workflow/schemas/timeline.md` and `adapters/claude-code/prompt.md` are not changed. They tell the agent to read success or failure from `errorCode`, which a failed sign-in can lack. The tool description says so instead.
**Type:** interpretation
**Why:** the item does not list these files, and changing the agent's instructions would go beyond it. The problem exists today, because an unfiltered search already returns these sign-ins. To switch, add a roadmap item that corrects the three files.

## 3. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 4. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 5. All tasks run in one session — task-agents-mode

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session. `task_agents` is not set, and neither the prompt nor `roadmap-item.md` names a mode.
**Type:** default
**Why:** it is the recommendation of the rule. The review phase still reads the whole change.

## 6. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 7. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ran the transition to review and ended the session; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.

## 8. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none. The release plan is in `deployment-record.md`.
**Type:** interpretation
**Why:** the repository has no blog, no blog post files and no instruction to write them. Starting one would go beyond the roadmap item. Earlier instances made the same choice. To switch, say where posts belong and add one.

## 9. A cut answer can hold fewer events with an error code — limit-counts-sign-ins

**Source:** `roadmap-item.md`, acceptance criterion 2; code-review F2 and F10
**Instruction:** "Every event that `errorsOnly: true` returned before is still returned."
**Decided:** AC-7 in `requirements.md` promises this only before `limit` is applied. `evidence_search` returns the first 100 matches unless the caller sets another limit, and the added sign-ins count towards it. More than that many failures can therefore push out events that were returned before. The filter itself loses none, and `evidence_aggregate` has no such cut.
**Type:** interpretation
**Why:** the limit has always counted every match, and changing it would go beyond the item. Neither sample bundle reaches it. The mapping document and the deployment record state the effect. To switch, add a roadmap item that makes the answer say when it was cut.

## 10. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** closed the review phase, committed on the instance branch and ended the session. Nothing was pushed, merged or released, and no pull request was opened.
**Type:** default
**Why:** whatever runs the agent owns those steps.
