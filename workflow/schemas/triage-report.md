# Triage Report (Phase 5 / Phase 6 output)

The analyst-facing assessment. It is the deliverable of the investigation: a clear
verdict, the evidence behind it, and prioritized remediation. It carries full
technical detail and standard incident-response terminology.

## Structure

```
# Triage Assessment — <case identifier>

## Verdict
<one or two sentences: what happened, and the confidence level>
Severity: <Low | Moderate | High | Critical>
Confidence: <HIGH | MEDIUM | LOW>

## Summary
<a short narrative of the incident from initial access through impact>

## Affected accounts and resources
- <account id(s), identities, resources involved>

## Evidence scope
- Scopes of the case: <type and ID of each, and whether the server configuration or the
  analyst declared them>
- Accepted without a known scope: <each source, and whether the analyst or the server
  configuration accepted it, or "none">
- Left out: <each source or scope, or "none">

## Indicators of compromise
<the indicator matrix, or its confirmed-unauthorized rows>

## Technique coverage (MITRE ATT&CK)
<the technique coverage table: confirmed, ruled out, visibility gaps>

## Timeline
<the incident timeline>

## Root cause
<the simplest explanation the evidence supports, and why; note alternatives if the
evidence is ambiguous, each with evidence for/against and what would distinguish them>

## Visibility gaps
<every log source that was missing or incomplete, and every other gap of the coverage
report from Phase 1, with what could not be determined as a result>

## Remediation
### Immediate (stop active access)
- <...>
### Short-term (close the gap)
- <...>
### Long-term (prevent recurrence)
- <...>
```

## Rules

- The verdict is a judgement call with an explicit confidence level. Do not overstate
  certainty: HIGH means independently verified, MEDIUM partially verified, LOW
  relying on unverified data.
- Every claim in the summary must be supported by an entry in the IOC, technique
  coverage, or timeline sections. If an event in the timeline is not explained by the verdict,
  the investigation is not finished — loop back to Phase 4.
- Evidence of unknown scope that was accepted is never called in scope. A source that was
  left out is also listed under "Visibility gaps".
- Visibility gaps are a required section, not an optional one. State plainly what the
  evidence could not answer.
- Remediation must be specific and actionable, and ordered by urgency. The agent
  recommends; it does not perform remediation.
