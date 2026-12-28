# Spec fold — 20261228-incomplete-record-answers

Folded on 2026-12-28 from `.aidlc/state/20261228-incomplete-record-answers/requirements.md`.

## Operations

- ADDED reference-results: Detect changed answers for incomplete records — none → cbc977f7

## Delta as written

## Spec delta

### ADDED reference-results: Detect changed answers for incomplete records

`npm test` checks what the tools answer for a small bundle of made-up incomplete and unusual AWS records, such as an event without a caller or a flow record with the status `NODATA`. It covers every difference listed in `docs/ocsf-aws-mapping.md`, "Where results would differ from today", that the stored results do not show. The tests record the current answers and do not say that they are the right ones.
