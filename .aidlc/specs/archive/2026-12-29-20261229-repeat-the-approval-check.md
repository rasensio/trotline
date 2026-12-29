# Spec fold — 20261229-repeat-the-approval-check

Folded on 2026-12-29 from `.aidlc/state/20261229-repeat-the-approval-check/requirements.md`.

## Operations

- ADDED agent-instructions: Check what Claude Code approves when its version changes — none → 2c1b4d3f

## Delta as written

## Spec delta

### ADDED agent-instructions: Check what Claude Code approves when its version changes

`npm test` cannot show which tools Claude Code approves. `adapters/claude-code/README.md` has the steps of a check by hand that does: one start with `start.sh` as it is, where a call of a listed tool runs, and one with a copy that lacks this tool, where the same call is refused. The comment at `CLAUDE_CODE_VERSION` in the `Dockerfile` points to these steps.
