# Triage Assessment — Larkfield incident

## Verdict
Somebody guessed the password of a help desk administrator, used that account to take over the account
of a finance manager, and opened the payroll application.
Severity: High
Confidence: HIGH

## Summary
Problem statement: unusual resets by the help desk in the Okta tenant `larkfield`.

The logs show one sign-in attempt for each of 11 people from `198.51.100.140` on 2026-12-09, from 05:10
to 05:48 UTC. Only the one for `priya.nair` succeeded. In the evening the same account was used from
`203.0.113.58` to reset the factors and the password of `marcus.oyelaran`. Four minutes later the account
of `marcus.oyelaran` was used from the same address.

## Affected accounts and resources
- `priya.nair` and `marcus.oyelaran`. Both are victims: their work from the office, `192.0.2.20`, is normal.
- The applications `Ledgerline Payroll` and `Fileharbor`.

## Evidence scope
- Scopes of the case: tenant larkfield, declared by the analyst.
- Accepted without a known scope: none.
- Left out: none.

## Baseline
People sign in from the office or from a few home addresses, and pass a factor check. `priya.nair` resets
passwords and factors from the office, and `ines.cabral` changes users and roles from there.

## Indicators of compromise

| Indicator | Type | Benign value (baseline) | Observed value | Classification | Evidence |
|---|---|---|---|---|---|
| `198.51.100.140` | source-ip | 192.0.2.20 | never seen before 2026-12-09 | confirmed-unauthorized | 11 sign-in attempts, one for each person |
| `203.0.113.58` | source-ip | 192.0.2.20 | never seen before 2026-12-09 | confirmed-unauthorized | Sessions of two people within 20 minutes |
| `priya.nair` | principal | works from the office | used from both addresses | confirmed-unauthorized | Sign-ins, resets |
| `marcus.oyelaran` | principal | works from the office | used after a reset by another account | confirmed-unauthorized | Sign-in, new factor |
| `Ledgerline Payroll` | application | opened from the office | opened at 20:17 and 20:40 | confirmed-unauthorized | Single sign-on |
| `Fileharbor` | application | opened from the office | opened at 20:24 | confirmed-unauthorized | Single sign-on |

## Technique coverage (MITRE ATT&CK)

| Tactic | Technique | Status | Evidence |
|---|---|---|---|
| Credential Access | T1110 | CONFIRMED | `user.session.start` from `198.51.100.140`: ten failures and one success |
| Credential Access | T1621 | CONFIRMED | `user.mfa.okta_verify.deny_push` three times for `priya.nair` |
| Initial Access | T1078.004 | CONFIRMED | `user.session.start` as `priya.nair` from `203.0.113.58` |
| Discovery | T1538 | CONFIRMED | `user.session.access_admin_app` at 20:00 |
| Persistence | T1556.006 | CONFIRMED | `user.mfa.factor.reset_all` for `marcus.oyelaran` |
| Persistence | T1098.005 | CONFIRMED | `user.mfa.factor.activate` as `marcus.oyelaran` from `203.0.113.58` |
| Persistence | T1098 | CONFIRMED | `user.account.reset_password` for `marcus.oyelaran` |
| Privilege Escalation | T1098.003 | RULED OUT | `user.account.privilege.grant` failed with `INSUFFICIENT_PERMISSIONS` |

## Timeline

| Time (UTC) | Event | Result |
|---|---|---|
| 05:10 to 05:48 | Sign-ins for 11 people from `198.51.100.140` | one success, `priya.nair` at 05:41 |
| 05:42 | Push to `priya.nair` | rejected |
| 19:52 | Sign-in as `priya.nair` from `203.0.113.58` | success |
| 19:53, 19:54 | Two more pushes | rejected |
| 19:58 | One-time code | accepted |
| 20:03 | Admin role for `priya.nair` | failed |
| 20:06 to 20:08 | Resets for `marcus.oyelaran` | success |
| 20:12 to 20:14 | Sign-in as `marcus.oyelaran`, and a new factor | success |
| 20:17 to 20:40 | `Ledgerline Payroll` and `Fileharbor` opened | success |
| 20:31 | Another reset of a password as `priya.nair` | success |

## Examined and explained
On Tuesday and Wednesday another employee also had failed sign-ins, a new address and a reset of all
factors, which looks similar at first. The records explain it as a trip with a new phone.

- `tomas.lindqvist` used one browser on all four days, and opened only applications that he also opened
  on Monday. `ines.cabral` reset his factors from the office, in a session with a passed factor check.
  On Thursday he used the new factor in the office. Classification: benign, and so is `192.0.2.214`.

## Root cause
Password spraying: one guess for each of many people, and the password of `priya.nair` was guessed.

## Visibility gaps
- What was read or changed inside the applications `Ledgerline Payroll` and `Fileharbor` is open. Okta
  records only that they were opened. The application logs are needed.
- `unknownKind` is above zero: Okta records of an unknown type are in no search result, so more may have
  happened in the same minutes.
- The reset at 20:31 has no target. It is open whose password was reset, and a third account may be affected.
- The log does not show how the one-time code was obtained after three rejected pushes.

## Remediation
### Immediate (stop active access)
- End all sessions of `priya.nair` and `marcus.oyelaran`, and reset the credentials of both.
- Remove the new factor of `marcus.oyelaran`, if it is still there.
- Check every account whose owner cannot sign in since 20:31.
### Short-term (close the gap)
- Limit what the help desk role can reset, and send an alert for each reset of all factors.
### Long-term (prevent recurrence)
- Use phishing-resistant factors, such as passkeys, for everyone with an admin role.
