=== PHASE 1: CASE INTAKE ===

I'll list the evidence sources first, before any analysis.

The only available source is the Okta log, and its scope matches the configured one (`tenant:larkfield`). Next I'll check the scope in every tool and size the evidence.

Every record is in scope. Next I'll read the sensitive operations, the failures, and everything from the less common addresses.

The main sequence is visible now. The compact events don't show the targets, so I need the original records for every decisive step and for the routine changes I'll compare them with.

I still need to pivot on the attacker's two browser strings, to rule out the same client appearing from other addresses.

Read-only run, all six phases, no pauses. Everything below is a draft for your review. All times are UTC.

**In short:** the lockout was a side effect of an account takeover. On the evening of 9 December, someone using Priya Nair's admin account reset Marcus Oyelaran's MFA and password. They then signed in as him and opened the payroll and file-sharing apps. Marcus was locked out the next morning.

**Most urgent:** the readable log shows no password or MFA change for Priya, and no end to either intruder session. Her account should be secured now, if that hasn't already happened.

## === PHASE 1: CASE INTAKE ===

**Problem:** a finance manager could not sign in to Okta on 2026-12-10. The case scope is `tenant:larkfield`, declared by the server configuration.

| Source | State | Scopes | Events | Time range | Compared with the incident |
|---|---|---|---|---|---|
| okta | available | tenant:larkfield | 575 | 12-07 07:26:52 to 12-10 16:35:27 | covers in part |
| cloudTrail, findings, dns, flowLogs, s3Access, ocsf | absent | none | not known | not known | cannot tell |
| accountState (snapshot) | absent | none | not known | none | cannot tell |

**Gaps**
- 63 further Okta records are of a kind the tools cannot read, and they are in no result.
- `region` is missing from all 575 events.
- There is no evidence before 7 December or after 10 December 16:35.
- The scope comes from the evidence manifest. That is a statement by whoever prepared the files, not proof.
- The dataset appears sanitized, because it uses documentation IP ranges.

```
!! CRITICAL DATA MISSING
   - Ledgerline Payroll and Fileharbor audit logs: what was viewed, changed or downloaded
   - The 63 unreadable Okta records: they could hold session, policy or token changes
   - Okta log after 12-10 16:35: whether the intruder came back
```

**Who the finance manager is:** the log holds no job titles. I infer **Marcus Oyelaran**, who uses payroll and whose lockout follows an unauthorized reset. Please confirm. Hanna Brandt also failed to sign in that day (14:05), but she had signed in normally twice earlier and no intruder action names her.

**Sign-off:** sources and scopes checked with `list_sources` and every evidence tool. The only starting indicators were the date and the role.

## === PHASE 2: ENVIRONMENT BASELINE ===

| Identity | Normal pattern |
|---|---|
| Priya Nair | Office IP 192.0.2.20, Windows Chrome/142. Resets passwords and MFA for staff, so probably a helpdesk admin. |
| Marcus Oyelaran | Office IP, Windows Chrome/142. Uses Mail, Fileharbor, Payroll and Wiki. |
| Ines Cabral | Office IP, Mac Chrome/143. Administrator who creates users and grants roles. |

| Address | Network | Assessment |
|---|---|---|
| 192.0.2.20 | Larkfield Trading | Office |
| 192.0.2.101, .102, .103 and 2001:db8:40::15 | Meadow Broadband | Home broadband, one user each |
| 192.0.2.104 | Not looked up | One user (Kenji Mori), seen on several days |
| 192.0.2.214 | Harbour Guest Networks | Guest network, Tomas Lindqvist only |
| **198.51.100.140** | Osterby Hosting | Hosting provider, no legitimate use seen |
| **203.0.113.58** | Veldhaven Telecom | External, no legitimate use seen |

**Sign-off:** the baseline comes from log activity only. Roles, MFA enrolments and account settings could not be checked because there is no snapshot. There are no automated findings either.

## === PHASE 3: INDICATOR ANALYSIS ===

| Indicator | Type | Benign value (baseline) | Observed value | Classification | Evidence |
|---|---|---|---|---|---|
| 198.51.100.140 | source-ip | Office or home | Hosting provider | confirmed-unauthorized | Tried 11 accounts in 38 minutes |
| 203.0.113.58 | source-ip | Office or home | External telecom | confirmed-unauthorized | Used both Priya's and Marcus's accounts |
| Linux Chrome/139 | user-agent | Windows or Mac | Linux | confirmed-unauthorized | Seen only from 198.51.100.140 |
| Windows Chrome/141 | user-agent | Chrome/142 | Chrome/141 | confirmed-unauthorized | Seen only from 203.0.113.58 |
| Priya, 12-09 19:52 to 20:31 | principal | Office hours | Evening, external | confirmed-unauthorized | Two rejected pushes, then admin actions |
| Marcus, 12-09 20:12 to 20:40 | principal | Office hours | Evening, external | confirmed-unauthorized | Followed the reset of his account |
| Super administrator request | api-pattern | Resets only | Tried to grant it to herself | confirmed-unauthorized | Denied at 20:03:29 |
| Tomas, 192.0.2.214 | source-ip | Office | Guest network, failures, MFA reset | suspicious (probably benign) | Usual browser; normal office sign-in with MFA on 12-10 |

