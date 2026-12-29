# reference-results

What the system does today for `reference-results`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Detect changes in tool answers
The repository stores the output of all ten tools for both AWS evidence bundles, covering every grouping mode and every input parameter. `npm test` compares current output with the stored results, offline, and fails naming the bundle, tool and arguments of each query that differs. It also fails when a stored result is missing or has no matching query.

_Last changed by 20261229-spec-text-for-list-sources, 2026-12-29._

### Requirement: Regenerate only on request
One documented command rewrites the stored results. The test never writes them. With unchanged code and evidence, regenerating leaves the files identical.

_Last changed by 20261227-aws-reference-results, 2026-12-28._

### Requirement: Detect changed answers for incomplete records
`npm test` checks what the tools answer for a small bundle of made-up incomplete and unusual AWS records, such as an event without a caller or a flow record with the status `NODATA`. It covers every difference listed in `docs/ocsf-aws-mapping.md`, "Where results would differ from today", that the stored results do not show. The tests record the current answers and do not say that they are the right ones.

_Last changed by 20261228-incomplete-record-answers, 2026-12-28._
