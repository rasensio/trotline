# Indicator Matrix (Phase 3 output)

Classifies every indicator of compromise (IOC) against the Phase 2 baseline. It
decouples what was observed from how it is interpreted, so indicators can be
re-evaluated as new evidence emerges.

## Format

| Indicator | Type | Benign value (baseline) | Observed value | Classification | Evidence |
|-----------|------|-------------------------|----------------|----------------|----------|

- **Indicator** — the specific IOC (an IP, a user agent, an access key, an API pattern).
- **Type** — one of: `source-ip`, `user-agent`, `access-key`, `principal`,
  `api-pattern`, `region`, `timing`.
- **Benign value (baseline)** — what normal looks like for this identity/resource,
  from Phase 2. Use `none established` if there is no baseline.
- **Observed value** — what was actually seen.
- **Classification** — one of: `benign`, `suspicious`, `confirmed-unauthorized`.
- **Evidence** — where the classification comes from (Phase 2 baseline, a specific
  Phase 4 search, a failed call, etc.).

## Rules

- Every IOC recorded in Phase 1 must appear here with a classification by the end of
  Phase 3.
- When Phase 4 surfaces a new indicator, loop back and add a row before classifying
  its activity.
- Prefer specific evidence over assertion. "Unrecognized external IP; no match to
  the identity's baseline IPs (Phase 2)" is better than "suspicious IP."
- Write accounts and operations as the source writes them, such as `first.last` and not
  only "First Last". An analyst searches the logs for exactly these names.

## Example

| Indicator | Type | Benign value (baseline) | Observed value | Classification | Evidence |
|-----------|------|-------------------------|----------------|----------------|----------|
| Source IP | source-ip | Office network 10.24.0.0/16 | 2001:db8:9c::4e (unrecognized external) | confirmed-unauthorized | Phase 2 baseline; greta.olsen works from the office network only |
| User agent | user-agent | A browser on macOS | A script library on Linux | suspicious | Phase 2 baseline; different tooling than the identity's norm |
| API pattern | api-pattern | Edits pages of the web shop | `UpdateAssumeRolePolicy` on the role shop-notices | confirmed-unauthorized | No change of a role by greta.olsen in the 90 days before |