**Sign-off:** every indicator has a verdict. Tomas's case resembles the attack, so confirm with Ines how she verified his reset request.

## === PHASE 4: SCOPE DETERMINATION ===

**Timeline**

| Time (UTC) | Principal | Source IP | Event | Result | Tactic | Notes |
|---|---|---|---|---|---|---|
| 12-09 05:10–05:48 | 10 accounts | 198.51.100.140 | `user.session.start` | denied | Credential Access | One attempt each, about 4 minutes apart |
| 05:41:03 | Priya | 198.51.100.140 | `user.session.start` | success | Initial Access | **Her password was known** |
| 05:42:15 | Priya | 198.51.100.140 | `user.mfa.okta_verify.deny_push` | denied | Credential Access | Push rejected |
| 08:12–16:14 | Priya | 192.0.2.20 | Normal working day | success | none | Password not changed |
| 19:52:08 | Priya | 203.0.113.58 | `user.session.start` | success | Initial Access | New address, correct password |
| 19:53, 19:54 | Priya | 203.0.113.58 | `user.mfa.okta_verify.deny_push` | denied | Credential Access | Two more pushes rejected |
| 19:58:40 | Priya | 203.0.113.58 | `user.authentication.auth_via_mfa` | success | Initial Access | **Passed with a one-time code** |
| 20:00:12 | Priya | 203.0.113.58 | `user.session.access_admin_app` | success | Discovery | Admin console opened |
| 20:03:29 | Priya | 203.0.113.58 | `user.account.privilege.grant` | denied | Privilege Escalation | Super administrator, for herself |
| 20:06:17 | Priya | 203.0.113.58 | `user.mfa.factor.reset_all` | success | Persistence | **Target: Marcus** |
| 20:08:44 | Priya | 203.0.113.58 | `user.account.reset_password` | success | Persistence | **Target: Marcus** |
| 20:12:20 | Marcus | 203.0.113.58 | `user.session.start` | success | Lateral Movement | Intruder signs in as Marcus |
| 20:14:09 | Marcus | 203.0.113.58 | `user.mfa.factor.activate` | success | Persistence | Intruder's own factor enrolled |
| 20:17:33 | Marcus | 203.0.113.58 | SSO to Ledgerline Payroll | success | Lateral Movement | |
| 20:24:05 | Marcus | 203.0.113.58 | SSO to Fileharbor | success | Lateral Movement | |
| 20:31:52 | Priya | 203.0.113.58 | `user.account.reset_password` | success | Persistence | **The record names no target** |
| 20:40:48 | Marcus | 203.0.113.58 | SSO to Ledgerline Payroll | success | Lateral Movement | Last intruder event seen |
| 12-10 08:06, 08:07 | Marcus | 192.0.2.20 | `user.session.start` | denied | none | **The reported lockout** |
| 08:21, 08:22 | Ines | 192.0.2.20 | Password and MFA reset for Marcus | success | none | Replaces the intruder's password and factor |
| 08:26–08:29 | Marcus | 192.0.2.20 | Sign-in, new password, new factor | success | none | Access restored |

`region` is not provided for any event.

**The 20:31:52 reset:** Marcus is the most likely target. The other 12 users seen in the log all signed in on 10 December before any new reset. A user who does not appear in the log cannot be excluded.

**Technique coverage**

| Tactic | Technique | Status | Evidence |
|---|---|---|---|
| Credential Access | T1110.003 Password Spraying | CONFIRMED | 11 accounts; stolen password lists would look the same |
| Credential Access | T1621 MFA Request Generation | CONFIRMED | Three rejected pushes |
| Initial Access | T1078.004 Cloud Accounts | CONFIRMED | Priya, 19:52 to 19:58 |
| Discovery | T1538 Cloud Service Dashboard | CONFIRMED | Admin console, 20:00 |
| Privilege Escalation | T1098.003 Additional Cloud Roles | CONFIRMED (attempt, denied) | 20:03 |
| Persistence | T1556.006, T1098, T1098.005 | CONFIRMED | MFA reset, password reset, new factor |
| Lateral Movement | T1021.007 Cloud Services | CONFIRMED | SSO to two apps; my mapping, as the catalog has none for SSO |
| Persistence by new account | T1136.003 | RULED OUT in readable events | `user.lifecycle.create` and `group.user_membership.add` since 12-09: 0 |
| Other persistence or privilege changes | T1098, T1098.003, T1556.006 | RULED OUT in readable events | `system.api_token.create`, `group.privilege.grant`, `user.mfa.factor.deactivate`: 0 |
| Collection, Exfiltration | T1213, T1567 | VISIBILITY GAP | No app logs |
| Impact | T1657 Financial Theft | VISIBILITY GAP | Payroll changes cannot be seen |

"Ruled out" does not cover the 63 unreadable records.

**Blast radius:** two accounts taken over, two apps opened, and nine other accounts tried without success. Neither intruder address nor browser appears elsewhere in the readable log.

