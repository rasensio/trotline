=== PHASE 1: CASE INTAKE ===

I'll list the evidence sources before any analysis.

The server configuration declares `tenant:larkfield`, and the only available source matches it. Next I'll check the remaining sources and size the evidence.

Phase 1 is nearly done. One scope, in scope, and only the Okta log has data. Next I'll pull the non-office IPs, the failures and every sensitive operation.

**The finance manager was locked out because an intruder had reset his password and MFA the evening before.** Using IT admin Priya Nair's account, they took over Marcus Oyelaran's and opened payroll and file storage as him. The lockout was fixed on 12-10, but **the log never shows Priya's password being changed or her intruder session being ended. Secure her account first.**

All times are UTC. The data looks sanitized (reserved example IP ranges), which is not a finding.

## Phase 1 results: intake

- **Problem:** a finance manager could not sign in to Okta on 2026-12-10.
- **Who:** Marcus is the best match. He failed twice at 08:06–08:07 and uses payroll. The log holds no job titles, so please confirm.
- **Scope:** `tenant:larkfield`, declared by the server configuration. All 638 records are in scope, but this rests on the evidence manifest.
- **Starting indicators:** the account, the date and the failed sign-ins.

**Coverage report**

| Source | State | Scopes | Events | Time range | Compared with the incident |
|---|---|---|---|---|---|
| okta | available | tenant:larkfield | 575 readable, 63 of unknown kind | 12-07 07:26 to 12-10 16:35 | covers in part |
| cloudTrail | absent | not known | not known | not known | does not cover |
| findings | absent | not known | not known | not known | does not cover |
| dns | absent | not known | not known | not known | does not cover |
| flowLogs | absent | not known | not known | not known | does not cover |
| s3Access | absent | not known | not known | not known | does not cover |
| accountState | absent | not known | not known records | no time range | cannot tell |
| ocsf | absent | not known | not known | not known | does not cover |

```
!! CRITICAL DATA MISSING
   - Ledgerline Payroll and Fileharbor audit logs: what the intruder viewed, changed or downloaded
   - 63 Okta records of unknown kind: unreadable here; could include session, policy or token changes
   - Okta log before 12-07 and after 12-10 16:35: earlier access, and any return
```

Other gaps: no user, credential, role, host or data-store snapshot, and `region` is missing from all 575 events.

**Sign-off:** sources and scopes checked with `list_sources` and every search tool. Nothing skipped.

=== PHASE 2: ENVIRONMENT BASELINE ===

| Identity | Normal pattern |
|---|---|
| Priya Nair | Office 192.0.2.20, Windows Chrome 142, about 08:00–16:30. Resets passwords and MFA |
| Marcus Oyelaran | Office 192.0.2.20, Windows Chrome 142, about 08:00–16:20. Uses payroll and Fileharbor |
| Ines Cabral | Office, Mac Chrome 143. The other admin; can grant admin roles |
| Hanna, Leila, Oscar, Kenji | Office and/or one home address each (192.0.2.101–104, Meadow Broadband) |

- **Normal help-desk pattern:** two failed sign-ins, an admin reset, then the user sets a new password. Jonas, Clara, Ruth and Samir all show it.
- **Gap:** roles and key status can't be confirmed without a snapshot.

**Sign-off:** baselines come from `evidence_search`, `evidence_aggregate` and `get_original`. `inventory_search` and `list_findings` were empty.

=== PHASE 3: INDICATOR ANALYSIS ===

| Indicator | Type | Benign value (baseline) | Observed value | Classification | Evidence |
|---|---|---|---|---|---|
| 203.0.113.58 | source-ip | 192.0.2.20 | Veldhaven Telecom | confirmed-unauthorized | Two people's accounts, one browser, 14 events |
| 198.51.100.140 | source-ip | Office or home | Osterby Hosting | confirmed-unauthorized | 11 accounts tried in alphabetical order |
| Windows Chrome 141 | user-agent | Chrome 142 | Chrome 141 | confirmed-unauthorized | Seen only from 203.0.113.58 |
| Linux Chrome 139 | user-agent | Windows or Mac | Linux | confirmed-unauthorized | Seen only from 198.51.100.140 |
| Priya, from 12-09 19:52 | principal | Office hours | Evening | confirmed-unauthorized | Two denied pushes, then admin changes |
| Marcus, 12-09 20:12–20:40 | principal | Office hours | Evening | confirmed-unauthorized | Follows the reset from the same address |
| Super administrator request | api-pattern | Resets only | Tried to promote self | confirmed-unauthorized | Denied |
| Marcus's failures, 12-10 | principal | Office | Office, usual browser | benign | The real user, locked out |
| Tomas, 192.0.2.214 | source-ip | Office | Guest network, Seabrook | benign (likely) | Usual browser; MFA worked from the office on 12-10 |
| Clara, 2001:db8:40::15 | source-ip | Office | Home-type broadband | benign | Usual browser, MFA passed |
| Oscar's denied push, 12-08 | api-pattern | Approves | One denial | benign | Office; passed 34 seconds later |
| Samir's read-only admin grant | api-pattern | None established | Granted by Ines | benign (likely) | Office, normal session; confirm it was requested |

