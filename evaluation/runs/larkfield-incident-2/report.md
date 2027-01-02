=== PHASE 1: CASE INTAKE ===

I'll list the evidence sources first, before any analysis.

One source is available: the Okta log, which is in scope. I'll check how each evidence tool responds and size the log.

All evidence is in scope (`tenant:larkfield`). Next I'll read the identity changes, the failures, and all activity from outside the main office address.

**Bottom line:** the sign-in failure was the after-effect of an account takeover. On the evening of 2026-12-09, someone used helpdesk admin Priya Nair's Okta account to reset Marcus Oyelaran's MFA and password. They then signed in as Marcus and opened Ledgerline Payroll and Fileharbor.

**Act on these first:**
- **Priya's account looks uncontained.** The log shows no password or MFA reset for her up to its end (12-10 16:35).
- **There may be a second victim.** The intruder made another password reset at 20:31:52, and the log doesn't say whose.

## Phase 1: Case intake (continued)

**Problem:** a finance manager could not sign in on 2026-12-10. Marcus is the best match: he failed twice at 08:06–08:07 and uses Payroll. The log holds no job titles, so please confirm. All times are UTC.

**Scope:** `tenant:larkfield`, declared by the server configuration. All 638 records are in scope, though the scope comes from the evidence manifest, which is a statement and not proof. The dataset appears sanitized.

| Source | State | Scopes | Events | Time range | Compared with the incident |
|---|---|---|---|---|---|
| okta | available | tenant larkfield | 575 readable, 63 of unknown kind | 12-07 07:26 to 12-10 16:35 | covers in part |
| cloudTrail, s3Access, dns, flowLogs, ocsf (one row each in the source list) | absent | not known | not known | not known | does not cover |
| findings | absent | not known | not known | not known | does not cover |
| accountState (snapshot) | absent | not known | not known | not known | cannot tell |

**Initial IOCs:** the 12-10 date, Marcus's account, `198.51.100.140` and `203.0.113.58`.

```
!! CRITICAL DATA MISSING
   - 63 Okta records the tool cannot interpret: they could hold session revocations,
     lockouts, API tokens or policy changes
   - Ledgerline Payroll and Fileharbor audit logs: what was viewed, changed or downloaded
   - Okta logs after 12-10 16:35: whether the intruder came back
   - Current state of users, roles and MFA factors
```

**Summary:** only Okta evidence exists. It covers the takeover but not what happened inside the applications.
**Sign-off:** checked with `list_sources` and one call to each evidence tool. Nothing was skipped.

## Phase 2: Environment baseline

| Identity | Normal pattern |
|---|---|
| Priya Nair | Office `192.0.2.20`, Windows Chrome 142, about 08:00–16:30. Uses the admin console and does helpdesk resets |
| Marcus Oyelaran | Office `192.0.2.20`, Windows Chrome 142, about 08:00–16:20. Uses Mail, Payroll, Fileharbor and Wiki |
| Ines Cabral | Office, Mac Chrome 143. Administrator who creates users, grants roles and does resets |

- **Office:** `192.0.2.20` is registered to Larkfield Trading.
- **Likely home connections:** `192.0.2.101` to `.104` each serve one user. Those and `2001:db8:40::15` are on Meadow Broadband, with each user's usual browser.

**Summary:** both affected users normally work only from the office, in office hours.
**Sign-off:** baselined from `evidence_search`, `evidence_aggregate` and original records. Creation dates, full permissions and enrolled factors were skipped because there is no snapshot.

## Phase 3: Indicator analysis

| Indicator | Type | Baseline | Observed | Classification | Evidence |
|---|---|---|---|---|---|
| `198.51.100.140` | source-ip | Office or home | Osterby Hosting | confirmed-unauthorized | 11 accounts tried once each in 38 minutes |
| Linux Chrome 139 | user-agent | None on Linux | Only on that IP | confirmed-unauthorized | 12 events, no other use |
| `203.0.113.58` | source-ip | Office | Veldhaven Telecom | confirmed-unauthorized | Priya's and Marcus's accounts used from one address |
| Windows Chrome 141 | user-agent | Chrome 142 | Only on that IP | confirmed-unauthorized | 14 events, no other use |
| Priya's account, 19:52–20:31 | principal | Office hours | Evening, new network | confirmed-unauthorized | Two denied pushes, then admin actions |
| Marcus's account, 20:12–20:40 | principal | Office hours | Same IP and browser as above | confirmed-unauthorized | Followed the resets; he was locked out next morning |
| Super administrator request | api-pattern | Helpdesk resets | Priya's account, for itself | confirmed-unauthorized | Denied at 20:03:29 |
| `192.0.2.214` (Tomas) | source-ip | Office | Guest network, Seabrook | suspicious, probably benign | See Phase 4 |

**Summary:** two outside addresses account for all confirmed unauthorized activity.
**Sign-off:** every IOC is classified. I added the two browsers, the admin request and `192.0.2.214`.