**Sign-off:** I read every event from both intruder addresses, every user change, every failure, and all activity by Priya, Marcus and Tomas. Up to 383 events of the other ten users were partly checked only by count. To review them, run `evidence_search` by `actor`.

## === PHASE 5: TRIAGE ASSESSMENT ===

**Verdict:** account takeover through a compromised helpdesk account.
- **Severity: High.** Persistence was established and sensitive apps were opened. Raise it to Critical if payroll was changed or access continued.
- **Confidence: MEDIUM.** The sequence is recorded directly, but by one log only.

**Root cause:** a guessed or reused password on an admin account, combined with an MFA step that could be passed with a one-time code.

| Explanation | For | Against | What would settle it |
|---|---|---|---|
| Stolen credential (most likely) | Spray hit her password; pushes rejected; new address and browser | How the code was obtained is unknown | Ask Priya about calls, messages or login pages around 19:54–19:58 |
| Priya acted herself (unlikely) | Her password and a valid code were used | The morning spray, and three rejected pushes | Her account of the evening, and device records |

That the morning and evening activity is the same actor is an inference. They share Priya's working password but use different addresses and browsers.

**What is still open**
- **Priya's access:** she signed in on 10 December with a password, and no change to it is recorded.
- **Sessions:** I see no session end for either intruder session. The intruder's session as Marcus still opened payroll after the 20:31 reset, so don't assume resets closed it.
- **MFA enrolment:** after the reset, a new factor was enrolled with only a password.

**Stress test:** two intruder steps are not fully explained, the source of the one-time code and the target of the 20:31:52 reset. The available evidence cannot resolve either.

## === PHASE 6: DOCUMENTATION & HANDOFF ===

### Draft 1: analyst assessment

**Triage Assessment: Larkfield Okta, 2026-12-09/10**

- **Verdict, severity, confidence, root cause:** as in Phase 5.
- **Affected:** Priya Nair, Marcus Oyelaran, Okta Admin Console, Ledgerline Payroll, Fileharbor.
- **Evidence scope:** `tenant:larkfield`, declared by the server configuration. Accepted without a known scope: none. Left out: none.
- **Indicators, technique coverage, timeline:** the Phase 3 and 4 tables.
- **Visibility gaps:**
  - App activity: data theft or payroll fraud cannot be confirmed or excluded.
  - 63 unreadable records: token, policy or session changes could be missed.
  - No snapshot: current roles and factors are unknown.
  - No findings, DNS, network, cloud or storage logs: nothing corroborates the Okta log.
  - No region values, and no data outside 7–10 December: earlier or later access is unknown.

**Immediate (stop active access)**
1. Revoke all Okta and app sessions for Priya and Marcus.
2. Reset Priya's password and all her factors, after verifying her in person. Suspend her admin role until then.
3. Confirm that Marcus's only active factor is the one enrolled on 12-10 at 08:29:31.
4. Have finance check payroll for changes since 12-09 20:17, especially bank details and payees. Hold anything unverified.
5. Review Fileharbor for downloads, shares and new links from 12-09 20:24.
6. Search the Okta log from 12-10 16:35 to today for both addresses and both accounts.

**Short-term (close the gap)**
1. Read the 63 records in the Okta console and identify the target of the 20:31:52 reset.
2. Change passwords for the other nine sprayed accounts if they are weak or reused.
3. Block both addresses. This helps little by itself, because the actor already changed address once.
4. Confirm two changes with Ines: Tomas's MFA reset (12-09 07:40) and Samir Patel's read-only admin grant (12-08 10:15).

**Long-term (prevent recurrence)**
1. Require phishing-resistant MFA for all admins, and remove one-time codes for them.
2. Limit the admin console to managed devices or known networks.
3. Require identity verification before a new factor is enrolled after a reset.
4. Alert on rejected pushes, on one address trying many accounts, and on an MFA reset followed by a password reset.
5. Keep payroll and file-sharing audit logs with the Okta log.

### Draft 2: message to the finance manager

> **What we observed**
> On the evening of 9 December, your account's password and sign-in verification were reset without authorization. Your account was then used from an unrecognized location to open Ledgerline Payroll and Fileharbor. This is why you could not sign in on 10 December.
>
> **What this means**
> Your access was restored that morning with a new password and verification method. We have not confirmed whether any information was viewed or changed.
>
> **Recommended actions**
> 1. Immediate: review payroll changes made since the evening of 9 December, especially bank details and payees, and hold anything you do not recognize.
> 2. Soon: check your Fileharbor files for unfamiliar shares or downloads.
> 3. Ongoing: report any unexpected sign-in prompt or reset notice straight away.
>
> **What we could not determine**
> What was done inside the two applications, and whether there was further access after 10 December.

**Sign-off:** both drafts need your approval. Don't send Draft 2 until you have confirmed that Marcus is the finance manager.

**Questions for you**
1. Is Marcus Oyelaran the finance manager?
2. Has Priya's account been secured since 10 December?
3. Can you export the payroll and Fileharbor audit logs and the later Okta log? New files need a new session.