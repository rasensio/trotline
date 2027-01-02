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
- Write accounts and operations as the source writes them, such as `first.last` and not
  only "First Last". An analyst searches the logs for exactly these names.

## Example

| Time (UTC) | Principal | Source IP | Event | Region | Result | Tactic | Notes |
|------------|-----------|-----------|-------|--------|--------|--------|-------|
| 11:02 | greta.olsen | 2001:db8:9c::4e | `Publish` | region-1 | denied | Impact | First activity from this address; the account may not send text messages |
| 11:05 | site-release | 10.60.8.15 | `UpdateService` | region-1 | success | — | Planned release, as on other days |
| 11:09 | greta.olsen | 2001:db8:9c::4e | `UpdateAssumeRolePolicy` | region-1 | success | Persistence | Lets greta.olsen use the role shop-notices |
| 11:14 | greta.olsen | 2001:db8:9c::4e | `DeleteLogGroup` | region-1 | success | Defense Impairment | Removes shop-notices-log; its earlier records are gone, and a visibility gap begins |
| 11:20 | shop-notices | 2001:db8:9c::4e | `Publish` | region-1 | success | Impact | First of 2,140 text messages |
