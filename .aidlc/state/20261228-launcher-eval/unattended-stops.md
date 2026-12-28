# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The server must still start when USER is not an account — unknown-user-starts

**Source:** `roadmap-item.md`, What success looks like
**Instruction:** "The launcher finds the home folder as it does today, and never executes the content of `USER`."
**Decided:** AC-2 also asks that the launcher warns and starts the server when `USER` is not an account name. Today it does so on macOS, but on Linux it stops with exit code 2 and no message.
**Type:** interpretation
**Why:** without `eval`, a value with shell code after a valid name becomes an unknown name. On Linux the server would then stop starting for a value with which it starts today, and a test for AC-2 could pass only because the launcher stopped early. The change stays in the same few lines. To switch, drop the warning and the start from AC-2 and from the spec delta.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.
