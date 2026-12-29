# Technique Coverage (Phase 4 output)

Records, for each threat tactic, whether it was confirmed, ruled out, or left as a
visibility gap. Negative findings are as important as positive ones: they bound the
blast radius and expose where the evidence cannot answer the question.

## Format

For each tactic observed or considered:

| Tactic | Technique (MITRE id) | Status | Evidence |
|--------|----------------------|--------|----------|

- **Tactic** — a MITRE ATT&CK tactic (Reconnaissance, Resource Development,
  Initial Access, Execution, Persistence, Privilege Escalation, Stealth,
  Defense Impairment, Credential Access, Discovery, Lateral Movement, Collection,
  Command and Control, Exfiltration, Impact).
- **Technique (MITRE id)** — resolved via `catalog_lookup`. Include the id even for
  ruled-out tactics.
- **Status** — one of: `CONFIRMED`, `RULED OUT`, `VISIBILITY GAP`.
- **Evidence** —
  - CONFIRMED: the specific events (with times/principals) that establish it.
  - RULED OUT: the exact searches performed and that they returned zero results.
  - VISIBILITY GAP: which log source is missing and what therefore cannot be
    determined.

## Rules

- Every tactic that the scenario could plausibly involve must appear with a status.
  Do not omit a tactic simply because it was not observed — mark it RULED OUT with
  the search, or VISIBILITY GAP with the reason.
- RULED OUT requires a real search. "Persistence RULED OUT — searched the operations that
  create a user, a credential or a role, or change a permission, each by its exact name in
  the source, in window: 0 results" is valid, with those names written out; "Persistence
  RULED OUT" alone is not.
- Use `catalog_lookup` to resolve events to techniques rather than mapping from memory.

## Example

The operations are in plain words here. A real report gives each one as the source names it.

| Tactic | Technique (MITRE id) | Status | Evidence |
|--------|----------------------|--------|----------|
| Discovery | T1087.004 | CONFIRMED | List users, list roles from 198.51.100.42 at 03:13 |
| Persistence | T1136.003 | CONFIRMED | Create user backup-monitor-svc at 03:23 |
| Privilege Escalation | T1098.003 | CONFIRMED | Attach administrator policy to backup-monitor-svc at 03:24 |
| Lateral Movement | T1021 | RULED OUT | Searched the use of roles of other accounts across regions: only denied attempts, 0 successful |
| Collection | T1530 | VISIBILITY GAP | Logging of data access not turned on for 3 of 5 data stores; object-level access there cannot be confirmed |
