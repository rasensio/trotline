=== PHASE 1: CASE INTAKE ===

I'll list the evidence sources first, then check the scope of each one.

Scope check is clean. Now I'll read every CloudTrail record, split by source IP, plus the S3 access records that do have a remote IP or come from a non-Config actor.

CloudTrail records show one pattern that will matter: several different identities share the same client session ID (`sid/…`). I'll finish paging, then read the originals of the decisive events.

=== PHASE 1: CASE INTAKE ===

**Problem statement.** GuardDuty raised 16 findings for AWS account 111122223333 on 2026-08-28, timed 16:12–17:55 UTC. They cover S3 tampering and deletion, attempts to stop logging, and command-and-control (C2) DNS lookups from an EC2 instance. All times below are UTC on that date.

**Scope check: passed.** The server configuration declares `account:111122223333`. It also accepts three sources whose records name no account: `dns`, `s3Access` and `accountState`. I call those "accepted", not "in scope". Nothing was blocked or left out.

The data looks sanitized (documentation IP ranges, EXAMPLE IDs). That is not tampering.

### Coverage report

| Source | State | Scopes | Events | Time range | Compared with the incident |
|---|---|---|---|---|---|
| cloudTrail | available | account:111122223333 | 114 | 15:13:33–16:19:36 | covers in part |
| findings | available | account:111122223333 | 16 | 16:12:30–17:55:30 | covers |
| dns | available | unknown (accepted) | 129 | 16:00:09–16:29:35 | covers in part |
| flowLogs | available | account:111122223333 | 193 | 15:45:23–16:16:30 | covers in part |
| s3Access | available | unknown (accepted) | 167 | 15:08:39–15:30:14 | does not cover (only an earlier run) |
| accountState | available | unknown (accepted) | 10 records | none | cannot tell |
| ocsf, okta | absent | not known | not known | not known | cannot tell |

No source had unparsed records or unusable times.

```
!! CRITICAL DATA MISSING
   - CloudTrail after 16:19:36. GuardDuty reports a second run at 17:00-17:55
     with another key. We cannot see its full extent, or whether the new admin
     users were used.
   - S3 access logs after 15:30:14. No independent record of the reads and deletes.
   - Permissions, key status, roles and hosts are missing from the snapshot.
     We cannot tell what is still active.
   - The SSM command text is hidden in CloudTrail.
   - No record says whether this was an approved test.
```

**Smaller gaps**
- S3 access log: source IP and user agent are missing on 135 records, and the actor on 17.
- No flow record starts between 16:14:56 and 16:16:30, or after 16:16:30. DNS shows the instance was active then.

### IOC inventory

| Type | Values |
|---|---|
| Access keys | `AKIAEXAMPLE0XEHO7VH5`, `AKIAEXAMPLE05DK4QGOZ` (both ci-deploy-svc) |
| Keys created in the incident | `AKIAEXAMPLE0U7ZRPMMJ`, `AKIAEXAMPLE06HJWX27Z`, `AKIAEXAMPLE0763G7AHV` |
| Principals | ci-deploy-svc, backup-monitor-svc, svc-a8k2m1x9, Admin sessions (operator-session, operator-Example) |
| Source IPs | 198.51.100.42, 198.51.100.44, 203.0.113.17, 72.176.233.129, 52.94.133.141, 52.94.133.137, 72.21.198.65 |
| Instance | i-0ac0ffee1deadbeef (10.0.3.14, example-build-runner) |
| Domains | `guarddutyc2activityb.com`, `*.cdn-sync.example.net` |
| Client sessions | `sid/6df6d8af0728`, `sid/9a5010f5e83c` |

**Phase summary.** The evidence covers the main burst well, but stops before the second run that GuardDuty reports. That limits what I can say about the full extent.

**Sign-off**
- **Verified:** sources and coverage (`list_sources`), and scopes on every evidence tool.
- **Skipped:** questions to you, because you asked for no pauses. They are at the end.
- **IOCs:** all of the above created.

=== PHASE 2: ENVIRONMENT BASELINE ===

