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
- Write accounts and operations as the source writes them, such as `first.last` and not
  only "First Last". An analyst searches the logs for exactly these names.

## Example

| Tactic | Technique (MITRE id) | Status | Evidence |
|--------|----------------------|--------|----------|
| Persistence | T1098.003 | CONFIRMED | `UpdateAssumeRolePolicy` on the role shop-notices by greta.olsen from 2001:db8:9c::4e at 11:09 |
| Defense Impairment | T1685.002 | CONFIRMED | `DeleteLogGroup` on shop-notices-log by greta.olsen from 2001:db8:9c::4e at 11:14 |
| Impact | T1496.003 | CONFIRMED | `Publish` by shop-notices from 2001:db8:9c::4e, 2,140 text messages from 11:20 to 11:52 |
| Defense Impairment | T1578.005 | RULED OUT | Searched `RequestServiceQuotaIncrease` in all regions from 10:00 to 14:00: 0 results |
| Collection | T1114.002 | VISIBILITY GAP | The source for access to mailboxes is absent; whether the mail of greta.olsen was read cannot be determined |