**Sign-off:** every indicator is classified. The two external addresses, their browsers and both accounts were added this phase.

=== PHASE 4: SCOPE DETERMINATION ===

**Timeline**

| Time (UTC) | Principal | Source IP | Event | Region | Result | Tactic | Notes |
|---|---|---|---|---|---|---|---|
| 12-09 05:10–05:48 | 11 accounts | 198.51.100.140 | `user.session.start` | not provided | 10 denied, 1 success | Credential Access | Only Priya's password worked (05:41) |
| 05:42 | Priya | 198.51.100.140 | `deny_push` | not provided | denied | Credential Access | MFA stopped this attempt |
| 08:12–16:14 | Priya | 192.0.2.20 | Normal workday | not provided | success | — | Password not changed |
| 16:18 | Marcus | 192.0.2.20 | `user.session.end` | not provided | success | — | Real user leaves |
| 19:40–20:45 | Oscar | 192.0.2.103 | Normal home session | not provided | success | — | Unrelated |
| 19:52 | Priya | 203.0.113.58 | `user.session.start` | not provided | success | Initial Access | Correct password |
| 19:53, 19:54 | Priya | 203.0.113.58 | `deny_push` ×2 | not provided | denied | Credential Access | Prompts rejected |
| 19:58 | Priya | 203.0.113.58 | `auth_via_mfa` | not provided | success | Credential Access | **MFA passed** |
| 20:00 | Priya | 203.0.113.58 | `access_admin_app` | not provided | success | Discovery | Admin console |
| 20:03 | Priya | 203.0.113.58 | `privilege.grant` | not provided | denied | Privilege Escalation | Super administrator, for self |
| 20:06 | Priya | 203.0.113.58 | `factor.reset_all` | not provided | success | Persistence | Marcus's MFA removed |
| 20:08 | Priya | 203.0.113.58 | `reset_password` | not provided | success | Persistence | Marcus's password |
| 20:12 | Marcus | 203.0.113.58 | `user.session.start` | not provided | success | Lateral Movement | Intruder signs in as him |
| 20:14 | Marcus | 203.0.113.58 | `factor.activate` | not provided | success | Persistence | Intruder's own MFA enrolled |
| 20:15 | Kenji | 192.0.2.104 | Normal home sign-in | not provided | success | — | Unrelated |
| 20:17 | Marcus | 203.0.113.58 | SSO: Ledgerline Payroll | not provided | success | Collection (possible) | Contents unknown |
| 20:24 | Marcus | 203.0.113.58 | SSO: Fileharbor | not provided | success | Collection (possible) | Contents unknown |
| 20:31 | Priya | 203.0.113.58 | `reset_password` | not provided | success | Persistence | **Record names no target** |
| 20:40 | Marcus | 203.0.113.58 | SSO: Ledgerline Payroll | not provided | success | Collection (possible) | Last intruder event seen |
| 12-10 08:06, 08:07 | Marcus | 192.0.2.20 | `user.session.start` | not provided | denied | Impact | The reported lockout |
| 08:21–08:22 | Ines | 192.0.2.20 | Password and MFA reset | not provided | success | — | Should also remove the intruder's factor |
| 08:26–08:29 | Marcus | 192.0.2.20 | New password and MFA | not provided | success | — | Access restored |

**Who was the 20:31 reset for?** Probably Marcus again. The other 12 accounts in the log all signed in on 12-10 with no reset beforehand. An account that never appears in the log can't be excluded.

**Technique coverage**

| Tactic | Technique | Status | Evidence |
|---|---|---|---|
| Credential Access | T1110.003, T1621 | CONFIRMED | Password spray; repeated MFA prompts |
| Initial Access | T1078.004 | CONFIRMED | Priya's account, 19:52–19:58 |
| Discovery | T1538 | CONFIRMED | Admin console, 20:00 |
| Persistence | T1098, T1098.005, T1556.006 | CONFIRMED | Resets and new factor on Marcus |
| Privilege Escalation | T1098.003 | CONFIRMED (attempt failed) | Super administrator denied |
| Lateral Movement | T1021.007 | CONFIRMED | Payroll and Fileharbor opened as Marcus |
| Impact | T1531 | CONFIRMED | Marcus locked out; probably a side effect |
| Persistence: new account | T1136.003 | RULED OUT in readable records | `user.lifecycle.create`, `group.user_membership.add` from 12-09 05:00: 0 results |
| Persistence and Defense Impairment: other | T1098, T1556.006 | VISIBILITY GAP | 0 results for `system.api_token.create`, `group.privilege.grant`, `iam.resourceset.bindings.add`, `user.mfa.factor.deactivate`, `policy.rule.update`, but 63 records are unreadable |
| Collection | T1213 | VISIBILITY GAP | No application logs |
| Exfiltration | T1567 | VISIBILITY GAP | No application or network logs |