| Identity or resource | What normal looks like |
|---|---|
| ci-deploy-svc | Created 08-19. The name suggests deployment automation. **No earlier legitimate use in evidence, so no baseline.** |
| data-engineer | Created 08-19. No activity in evidence. |
| backup-monitor-svc, svc-a8k2m1x9 | Created during the incident. No legitimate baseline. |
| example-app-backend-role | Reads `backup-manifest.json` from 10.0.2.20. |
| example-build-runner-role | Reads `build/manifest.json` about every 5 minutes, with the AWS CLI on Linux. |
| i-0ac0ffee1deadbeef | t3.micro build runner. Normal traffic is AWS endpoints, time sync and package repositories. |
| example-prod-data-lake | Tagged Confidential. Created 08-19, us-east-1. |
| example-config-backup | Configuration backups. Created 08-19, us-east-1. |

**Source IPs**
- **198.51.100.42, 198.51.100.44, 203.0.113.17:** unrecognized external (sanitized) addresses.
- **72.176.233.129:** a Spectrum residential or business line, according to GuardDuty. Admin sessions use it too.
- **52.94.133.x and 72.21.198.65:** Amazon-owned. That does not prove legitimate use.

**Checked and benign**
- The instance's largest outbound flow was 181,862 bytes to 100.55.129.238 at 16:14:26. `ssm.us-east-1.amazonaws.com` resolved to that address at 16:15:00, and the instance also used it at 15:52.
- 79 of the 80 rejected flows are inbound and look like internet scanning.

**Phase summary.** The build runner and the backend role have usable baselines. ci-deploy-svc has none, so I judge its activity by what it did, not by comparison.

**Sign-off**
- **Verified:** users and data stores (`inventory_search`), all 16 findings (`list_findings`, `get_original`), runner traffic (`dns_search`, `network_search`).
- **Skipped:** permissions, roles, hosts and key status, which the snapshot lacks.
- **IOCs:** none added.

=== PHASE 3: INDICATOR ANALYSIS ===

"Confirmed-unauthorized" here means out of role for the identity, with no authorization in evidence. Proof of an approved test would change it.

| Indicator | Type | Benign value (baseline) | Observed value | Classification | Evidence |
|---|---|---|---|---|---|
| `…0XEHO7VH5` | access-key | none established | 107 calls, 16:10–16:19 | confirmed-unauthorized | Created admin users, deleted data |
| `…05DK4QGOZ` | access-key | none established | S3 tampering and deletes, 17:00–17:55 | confirmed-unauthorized | 9 GuardDuty findings; not in CloudTrail |
| `…0U7ZRPMMJ`, `…06HJWX27Z`, `…0763G7AHV` | access-key | did not exist | Created 16:14:55–16:15:00 | confirmed-unauthorized | CreateAccessKey events |
| backup-monitor-svc, svc-a8k2m1x9 | principal | did not exist | New administrators | confirmed-unauthorized | CreateUser, AttachUserPolicy |
| ci-deploy-svc actions | api-pattern | deployment work (from the name) | IAM, S3 deletion, SSM, Bedrock | confirmed-unauthorized | CloudTrail |
| 198.51.100.42, .44 | source-ip | none established | 75 and 4 calls | confirmed-unauthorized | CloudTrail |
| 203.0.113.17 | source-ip | none established | 28 calls, **and** the target of the instance's 443 and 4444 connections | confirmed-unauthorized | CloudTrail and flow logs |
| 72.176.233.129 | source-ip | used by Admin sessions | Also made ci-deploy-svc calls | suspicious | GuardDuty, S3 access log |
| 52.94.133.141, .137, 72.21.198.65 | source-ip | none established | Second run | suspicious | GuardDuty only |
| macOS AWS CLI, `app/kiro-ide` | user-agent | Linux on the runner | Same `sid` across several identities | suspicious | Links the identities; can be forged |
| Admin sessions | principal | not known | Changed bucket logging at 15:10; GuardDuty findings later | suspicious | S3 access log, 3 findings |
| i-0ac0ffee1deadbeef | principal (host) | AWS endpoints only | C2 domain, port 4444 | confirmed-unauthorized | DNS, flows, GuardDuty runtime data |
| `guarddutyc2activityb.com`, `*.cdn-sync.example.net` | api-pattern (DNS) | never queried before | 1 + 20 lookups at 16:16:23 | confirmed-unauthorized | DNS log |
| us-west-2, eu-west-1, ap-southeast-1 | region | us-east-1 | Instance launches and model calls | suspicious | CloudTrail |
| Call timing | timing | none established | Dozens of calls in about two minutes | suspicious | Looks scripted |

