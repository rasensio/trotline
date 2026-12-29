# Spec fold — 20261229-no-short-test-limits

Folded on 2026-12-29 from `.aidlc/state/20261229-no-short-test-limits/requirements.md`.

## Operations

- MODIFIED continuous-checks: Fail for the code, not for the load — d8e5b9bc → cf087790

## Delta as written

## Spec delta

### MODIFIED continuous-checks: Fail for the code, not for the load
Base: d8e5b9bc

`npm test` gives the same result on a busy computer as on an idle one: its time limits leave room for other work that uses the processor. It fails when a test or its setup has a shorter limit than the common one in `vitest.config.ts`, written as a number or as a constant from the same file, and names the file and line. A test that never ends still fails the run within 8 minutes, whether it waits or loops, and no process is left behind. The tests of the search for secrets fail when its time grows with the square of the length of the text.
