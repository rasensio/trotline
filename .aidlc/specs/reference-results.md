# reference-results

What the system does today for `reference-results`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Detect changes in tool answers
The repository stores the output of all eight tools for both AWS evidence bundles, covering every grouping mode and every input parameter. `npm test` compares current output with the stored results, offline, and fails naming the bundle, tool and arguments of each query that differs. It also fails when a stored result is missing or has no matching query.

_Last changed by 20261227-aws-reference-results, 2026-12-28._

### Requirement: Regenerate only on request
One documented command rewrites the stored results. The test never writes them. With unchanged code and evidence, regenerating leaves the files identical.

_Last changed by 20261227-aws-reference-results, 2026-12-28._