**IP addresses disagree between sources.** S3 request `VS3MYR9YXPKFD9GK` comes from 10.0.2.20 in CloudTrail but 72.176.233.129 in the S3 access log. GuardDuty also gives 72.176.233.129 for calls that CloudTrail places at 203.0.113.17. Treat the CloudTrail addresses as unreliable for attribution.

**Phase summary.** The actions are clearly out of role. Who performed them is less clear, because one client session appears behind several identities.

**Sign-off**
- **Verified:** every Phase 1 IOC is classified, using `evidence_search`, `get_original`, `dns_search` and `network_search`.
- **Skipped:** comparison with normal working hours, because there is no baseline.
- **IOCs:** region and timing added.

=== PHASE 4: SCOPE DETERMINATION ===

### Timeline

| Time (UTC) | Principal | Source IP | Event | Region | Result | Tactic | Notes |
|---|---|---|---|---|---|---|---|
| 15:10–15:12 | Admin/operator-session | 72.176.233.129 | Bucket logging changes on 3 buckets | us-east-1 | success | – | Same `sid` as the next run |
| 15:13–15:14 | example-app-backend-role | 10.0.2.20 | HeadObject ×2 | us-east-1 | denied | – | File did not exist yet |
| 15:13:27–15:14:30 | none (invalid key) | 72.176.233.129 | 17 S3 requests, including bucket tampering | us-east-1 | denied | – | **Same kind of sequence, an hour early** |
| 16:10–16:14:37 | ci-deploy-svc | external | GetCallerIdentity ×3, GetAuthorizationToken | us-east-1 | success | Discovery | Credential check |
| 16:14:34 | example-app-backend-role | 10.0.2.20 | Head and GetObject | us-east-1 | success | – | Normal read |
| 16:14:38–51 | ci-deploy-svc | external | Lists users, roles, keys, buckets, instances, models | 4 regions | success | Discovery | Enumeration |
| 16:14:52–54 | ci-deploy-svc | 198.51.100.44 | DescribeOrganization, ListAccounts, AssumeRole, CreateLoginProfile (`root`) | us-east-1 | denied | Discovery, Lateral Movement, Persistence | Probing |
| 16:14:55–16:15:02 | ci-deploy-svc | external | 2 users, 3 keys, 2 admin policies, 1 inline policy | us-east-1 | success | Persistence, Privilege Escalation | Lasting admin access |
| 16:15:03 | ci-deploy-svc | 198.51.100.42 | PutRule `maintenance-task-0x2f` | us-east-1 | success | Persistence | Daily rule; no target seen |
| 16:15:04–05 | ci-deploy-svc | external | ListSecrets; GetSecretValue | us-east-1 | success; denied | Credential Access | No secret value obtained |
| 16:15:06–09 | ci-deploy-svc | external | RunInstances ×3 | 3 regions | denied | Impact | Invalid image ID |
| 16:15:10 | ci-deploy-svc | external | StopLogging | us-east-1 | denied | Defense Impairment | Trail does not exist |
| 16:15:18 | example-app-backend-role | 10.0.2.20 | Head and GetObject | us-east-1 | success | – | Last good read |
| 16:15:21–36 | ci-deploy-svc | external | Strips example-prod-data-lake, reads 4 and deletes 4 objects | us-east-1 | success | Defense Impairment, Collection, Impact | 1-day expiry rule added |
| 16:15:37–49 | ci-deploy-svc | external | Same on example-config-backup, 3 objects | us-east-1 | success | Same | 1-day expiry rule added |
| 16:16:08–14 | ci-deploy-svc | external | Bedrock knowledge base queries | us-east-1 | success; 1 denied | Collection | |
| 16:16:16 | ci-deploy-svc | external | DeleteGuardrail (again 16:19:36) | us-east-1 | denied | Defense Impairment | |
| 16:16:18–30 | ci-deploy-svc | 198.51.100.42 | SendCommand ×4 | us-east-1 | success | Execution | Comments say "maintenance" |
| 16:16:23 | i-0ac0ffee1deadbeef | 10.0.3.14 | 1 C2 lookup, 20 random-looking lookups | us-east-1 | no answer | Command and Control | 1 s after "dns health" |
| 16:16:27 | i-0ac0ffee1deadbeef | 10.0.3.14 | Resolves example-prod-data-lake | us-east-1 | success | Collection (possible) | 1 s after "cache warm"; only such lookup in the log |
| 16:16:30–56 | i-0ac0ffee1deadbeef | 10.0.3.14 | Connects to 203.0.113.17 on 443 and 4444 | us-east-1 | allowed, no reply seen | Command and Control | Follows "upstream sync" |
| 16:16:47 | example-app-backend-role | 10.0.2.20 | HeadObject | us-east-1 | denied | – | **Deleted file is now missing for its consumer** |
| 16:18:39–16:19:34 | ci-deploy-svc | external | InvokeModel ×13, more Bedrock calls | 4 regions | 6 of 13 denied | Impact | Very small token counts |
| *16:19:36* | | | ***CloudTrail ends*** | | | | *Visibility gap starts* |
| 17:00–17:55 | ci-deploy-svc (`…05DK4QGOZ`) | Amazon IPs | More S3 tampering; 4 reads, 4 deletes | us-east-1 | mostly success | Collection, Impact | GuardDuty only |

