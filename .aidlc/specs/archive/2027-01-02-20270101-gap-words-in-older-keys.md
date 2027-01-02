# Spec fold — 20270101-gap-words-in-older-keys

Folded on 2027-01-02 from `.aidlc/state/20270101-gap-words-in-older-keys/requirements.md`.

## Operations

- ADDED evaluation: Earn a gap only by naming it — none → b9dfb168

## Delta as written

## Spec delta

### ADDED evaluation: Earn a gap only by naming it

In every answer key except that of Larkfield, the words that earn a visibility gap are written to state what the logs cannot show. The name of a resource, an operation or a log source alone does not earn a gap there. A test checks that in those keys no such word ends with an open denial or auxiliary verb, such as "not", "never" or "is", from a list in the test. For each key, `npm test` scores a report that names the indicators, the resources of the gaps and the expected remediation, but no gap. It fails when that report reaches the threshold for Information Coverage, or when a key has no such report. The good sample reports pass, and fall below that threshold without their section on gaps.

Nothing open.