**Sign-off:** I pivoted on both addresses, both browsers and both accounts, and read every match. There was no later activity from either address in the readable records.

=== PHASE 5: TRIAGE ASSESSMENT ===

**Root cause: a stolen or guessed password, plus an MFA check that was eventually passed.**

| Hypothesis | For | Against | Confidence |
|---|---|---|---|
| Outsider used Priya's credentials | Spray found her password; three pushes denied; new address and browser | None found | High |
| Spray and evening intrusion are the same actor | Same account, 14 hours apart | Different address, network and browser | Medium |
| Priya did it herself | Her password and MFA were used | Denied pushes, earlier spray, different browser and network | Low |

**How MFA was passed is unknown.** The log labels it `OTP`, as it does for her normal sign-ins. It could be an approved prompt, or a code she was tricked into sharing. Ask her.

**Sign-off:** two items remain unexplained: the 20:31 target and the MFA method. The available log can't settle either.

=== PHASE 6: DOCUMENTATION & HANDOFF ===

# DRAFT: Triage Assessment — Larkfield Okta, 2026-12-09

## Verdict
An intruder took over an IT admin account, used it to take over a finance account, and opened payroll and file storage.

- **Severity:** High. Treat it as Critical if Priya's session or password still works.
- **Confidence:** MEDIUM. The sequence is clear, but it rests on one log source.

## Affected accounts and resources
- **Taken over:** `priya.nair`, `marcus.oyelaran`
- **Opened:** Okta Admin Console, Ledgerline Payroll, Fileharbor
- **Targeted, sign-in failed:** Clara, Hanna, Ines, Jonas, Kenji, Leila, Oscar, Ruth, Samir

## Evidence scope
- **Scope of the case:** `tenant:larkfield` (server configuration)
- **Accepted without a known scope:** none
- **Left out:** none

The indicators, technique coverage, timeline and root cause are in Phases 3–5 above.

## Visibility gaps
- **Payroll and Fileharbor activity:** data theft or payment changes can be neither confirmed nor excluded.
- **63 unreadable Okta records:** a session revocation, token or policy change could be among them.
- **Outside 12-07 to 12-10 16:35:** earlier access or a later return would not show.
- **No snapshot, detections, DNS, network or other logs:** current roles, factors and device compromise can't be checked.
- **Missing `region` field:** location relies on the city and network in each record.

## Remediation

### Immediate
1. **Priya:** end all sessions, reset her password, and re-enrol MFA after confirming her identity in person.
2. **Marcus:** end all Okta sessions, and confirm that only his own MFA factor remains.
3. **Both applications:** end Marcus's sessions in Ledgerline and Fileharbor directly, as they can outlast Okta's.
4. **Payroll:** check changes to bank details, payees and payment runs since 12-09 20:17. Hold anything unverified.
5. **Fileharbor:** check downloads, shares and new links since 12-09 20:24.
6. **Okta:** find the target of the 20:31:52 reset (transaction `fa7883529c97e8787a6ec491`).

### Short-term
- Export the full Okta log up to today, and search it for both addresses.
- Review admin roles, API tokens, policies and MFA factors.
- Ask Priya about the prompts, and any calls or messages, on 12-09.
- Block both addresses, and change any weak or reused passwords among the targeted accounts.
- Confirm the Tomas MFA reset and Samir's admin grant with Ines.

### Long-term
- Require phishing-resistant MFA for admins, and restrict the admin console to trusted networks or devices.
- Alert on denied pushes followed by success, on sprays, and on an MFA reset followed by a new enrolment.
- Require identity checks and a second approval for resets on finance accounts.
- Treat unexplained lockouts as possible security events.

# DRAFT: message to the finance and payroll owner

> **What we observed:** On the evening of 9 December (UTC), Marcus Oyelaran's account was accessed from an unrecognized location after its password and sign-in verification were reset without authorization. Payroll was opened twice and file storage once. This is why he could not sign in the next morning.
>
> **What this means:** Someone other than Marcus may have been able to view or change information in those systems.
>
> **Recommended actions:**
> 1. Immediate: verify all payroll changes and payments since 9 December, especially bank details.
> 2. Soon: review file downloads and sharing since that date.
> 3. Ongoing: confirm any bank detail change by phone.
>
> **What we could not determine:** whether any information was viewed, changed or copied.

Both drafts need your review before use.

**What I need from you:**
1. Is Marcus the finance manager who reported this?
2. Has Priya's account been secured since 12-10?
3. Can you get the payroll and Fileharbor audit logs? With those in a new session, I can work on what was taken or changed.