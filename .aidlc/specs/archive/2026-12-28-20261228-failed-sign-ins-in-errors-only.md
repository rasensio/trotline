# Spec fold — 20261228-failed-sign-ins-in-errors-only

Folded on 2026-12-28 from `.aidlc/state/20261228-failed-sign-ins-in-errors-only/requirements.md`.

## Operations

- ADDED evidence-access: Find every failed CloudTrail event — none → 917f90a4

## Delta as written

## Spec delta

### ADDED evidence-access: Find every failed CloudTrail event

With `errorsOnly: true`, `evidence_search` and `evidence_aggregate` keep the events whose OCSF `status_id` is Failure (2): every event with an error code, and every event from `signin.amazonaws.com` whose response says `Failure`, even without an error code. Successful sign-ins, and sign-in events that show no result, are left out unless they have an error code. A failed sign-in without an error code is returned with `errorCode: null`.
