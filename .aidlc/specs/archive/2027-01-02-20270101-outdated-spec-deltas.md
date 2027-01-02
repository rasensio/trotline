# Spec fold — 20270101-outdated-spec-deltas

Folded on 2027-01-02 from `.aidlc/state/20270101-outdated-spec-deltas/requirements.md`.

## Operations

- ADDED continuous-checks: Fail when a spec delta is out of date — none → 15548bad

## Delta as written

## Spec delta

### ADDED continuous-checks: Fail when a spec delta is out of date

`npm test` fails when a piece of work that is not finished plans to modify or remove a requirement of a spec, and the text of that requirement is no longer the one the plan was written against. It names the piece of work, the requirement and both revisions. It also fails when the requirement is gone or the plan names no revision. It needs no `aidlc` command. A pull request is not tested again when `main` changes after its last run, so such a case shows only after the next merge of `main` or on `main` itself.
