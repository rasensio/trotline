# Spec fold — 20261227-published-evaluation-runs

Folded on 2027-01-02 from `.aidlc/state/20261227-published-evaluation-runs/requirements.md`.

## Operations

- ADDED evaluation: Published results of real runs — none → 464100e5

## Delta as written

## Spec delta

### ADDED evaluation: Published results of real runs

`evaluation/` holds the full report and the scorer's output of every counted run of the agent on `sample-incident` (three runs), `larkfield-incident` (three) and `northgate-incident` (one), all with one named model. `evaluation/README.md` lists every run that was started, including failed and broken ones, with its scores. It names the model, host, version, date and cost, states whether at least two of three runs passed on each of the first two incidents, and says what so few runs cannot show. `npm test` scores the stored reports again and fails when a result differs from the published one. It runs no model.