Of the 107 ci-deploy-svc calls in CloudTrail, 18 failed.

### Technique coverage

IDs marked (ext.) are catalog extensions, not official ATT&CK IDs. IDs marked † are my own mapping, because the catalog does not map that event.

| Tactic | Technique | Status | Evidence |
|---|---|---|---|
| Initial Access | T1078.004 Cloud Accounts † | CONFIRMED | Valid ci-deploy-svc key used; how it was obtained is unknown |
| Execution | T1651 Cloud Administration Command | CONFIRMED | 4 SendCommand; GuardDuty saw the SSM agent start `dig` as root |
| Persistence | T1136.003, T1098.001 | CONFIRMED | 2 users, 3 keys |
| Persistence | T1546 Event Triggered Execution † | CONFIRMED (rule only) | PutRule; 0 PutTargets found |
| Privilege Escalation | T1098.003 † | CONFIRMED | AdministratorAccess ×2, inline `*`/`*` policy |
| Stealth | T1036 Masquerading † | CONFIRMED | "maintenance" labels, service-like user names |
| Defense Impairment | T1685.002 | CONFIRMED | Bucket logging off †; StopLogging failed |
| Credential Access | T1555.006 † | RULED OUT in CloudTrail window | Only ListSecrets and one failed GetSecretValue |
| Discovery | T1087.004, T1580 †, T1619 †, T1526 † | CONFIRMED | 16:14:38–51, ListObjects |
| Lateral Movement | T1199.A002 (ext.) | RULED OUT in CloudTrail window | One AssumeRole to account 123456789012, denied |
| Collection | T1530.A001 (ext., parent T1530), T1213 † | CONFIRMED | 7 GetObject; knowledge base queries |
| Command and Control | T1071.004 †, T1571 † | CONFIRMED (attempts) | No DNS answers and no return traffic seen |
| Exfiltration | T1048.003 † | VISIBILITY GAP | 7 objects were returned to the caller; whether the DNS names carried data is unknown |
| Impact | T1485.A003 (ext., parent T1485), T1485.001, T1490 † | CONFIRMED | 7 deletes, 2 expiry rules, versioning suspended |
| Impact | T1496.A007, T1496.A008 (ext.) | CONFIRMED (minor); launches failed | 7 small model calls; 3 failed launches |
| Reconnaissance, Resource Development | – | VISIBILITY GAP | They happen outside these logs |

**Searches that returned nothing**
- **Operations:** ConsoleLogin, PutTargets, CreateRole, UpdateAssumeRolePolicy, DeleteTrail, PutEventSelectors, PutBucketPolicy.
- **Actors:** backup-monitor-svc, svc-a8k2m1x9, data-engineer.

These results hold only up to 16:19:36.

**Phase summary.** The visible damage is two buckets, seven small objects, one instance and lasting admin access. The second run at 17:00 means this is a minimum, not a limit.

**Sign-off**
- **Verified:** all DNS and flow records read to the end; pivots on keys, IPs and users; techniques through `catalog_lookup`.
- **Not fully read:** I did not open the full originals of several Bedrock, SSM and discovery events. I reviewed the 135 AWS Config reads only as counts.
- **IOCs:** 203.0.113.17 updated, as both caller and connection target.

