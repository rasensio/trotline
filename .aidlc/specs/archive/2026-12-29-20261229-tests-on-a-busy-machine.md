# Spec fold — 20261229-tests-on-a-busy-machine

Folded on 2026-12-29 from `.aidlc/state/20261229-tests-on-a-busy-machine/requirements.md`.

## Operations

- ADDED continuous-checks: Fail for the code, not for the load — none → d8e5b9bc

## Delta as written

## Spec delta

### ADDED continuous-checks: Fail for the code, not for the load

`npm test` gives the same result on a busy computer as on an idle one: its time limits leave room for other work that uses the processor. A test that never ends still fails the run within 8 minutes, whether it waits or loops, and no process is left behind. The tests of the search for secrets fail when its time grows with the square of the length of the text.
