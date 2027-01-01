# Spec fold — 20261229-presigned-urls-in-reports

Folded on 2027-01-01 from `.aidlc/state/20261229-presigned-urls-in-reports/requirements.md`.

## Operations

- MODIFIED evaluation: Score any vendor from the answer key — 9a77ea0d → 20a349a1

## Delta as written

## Spec delta

### MODIFIED evaluation: Score any vendor from the answer key
Base: 9a77ea0d

Techniques, evidence words, thresholds and expected gaps come only from the answer key, and `evaluation/score.ts` names no vendor, so a new incident needs only a new key. A key that lacks evidence words for a technique, or a threshold, is refused with a message that names what is missing. A report that shows a credential, of AWS or of another vendor, loses the points for keeping secrets out. The signature and the security token of a presigned URL count as credentials. Their names alone, placeholders and the markers of hidden values do not.