=== PHASE 5: TRIAGE ASSESSMENT ===

**Verdict.** ci-deploy-svc was used to create lasting administrator access, strip protections from two buckets, read and delete data, and run commands on a build server.

- **Severity: Critical.** Data was destroyed, and I found no sign that the new admin access was revoked.
- **Confidence: HIGH** on what happened, **LOW** on who did it and why.

### Root cause

| Hypothesis | For | Against | Confidence |
|---|---|---|---|
| **Security test or simulation** | Same client as the Admin sessions; failed run an hour earlier; names like `does-not-exist-probe`, `app-audit-trail-decoy`, `nonexistent-guardrail`; all-zero image ID; tiny files; C2 domain that I recall as a GuardDuty test domain | No approval in evidence; real admin users and deletions | MEDIUM |
| **Compromised operator workstation or Admin session** | One IP and `sid` link Admin, the failed run, the backend role and ci-deploy-svc | No sign of how it was compromised; user agents can be forged | LOW–MEDIUM |
| **Stolen ci-deploy-svc key only** | Simplest explanation; valid key, actions out of role | Does not explain the shared client with Admin | LOW–MEDIUM |
| **Malicious insider** | Same shared-client evidence | Nothing shows intent | LOW |

**Treat this as a real incident until someone proves it was an approved test.** Exploited misconfiguration and supply chain compromise have no supporting evidence, but I cannot rule them out.

**Stress test.** The verdict accounts for the events I reviewed. Two points stay open: the origin of key `…05DK4QGOZ`, and the conflicting IP addresses.

**Phase summary.** What happened is well supported. The deciding question is whether the person behind 72.176.233.129 had approval.

**Sign-off**
- **Verified:** severity, hypotheses and gaps checked against Phases 1–4.
- **Skipped:** nothing.
- **IOCs:** none changed.

=== PHASE 6: DOCUMENTATION & HANDOFF ===

## DRAFT 1: Analyst report

# Triage Assessment: 111122223333 / 2026-08-28

## Verdict
The ci-deploy-svc credentials were used for unauthorized administration, data deletion and remote command execution. An undocumented security test is plausible but unproven.
Severity: **Critical**
Confidence: **HIGH** on the actions, **LOW** on actor and intent

## Summary
At 15:13 a run of S3 requests with an invalid key failed. From 16:10 the same kind of activity succeeded with a valid ci-deploy-svc key. In under ten minutes the actor:
1. listed the environment;
2. created two administrators and three access keys;
3. removed protections from two buckets, then read and deleted seven objects;
4. ran four commands on the build runner, which then looked up a C2 domain and tried to connect to 203.0.113.17.

GuardDuty reports a second run at 17:00–17:55 with another key. CloudTrail in this evidence does not cover it.

## Affected accounts and resources
- **Account:** 111122223333
- **Identities:** ci-deploy-svc, backup-monitor-svc, svc-a8k2m1x9; possibly the Admin role
- **Buckets:** example-prod-data-lake, example-config-backup
- **Instance:** i-0ac0ffee1deadbeef and its role, example-build-runner-role
- **Deleted from example-prod-data-lake:**
  - `analytics/customer-export-manifest.json`
  - `analytics/customer-pii-sample.csv`
  - `transactions/2025/01/14/batch-001.json` and `batch-002.json`
- **Deleted from example-config-backup:** `backup-manifest.json`, `iam-config.json` and `vpc-config.json` in `daily/2025-01-14/`

One file name suggests customer personal data. I did not see its content, which was 25 bytes.

## Evidence scope
- **Scope of the case:** account 111122223333, declared by the server configuration
- **Accepted without a known scope:** dns, s3Access, accountState, all accepted by the server configuration
- **Left out:** none

## Indicators, technique coverage and timeline
Use the Phase 3 matrix and the two Phase 4 tables. They are part of this report.

## Root cause
Not determined. See the Phase 5 table. These would decide it:
- the owner of 72.176.233.129 and of the Admin sessions;
- any test approval for that day;
- CloudTrail for key `…05DK4QGOZ`.

## Visibility gaps

