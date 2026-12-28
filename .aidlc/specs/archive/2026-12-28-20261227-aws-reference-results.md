# Spec fold — 20261227-aws-reference-results

Folded on 2026-12-28 from `.aidlc/state/20261227-aws-reference-results/requirements.md`.

## Operations

- ADDED reference-results: Detect changes in tool answers — none → f4377b03
- ADDED reference-results: Regenerate only on request — none → 59dd2506

## Delta as written

## Spec delta

### ADDED reference-results: Detect changes in tool answers

The repository stores the output of all eight tools for both AWS evidence bundles, covering every grouping mode and every input parameter. `npm test` compares current output with the stored results, offline, and fails naming the bundle, tool and arguments of each query that differs. It also fails when a stored result is missing or has no matching query.

### ADDED reference-results: Regenerate only on request

One documented command rewrites the stored results. The test never writes them. With unchanged code and evidence, regenerating leaves the files identical.
