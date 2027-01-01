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