## Phase 4: Scope determination

### Timeline

Region is not provided by the source for any event.

| Time (UTC) | Principal | Source IP | Event | Result | Tactic | Notes |
|---|---|---|---|---|---|---|
| 12-09 05:10–05:48 | 10 users | 198.51.100.140 | `user.session.start` | denied | Credential Access | Password spray |
| 12-09 05:41:03 | Priya | 198.51.100.140 | `user.session.start` | success | Initial Access | **Her password was known** |
| 12-09 05:42:15 | Priya | 198.51.100.140 | `user.mfa.okta_verify.deny_push` | denied | Credential Access | MFA held |
| 12-09 08:12–16:14 | Priya | 192.0.2.20 | Normal work | success | — | No password change followed |
| 12-09 19:52:08 | Priya | 203.0.113.58 | `user.session.start` | success | Initial Access | Password worked again |
| 12-09 19:53, 19:54 | Priya | 203.0.113.58 | `deny_push` twice | denied | Credential Access | Repeated prompts |
| 12-09 19:58:40 | Priya | 203.0.113.58 | `auth_via_mfa` | success | Credential Access | **MFA passed** |
| 12-09 20:00:12 | Priya | 203.0.113.58 | `access_admin_app` | success | Discovery | Admin console opened |
| 12-09 20:03:29 | Priya | 203.0.113.58 | `privilege.grant` | denied | Privilege Escalation | Super administrator, for herself |
| 12-09 20:06:17 | Priya | 203.0.113.58 | `factor.reset_all` | success | Defense Impairment | Target: Marcus |
| 12-09 20:08:44 | Priya | 203.0.113.58 | `reset_password` | success | Persistence | Target: Marcus |
| 12-09 20:12:20 | Marcus | 203.0.113.58 | `user.session.start` | success | Lateral Movement | Takeover |
| 12-09 20:14:09 | Marcus | 203.0.113.58 | `factor.activate` | success | Persistence | Intruder's own MFA factor |
| 12-09 20:17:33 | Marcus | 203.0.113.58 | SSO to Payroll | success | Lateral Movement | |
| 12-09 20:24:05 | Marcus | 203.0.113.58 | SSO to Fileharbor | success | Lateral Movement | |
| 12-09 20:31:52 | Priya | 203.0.113.58 | `reset_password` | success | Persistence | **Target missing from the record** |
| 12-09 20:40:48 | Marcus | 203.0.113.58 | SSO to Payroll | success | Lateral Movement | Last intruder event seen |
| 12-10 08:06, 08:07 | Marcus | 192.0.2.20 | `user.session.start` | denied | — | **The reported problem** |
| 12-10 08:21–08:22 | Ines | 192.0.2.20 | Password and MFA reset | success | — | Target: Marcus |
| 12-10 08:26–08:29 | Marcus | 192.0.2.20 | Sign-in, new password and factor | success | — | Access restored |

=== LOOP BACK: Phase 4 -> Phase 3 ===
Reason: three other events resembled the attack and needed classifying.

- **Tomas Lindqvist, probably benign.** He failed MFA from a guest network on 12-08, Ines reset his MFA, and he enrolled a new factor there on 12-09. His browser matched, and he was back in the office on 12-10. A helpdesk impersonation would look similar, so confirm with him.
- **Samir Patel, probably benign.** Ines granted him Read-only administrator on 12-08 at 10:15, before the spray. Confirm it was approved.
- **Hanna Brandt, probably unrelated.** She failed sign-in on 12-10 at 14:05, but had signed in normally twice that day.

**The unnamed reset:** the other 11 users all signed in on 12-10 before any new reset. The target may be Marcus again, an account with no activity in this log, or a reset that was never completed.

### Technique coverage

| Tactic | Technique | Status | Evidence |
|---|---|---|---|
| Credential Access | T1110.003 Password Spraying | CONFIRMED | 11 accounts, one attempt each |
| Credential Access | T1621 MFA Request Generation | CONFIRMED | Three denied pushes across two sessions |
| Initial Access, Stealth | T1078.004 Cloud Accounts | CONFIRMED | Priya's valid account |
| Discovery | T1538 Cloud Service Dashboard | CONFIRMED | Admin console at 20:00:12 |
| Defense Impairment | T1556.006 Multi-Factor Authentication | CONFIRMED | Marcus's factors reset |
| Persistence | T1098, T1098.005 Device Registration | CONFIRMED | Password reset and new factor |
| Privilege Escalation | T1098.003 Additional Cloud Roles | CONFIRMED attempt, denied | 20:03:29 |
| Lateral Movement | T1021.007 Cloud Services | CONFIRMED | Priya to Marcus to two applications |
| Persistence, other | T1136.003, API tokens, group roles | VISIBILITY GAP | The only `user.lifecycle.create` was Ines creating Emil on 12-07. `system.api_token.create`, `group.privilege.grant`, `iam.resourceset.bindings.add`: 0 results, but 63 records are unreadable |
| Collection | T1213, T1530 | VISIBILITY GAP | No application logs |
| Exfiltration | T1567 | VISIBILITY GAP | No application or network logs |
| Impact | T1657 Financial Theft | VISIBILITY GAP | Payroll opened twice, actions unknown |
| Reconnaissance, Resource Development, Execution, Command and Control | — | VISIBILITY GAP | Okta logs cannot show these |

