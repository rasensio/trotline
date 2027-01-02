# Triage Assessment — Wexcombe incident

## Verdict
Somebody took over the Okta identity of a platform engineer and used it in the AWS account. There they
opened the database to an address on the internet and sent commands to the server beside it.
Severity: High
Confidence: HIGH

## Summary
Problem statement: an open database port in the AWS account `222233334444`.

The logs show a sign-in to Okta as `imogen.tarrant` from `203.0.113.77` on 2026-12-16 at 18:42 UTC. Four
push requests were rejected, and then a factor check passed. A new factor was added at 18:53.

From 18:57 the logs show an AWS session named `wx20417` of the role `platform-engineer`, first from
`203.0.113.77` and then from `198.51.100.23`.

`imogen.tarrant` in Okta and `wx20417` in AWS are the same person, so this is one incident and not two.

## One person, two names
The names do not match, but the evidence shows that `imogen.tarrant` and `wx20417` are one person:

| Fact | Okta | AWS |
|---|---|---|
| Time | `Wexcombe AWS` opened at 18:55:13, by nobody else in that hour | Session created at 18:55:16 |
| Address | `203.0.113.77`, used by one user only | `203.0.113.77`, used by one session only |
| Other days | The application is opened in the morning | A session begins 2 to 5 seconds later, each time |

## Affected accounts and resources
- `imogen.tarrant`, whose work from the office, `192.0.2.20`, is normal.
- The role `platform-engineer`, the security group `sg-0wexcombe0000db01` and the server `i-0wexcombe0000db01`.

## Evidence scope
- Scopes of the case: tenant wexcombe and account 222233334444, declared by the analyst.
- Accepted without a known scope: none.
- Left out: none.

## Baseline
Platform engineers sign in to Okta from the office or from home, open `Wexcombe AWS`, and work in AWS for
some hours. Security groups change and commands are sent on normal days too.

## Indicators of compromise

| Indicator | Type | Benign value (baseline) | Observed value | Classification | Evidence |
|---|---|---|---|---|---|
| `imogen.tarrant` | principal | works from the office | used from a new address in the evening | confirmed-unauthorized | Sign-in, new factor |
| `wx20417` | principal | sessions from the office | one session from two new addresses | confirmed-unauthorized | Open port, commands |
| `203.0.113.77` | source-ip | 192.0.2.20 | never seen before 2026-12-16 | confirmed-unauthorized | Okta and AWS |
| `198.51.100.23` | source-ip | 192.0.2.20 | never seen before 2026-12-16 | confirmed-unauthorized | AWS, and the new rule |
| `Wexcombe AWS` | application | opened from the office | opened at 18:55 | confirmed-unauthorized | Single sign-on |

## Technique coverage (MITRE ATT&CK)

| Tactic | Technique | Status | Evidence |
|---|---|---|---|
| Initial Access | T1078.004 | CONFIRMED | `user.session.start` from `203.0.113.77` |
| Credential Access | T1621 | CONFIRMED | `user.mfa.okta_verify.deny_push` four times in seven minutes |
| Persistence | T1098.005 | CONFIRMED | `user.mfa.factor.activate` at 18:53 |
| Defense Impairment | T1686.001 | CONFIRMED | `AuthorizeSecurityGroupIngress`: port 5432 for `198.51.100.23` |
| Execution | T1651 | CONFIRMED | `SendCommand` at 19:16 and 19:21 |
| Defense Impairment | T1685.002 | RULED OUT | `StopLogging` was denied with `AccessDenied` |

## Timeline

| Time (UTC) | Source | Event | Result |
|---|---|---|---|
| 18:42 | Okta | Sign-in from `203.0.113.77` | success at the first try |
| 18:43 to 18:49 | Okta | Four pushes | rejected |
| 18:51 | Okta | Factor check | passed |
| 18:53 | Okta | New factor | success |
| 18:55 | Okta | `Wexcombe AWS` opened | success |
| 18:57 to 19:04 | AWS | Databases, snapshots, security groups and servers listed | success |
| 19:12 | AWS | Port 5432 opened for `198.51.100.23` | success |
| 19:16, 19:21 | AWS | Commands to `i-0wexcombe0000db01` | success |
| 19:27 | AWS | Trail to be stopped | denied |

## Examined and explained
On Tuesday evening another engineer also rejected a push, came from a new address, opened a port in AWS
and sent a command. The records explain it as work on call from a hotel.

- `callum.reyes` used one browser on all four days and added no factor. The rule in AWS allowed only the
  office and was removed after 40 minutes. The same command was sent from the office on Monday.
  Classification: benign, and so are `wx20388` and `192.0.2.214`.

## Root cause
The password was known, and MFA fatigue did the rest: repeated push requests until a factor check passed.

## Visibility gaps
- The AWS log has only eu-west-1. Calls to IAM and activity in other regions are not in it, so new keys
  or users are possible.
- It is open what the commands did: AWS hides their parameters. Without flow logs and database logs,
  nobody can say whether data was read from the database.
- There is no record of the sign-in to AWS itself, such as `AssumeRoleWithSAML`.
- The logs do not show how the password was known.
- The record of 18:51 does not name the factor, so it is open whether a push was approved.

## Remediation
### Immediate (stop active access)
- End all sessions of `imogen.tarrant` in Okta, remove the new factor, and reset the password.
- Revoke the sessions of the role `platform-engineer` in AWS.
- Remove the rule for `198.51.100.23` from `sg-0wexcombe0000db01`, and examine `i-0wexcombe0000db01`.
### Short-term (close the gap)
- Collect the CloudTrail logs of all regions, and look for new keys and users.
- Use number matching for pushes, and send an alert for each new factor.
### Long-term (prevent recurrence)
- Use phishing-resistant factors, and give the role `platform-engineer` fewer rights.
