# Larkfield incident (synthetic, Okta only)

**This page gives the solution.** Do not show it to an agent that you test. No tool returns it, and
nothing else in the folder says who the attacker is, or that the incident is made up.

Everything here is fictional: a trading company named Larkfield, its people, its IDs, and addresses and
network numbers that are reserved for documentation. The scope is the tenant `larkfield`, and the log
covers 2026-12-07 to 2026-12-10 (UTC). There is no AWS data.

| File | Content |
|---|---|
| `okta-system-log.jsonl` | The Okta System Log, one record per line |
| `bundle-manifest.json` | Says that the log is from Okta, and from which tenant |

[`evaluation/generate-larkfield-incident.mjs`](../../evaluation/generate-larkfield-incident.mjs) writes
both files. Do not edit them by hand. The
[answer key](../../evaluation/answer-keys/larkfield-incident.json) was committed before them, and
[evaluation/README.md](../../evaluation/README.md#an-incident-with-no-aws-data) says how to score a report.

## What happened

All of this is on Wednesday, 2026-12-09.

1. From 05:10 to 05:48, somebody at `198.51.100.140` tries one password for each of 11 people. Ten
   attempts fail. The one for `priya.nair`, a help desk administrator, succeeds at 05:41. She rejects the
   push request that follows.
2. At 19:52 the attacker signs in as `priya.nair` from another address, `203.0.113.58`. Two more push
   requests are rejected. At 19:58 a one-time code is accepted.
3. The attacker opens the admin app, and tries to make `priya.nair` a super administrator. That fails.
4. The attacker resets the factors of `marcus.oyelaran`, a finance manager, ends his sessions, and resets
   his password.
5. At 20:12 the attacker signs in as `marcus.oyelaran`, adds a new factor, and opens `Ledgerline Payroll`,
   `Fileharbor`, and `Ledgerline Payroll` again.
6. At 20:31 the attacker resets one more password as `priya.nair`. The record does not say whose.

On Thursday `marcus.oyelaran` cannot sign in from the office. `ines.cabral`, the IT administrator,
resets his password and his factors. Nobody has noticed the attack yet.

## Who only looks suspicious

`tomas.lindqvist` is at a hotel, `192.0.2.214`, with a new phone. On Tuesday evening he fails to sign in
three times, and then fails a factor check. On Wednesday morning his factors are reset and he adds a new
one. He is innocent:

- `ines.cabral` made the reset, from the office, in a session with a passed factor check.
- His browser is the same before, during and after the trip.
- He opens only applications that he also opened on Monday, and keeps the new factor in the office.

## What the log cannot show

- What the attacker read or changed inside `Ledgerline Payroll` and `Fileharbor`. Okta records only that
  they were opened.
- What the records of unknown types say. The server counts them in `unknownKind` and shows none of them.
  One is the attacker's: `user.session.clear` at 20:07.
- Whose password was reset at 20:31. `get_original` shows that the record has no target.
- How the attacker got a valid one-time code after three rejected pushes.

## How close it is to a real log

The records follow Okta's public documentation, as
[docs/ocsf-okta-mapping.md](../../docs/ocsf-okta-mapping.md) describes it. No real export was compared, so
a real log can differ. For example:

- Okta may not write a reset without a target, or a failed grant of admin rights, in this way.
- Okta can write a record each time that it sends a push or checks a policy. Here only some normal
  sign-ins have such records, and the sign-ins of the attacker have none.
