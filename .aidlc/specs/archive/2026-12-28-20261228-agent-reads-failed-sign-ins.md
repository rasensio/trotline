# Spec fold — 20261228-agent-reads-failed-sign-ins

Folded on 2026-12-28 from `.aidlc/state/20261228-agent-reads-failed-sign-ins/requirements.md`.

## Operations

- ADDED agent-instructions: How to tell whether a call failed — none → b306d72c

## Delta as written

## Spec delta

### ADDED agent-instructions: How to tell whether a call failed

The agent's instructions say that a call failed when it has an `errorCode`, or when it is a sign-in event whose response in `raw` says `Failure`. A missing `errorCode` alone does not prove that a sign-in succeeded. In the timeline, Result is `denied` for a failed call, `unknown` for a sign-in that shows no result, and `success` for every other call. `npm test` fails when the system prompt or the timeline format names `errorCode` as the only sign of a failed call.