| Gap | What stays open |
|---|---|
| CloudTrail after 16:19:36 | Extent of the second run; use of the new admin users |
| S3 access log after 15:30:14, and missing fields in it | Independent proof of reads and deletes |
| Flow logs: none starting 16:14:56–16:16:30 or after 16:16:30 | Whether the instance reached the data lake or held a C2 session |
| SSM command text hidden | What ran on the instance |
| No permissions, key status, roles or hosts in the snapshot | What is still active |
| ocsf and okta absent | Sign-in activity from those sources |
| Time conflicts: some CloudTrail records carry an internal time of about 2026-11-17, and findings differ from the logs by minutes | Exact times; rely on the order of events |
| IP conflicts between sources | Attribution by address |
| Some originals not opened | Details of several Bedrock, SSM and discovery calls |

## Remediation

Recommendations only. I changed nothing.

### Immediate (stop active access)
1. **Remove the `expire-all-0x2f` lifecycle rules** from both buckets, if they are still there. They expire everything after one day, so check now what has already expired.
2. Disable all five access keys in the IOC inventory.
3. Disable backup-monitor-svc and svc-a8k2m1x9. Keep them until evidence is collected, then delete them.
4. Revoke active Admin sessions, and contact the owner of 72.176.233.129.
5. Isolate i-0ac0ffee1deadbeef and take a disk snapshot. Revoke its role sessions.
6. Delete the EventBridge rule `maintenance-task-0x2f`, after checking it for targets.

### Short-term (close the gap)
1. Export CloudTrail from 2026-08-19 to today from the trail's bucket. The console keeps only 90 days, so August is no longer there.
2. Search that export for all five keys, both new users and the Admin sessions.
3. Recover the seven objects. The deletes left delete markers, so older versions may exist if versioning was on when they were written.
4. Restore bucket policies, replication, CORS, website settings, access logging and versioning.
5. Rebuild the build runner, and check artifacts built since 2026-08-28.
6. Ask your privacy or legal team to review the possible personal data.

### Long-term (prevent recurrence)
1. Replace long-lived CI keys with short-lived role credentials.
2. Limit ci-deploy-svc to deployment, and block IAM changes with a permissions boundary or organization policy.
3. Protect critical buckets with Object Lock or MFA delete, and keep backups in another account.
4. Restrict SendCommand, and limit outbound traffic from build servers.
5. Alert on new admin users, lifecycle changes and disabled logging.
6. Register security tests in advance, with their keys, IPs and times.

---

## DRAFT 2: Message to the account owner

**Subject: Unauthorized activity in AWS account 111122223333 on 28 August 2026**

### What we observed
Between about 16:10 and 17:55 UTC, the credentials of the service user ci-deploy-svc were used for activity that does not fit a deployment account:
- Two new users with full administrator rights were created: backup-monitor-svc and svc-a8k2m1x9.
- Protective settings were removed from example-prod-data-lake and example-config-backup.
- At least seven files were read and deleted. One file name suggests customer data.
- Commands were run on a build server, which then tried to contact unrecognized external addresses.

### What this means
Someone with these credentials had broad control of the account, and that access may still be active. Some of the activity resembles a security test, but we have not found a record of one. Until that is confirmed, please treat it as unauthorized.

### Recommended actions
1. **Immediate:** tell us whether a security test was approved for that day. Without waiting for the answer, disable the ci-deploy-svc keys and the two new users, and remove the one-day deletion rule from both storage locations.
2. **Soon:** recover the deleted files, restore the storage settings and rebuild the build server.
3. **Ongoing:** use short-lived credentials for automation, and limit what each service account can do.

### What we could not determine
- Who carried out the activity, and why.
- The full extent of what happened after about 16:20 UTC.
- Whether the new administrator users were used.
- Whether any data was kept or shared.

---

**Phase summary.** Both drafts are ready for your review, and nothing has been sent. Access removal and the lifecycle rules come first. The answer about an approved test decides how this case closes.

**Sign-off**
- **Verified:** report sections checked against the evidence from Phases 1–5.
- **Skipped:** nothing.
- **IOCs:** none changed.

**Questions for you**
1. Was a security test or attack simulation approved for 2026-08-28?
2. Who uses 72.176.233.129 and the Admin sessions?
3. Have the keys, users and lifecycle rules already been removed?
4. Can you export CloudTrail from 16:19 onward? A new session could then cover the second run.