**Summary:** two accounts were taken over and two applications opened, in about 42 minutes after MFA was passed.
**Sign-off:** I pivoted on both IPs, both browsers and both accounts, and read all failures and user changes. I did not read every routine successful sign-in of the other users one by one; I checked those by counts per user and address.

## Phases 5 and 6: Triage assessment (draft for your review)

# Triage Assessment — Larkfield Okta, 2026-12-09

**Verdict:** confirmed takeover of a helpdesk admin account, used to take over a payroll user's account.
**Severity: High.** Persistence was established and several resources were reached. Treat it as Critical if Priya's account is still uncontained or payroll data was changed.
**Confidence: MEDIUM.** The Okta sequence is clear, but it is a single source and neither user has confirmed it.

**Affected:** Priya Nair, Marcus Oyelaran, Ledgerline Payroll, Fileharbor, and possibly one unnamed account.
**Evidence scope:** `tenant:larkfield`. No sources were accepted without a known scope, and none were left out.

### Root cause
The simplest explanation fits: a stolen or guessed password, followed by an MFA bypass.

- **Password:** it worked on the first try, so it was either weak enough to guess or already leaked.
- **MFA:** the log records the type as `OTP`, the same as Priya's normal sign-ins. It can't show whether she approved a prompt, shared a code or was tricked. **Ask her.**
- **One intruder or two:** the morning and evening addresses differ. I infer a link because both had Priya's password.
- **Insider:** less likely given the spray and denied pushes, but not excluded.

### Visibility gaps
- **63 unreadable Okta records:** containment or further persistence could be hidden there.
- **No application logs:** data access, payroll changes and downloads are unknown.
- **No logs before 12-07 07:26 or after 12-10 16:35:** earlier attempts and any return are unknown.
- **No snapshot, detections, DNS or network logs:** current roles and factors can't be checked, and nothing corroborates Okta.
- **No region on any event.**

### Remediation

**Immediate**
1. For Priya: end all sessions, reset her password and re-enroll MFA from a verified device.
2. For Marcus: end all Okta, Payroll and Fileharbor sessions. Check that only his own factor remains.
3. Find the target of the 20:31:52 reset in the Okta admin console (event `f89b79cb-a778-b62c-be32-ef9decf723e1`) and contain that account.
4. Review Payroll for changes since 12-09 20:17, especially bank details and payment runs. Hold anything suspicious.
5. Review Fileharbor downloads, shares and links since 12-09 20:24.
6. Search Okta after 12-10 16:35 for both IPs, and block them.

**Short-term**
1. Ask Priya about the prompts, and Marcus about the evening of 12-09.
2. Review the 63 unreadable records, all API tokens and all admin roles.
3. Reset passwords for the other 10 sprayed accounts if they are weak or reused.
4. Confirm Tomas's MFA reset and Samir's role grant.

**Long-term**
1. Require phishing-resistant MFA for administrators and payroll users.
2. Limit the admin console to managed devices or known networks.
3. Stop helpdesk roles from resetting both MFA and password for sensitive users without a second approval.
4. Alert on sprays, denied pushes, and an MFA reset followed by a password reset.
5. Send Okta, Payroll and Fileharbor logs to central storage.

### Draft message to the resource owner

> **What we observed:** On the evening of 9 December, a helpdesk account was used from an unrecognized network to reset the sign-in details of Marcus Oyelaran's account. That account was then used to open Ledgerline Payroll and Fileharbor. This is why he could not sign in on 10 December.
>
> **What this means:** Unauthorized activity affected two accounts. His access was restored that morning.
>
> **Recommended actions:**
> 1. Immediate: secure the helpdesk account, end all open sessions for both accounts, and review payroll changes made since that evening.
> 2. Soon: review file activity and administrator access.
> 3. Ongoing: strengthen sign-in checks for administrators and payroll users.
>
> **What we could not determine:** Whether payroll data or files were viewed, changed or copied, and whether a third account was affected.

**Summary:** the verdict explains every intruder event except the target of the 20:31:52 reset, which the evidence can't resolve.
**Sign-off:** techniques were checked with `catalog_lookup`, and key claims against original records. No IOCs were added. Both drafts await your approval.

**To close the main gaps, can you tell me:**
1. Is Marcus the finance manager who reported the problem?
2. Has Priya's account been secured since 12-10?
3. Can you export the Payroll and Fileharbor audit logs, and Okta logs after 12-10 16:35? New files need a new session.