# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The section also covers the restart and stored credentials — added-details

**Source:** `roadmap-item.md`, What success looks like
**Instruction:** "Someone who reads `README.md` can update an existing copy and knows that the old AWS access stays until they do."
**Decided:** AC-1 also asks for a restart of a server that is already running. AC-2 also asks people to remove AWS credentials from the host's settings.
**Type:** interpretation
**Why:** a running process keeps the old code after a rebuild, and the old `README.md` allowed forwarding AWS credential variables. Without both details, a reader could follow every step and still have the old access or a stored key. Each is a few words in the same section. To switch, drop them from AC-1 and AC-2.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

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

## 5. The task ran in this session — task-agents

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session.
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`, and neither the launch prompt nor the roadmap item names a mode.

## 6. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 7. Session ends after testing — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once testing was complete; review starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the testing phase only.
