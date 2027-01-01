# Incident Timeline (Phase 4 output)

An ordered reconstruction of the incident from the evidence. The timeline turns a
set of individual events into a narrative of what the actor did, in what order,
from where.

## Format

| Time (UTC) | Principal | Source IP | Event | Region | Result | Tactic | Notes |
|------------|-----------|-----------|-------|--------|--------|--------|-------|

- **Time (UTC)** — event time in ISO 8601.
- **Principal** — the identity that made the call.
- **Source IP** — where it came from.
- **Event** — the operation, as the source names it.
- **Region** — the region, as the source names it.
- **Result** — `denied` for a failed call: one with an `errorCode`, or one whose
  `signInResult` is `failed`, even without an `errorCode`. `unknown` for a sign-in
  whose `signInResult` is `unclear`. `success` for every other call.
  The exception is an `errorCode` that is in `notProvided` or `notReadable`: write
  `unknown`, unless the original record shows the result.
- **Tactic** — the MITRE ATT&CK tactic this event maps to, if any.
- **Notes** — what this step means in the narrative.

## Rules

- Order strictly by time. Interleave legitimate and suspicious activity as it
  actually occurred — do not filter out benign events, because the interleaving is
  itself evidence.
- Include denied calls. A cluster of denied calls is a strong signal of an actor
  probing for permissions.
- Mark the point where a visibility gap begins (for example, after logging is
  stopped) so gaps in the narrative are explicit rather than silent.
- Keep the timeline in the analyst-facing assessment. It is internal working
  detail, not customer-facing content.

## Example

The operations are in plain words here. A real report gives each one as the source names it.

| Time (UTC) | Principal | Source IP | Event | Region | Result | Tactic | Notes |
|------------|-----------|-----------|-------|--------|--------|--------|-------|
| 03:12 | ci-deploy-svc | 198.51.100.42 | Ask for own identity | region-1 | success | — | First activity from unrecognized IP |
| 03:13 | ci-deploy-svc | 198.51.100.42 | List users | region-1 | success | Discovery | Enumeration begins |
| 03:19 | ci-deploy-svc | 198.51.100.44 | List accounts | region-1 | denied | Discovery | Org enumeration probe — no permission |
| 03:23 | ci-deploy-svc | 198.51.100.42 | Create user | region-1 | success | Persistence | Creates backup-monitor-svc |
| 03:30 | ci-deploy-svc | 198.51.100.42 | Turn off audit logging | region-1 | success | Defense Impairment | Logging coverage may be incomplete after this point |
