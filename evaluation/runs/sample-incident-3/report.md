=== PHASE 1: CASE INTAKE ===

I'll list the evidence sources first, before any analysis.

All sources are in scope (account 111122223333) or accepted by the server configuration. Next I'll confirm the scopes per tool and pull the findings and the size of the dataset.

The logs are now fully read. One new lead to check: the instance looked up the data lake endpoint at 16:16:27, during the remote commands. I'll also fill in the last technique IDs.

=== PHASE 1: CASE INTAKE ===

**Bottom line:** the activity was real and destructive. On 2026-08-28, a session using the `ci-deploy-svc` access key:
- created two administrator users and three access keys
- read and deleted seven objects, four of them in a bucket tagged Confidential
- set two buckets to expire all their contents
- ran commands on a server

The evidence also links that session to your own Admin operator's computer, and much of it looks like an attack simulation. **Nothing in the evidence confirms that it was authorized.** Treat it as an incident until someone does.

**Problem:** GuardDuty raised 16 findings for account 111122223333 on 2026-08-28. All times below are UTC on that date. The dataset appears sanitized.

### Coverage report

| Source | State | Scopes | Events | Time range | Compared with the incident |
|---|---|---|---|---|---|
| cloudTrail | available | account 111122223333, in scope | 114 | 15:13:33–16:19:36 | covers in part |
| findings | available | account 111122223333, in scope | 16 | 16:12:30–17:55:30 | covers in part |
| dns | available | unknown, accepted | 129 | 16:00:09–16:29:35 | covers in part |
| flowLogs | available | account 111122223333, in scope | 193 | 15:45:23–16:16:30 | covers in part |
| s3Access | available | unknown, accepted | 167 | 15:08:39–15:30:14 | covers in part (earlier run only) |
| accountState | available | unknown, accepted | 10 records | none | cannot tell |
| ocsf | absent | not known | not known | not known | cannot tell |
| okta | absent | not known | not known | not known | cannot tell |

The server configuration declared the account scope and accepted the three sources of unknown scope. Every record was parsed and has a usable time.

!! CRITICAL DATA MISSING
   - **CloudTrail after 16:19:36.** Findings continue to 17:55, including nine for a second key that appears in no log here.
   - **S3 access logs after 15:30:14.** They stop before the main activity.
   - **The text of the four remote commands.** CloudTrail hides it.
   - **Roles, credentials and hosts in the snapshot.** Key status and permissions are not known.
   - **Any record of an authorized test.**

Other gaps:
- s3Access lacks the source IP and user agent on 135 records, and the actor on 17.
- I counted 135 AWS Config reads by operation and did not read them one by one.

### Indicators recorded
- **Keys of `ci-deploy-svc`:** `AKIAEXAMPLE0XEHO7VH5` (main activity), `AKIAEXAMPLE05DK4QGOZ` (findings only)
- **Keys created:** `AKIAEXAMPLE0U7ZRPMMJ`, `AKIAEXAMPLE06HJWX27Z`, `AKIAEXAMPLE0763G7AHV`
- **Users created:** `backup-monitor-svc`, `svc-a8k2m1x9`
- **IPs:** 198.51.100.42, 198.51.100.44, 203.0.113.17, 72.176.233.129, 52.94.133.137, 52.94.133.141, 72.21.198.65
- **Domains:** `guarddutyc2activityb.com`, `cdn-sync.example.net`
- **Host:** `i-0ac0ffee1deadbeef`

=== PHASE 2: ENVIRONMENT BASELINE ===

| Identity or resource | What normal looks like |
|---|---|
| `ci-deploy-svc` | Created 2026-08-19. **No normal pattern is established:** GuardDuty has no history for it, and all its logged activity is the activity under investigation. |
| `Admin/operator-session` | 72.176.233.129 (Spectrum, Cedar Park US), aws-cli/2.36.40 on macOS with `app/kiro-ide`. Configured bucket logging and uploaded a build manifest, 15:10–15:12. |
| `example-build-runner-role` | Reads `build/manifest.json` every 5 minutes from the instance, on Linux. Benign. |
| `example-app-backend-role` | Reads one backup manifest. Uses the same macOS client as the operator, which is unusual for an application. |
| `AWSServiceRoleForConfig` | Configuration reads. Benign. |
| `data-engineer` | No events. |
| `example-prod-data-lake` | Tagged Confidential, not public. |
| `example-config-backup` | Configuration backups, not public. |
| `i-0ac0ffee1deadbeef` | Build runner, t3.micro, 10.0.3.14. Before 16:16:23 it looked up only AWS services. |

Creation dates for the buckets conflict: the snapshot says 2026-08-19, while GuardDuty says 16:09:00 and 16:10:11 on the day itself.

=== PHASE 3: INDICATOR ANALYSIS ===

"Confirmed-unauthorized" here means outside the identity's role, with no authorization on record. An approved test would change that.

| Indicator | Type | Benign value (baseline) | Observed value | Classification | Evidence |
|---|---|---|---|---|---|
| `AKIAEXAMPLE0XEHO7VH5` | access-key | none established | 107 events | confirmed-unauthorized | Created admins, deleted data |
| `AKIAEXAMPLE05DK4QGOZ` | access-key | none established | 9 findings, 0 log events | suspicious | Same type of S3 actions |
| 3 new keys | access-key | none | Created 16:14:55–16:15:00 | confirmed-unauthorized | No use seen up to 16:19:36 |
| `backup-monitor-svc`, `svc-a8k2m1x9` | principal | none | AdministratorAccess | confirmed-unauthorized | Both in the snapshot |
| `example-app-backend-role` | principal | Application reads | Operator's macOS client | suspicious | Shares session IDs with both clusters |
| 198.51.100.42 and .44, 203.0.113.17 | source-ip | none established | CloudTrail addresses of the session | suspicious | Conflict with other sources; see below |
| 72.176.233.129 | source-ip | Operator's address | Also used with the `ci-deploy-svc` key | suspicious | Two GuardDuty findings |
| 52.94.133.137 and .141, 72.21.198.65 | source-ip | none established | Second key, Amazon-owned | suspicious | Ownership does not prove legitimate use |
| aws-cli/2.36.40 macOS, `kiro-ide` | user-agent | Operator's client | Used by 3 identities | suspicious | Can be forged |
| Admin, deletion and remote-command calls | api-pattern | Deployment expected from the name | About one call per second | confirmed-unauthorized | CloudTrail |
| us-west-2, eu-west-1, ap-southeast-1 | region | us-east-1 | Discovery, launches, model calls | suspicious | CloudTrail |
| `guarddutyc2activityb.com` | domain | AWS services only | 1 lookup | suspicious | To my knowledge, AWS's GuardDuty test domain |
| `cdn-sync.example.net` | domain | AWS services only | 20 random-looking names in one second | suspicious | Resembles DNS tunnelling; no answers |

**Do not attribute by CloudTrail IP.** One S3 request shows 10.0.2.20 in CloudTrail and 72.176.233.129 in the S3 access log. GuardDuty also gives 72.176.233.129 for calls that CloudTrail places at 203.0.113.17. Sanitization is the likely cause.

=== PHASE 4: SCOPE DETERMINATION ===

### Timeline

Unless noted, the principal is `ci-deploy-svc` with key `AKIAEXAMPLE0XEHO7VH5`, in us-east-1.

| Time (UTC) | Source IP | Event | Result | Tactic | Notes |
|---|---|---|---|---|---|
| 15:10–15:12 | 72.176.233.129 | Admin operator sets bucket logging, uploads manifest | success | – | CLI session `9a5010f5e83c` |
| 15:13:27–15:14:30 | 72.176.233.129 | 17 S3 requests, no actor | denied | – | InvalidAccessKeyId; **same CLI session as the operator**, similar sequence to 16:15 |
| 15:13–15:14 | 10.0.2.20 | app-backend reads manifest | denied | – | NoSuchKey; operator's session ID |
| 15:15–15:30 | 52.91.77.238 | Build runner reads manifest | success | – | Benign |
| 16:10:34 | .42 | GetCallerIdentity | success | – | First use of the key |
| 16:14:34 | 10.0.2.20 | app-backend reads manifest | success | – | Session `6df6d8af0728`, shared with `ci-deploy-svc` |
| 16:14:38–51 | .42 | Lists users, roles, keys, buckets, instances, models | success | Discovery | 4 regions |
| 16:14:52–53 | .44 | DescribeOrganization, ListAccounts, AssumeRole into 123456789012 | denied | Discovery, Lateral Movement | |
| 16:14:54 | .44 | CreateLoginProfile for `root` | denied | Persistence | NoSuchEntity |
| 16:14:55–16:15:02 | .42 | 3 keys, 2 users, 2 admin attachments, 1 inline admin policy | success | Persistence | |
| 16:15:03 | .42 | PutRule `maintenance-task-0x2f`, daily | success | Persistence | No target seen |
| 16:15:04–05 | .42 | ListSecrets, then GetSecretValue | success, then denied | Credential Access | Placeholder secret name |
| 16:15:06–09 | .42 | RunInstances in 3 other regions | denied | Impact | Malformed AMI ID |
| 16:15:10 | .42 | StopLogging on `app-audit-trail-decoy` | denied | Defense Impairment | No such trail; **this call stopped no logging** |
| 16:15:18 | 10.0.2.20 | app-backend reads manifest | success | – | |
| 16:15:21–36 | 203.0.113.17 | Data lake: controls removed, expire-all rule, 4 objects read and deleted | success | Defense Impairment, Collection, Impact | |
| 16:15:37–49 | 203.0.113.17 | config-backup: same, 3 objects | success | Same | |
| 16:16:08–16 | .42 | Knowledge base queries; DeleteGuardrail | mixed; denied | Collection | |
| 16:16:18–30 | .42 | 4 shell commands on the instance | success | Execution | Text hidden |
| 16:16:23 | instance | Test-domain lookup and 20 random names | answered empty | Command and Control | 1 second after command 2 |
| 16:16:27 | instance | Looks up the data lake endpoint | success | – | 1 second after command 3; no S3 request recorded |
| 16:16:30 | instance | 203.0.113.17 on ports 443 and 4444 | allowed | Command and Control | 3 packets each; no sign of a session |
| 16:16:47 | 10.0.2.20 | app-backend looks for manifest | denied | – | It had been deleted |
| 16:18:39–16:19:36 | .42 | Model calls in 4 regions; more knowledge base queries | mixed | Impact, Collection | Small token counts where sampled |
| **after 16:19:36** | – | **CloudTrail ends** | – | – | **Visibility gap** |
| 17:00–17:55 | Amazon-owned | Second key: reads, writes, deletes, and removes settings on buckets | per GuardDuty | – | No logs to verify |

Finding times do not match log times for the same events, so the order of the last row is uncertain. Epoch values inside CloudTrail also disagree with its event times. I drew no conclusion from that.

### Blast radius
- **Objects:** seven were read and deleted, 452 bytes in total:
  - Data lake: `customer-export-manifest.json`, `customer-pii-sample.csv`, `batch-001.json`, `batch-002.json`
  - config-backup: `backup-manifest.json`, `iam-config.json`, `vpc-config.json`
- **Recovery:** each deletion left a delete marker. Older versions may be recoverable if versioning was on before, which I could not verify.
- **Bucket settings, both buckets:** policy, replication, CORS and website settings deleted, access logging disabled, versioning suspended. A one-day expiry rule covers every object.

### Technique coverage

IDs marked * are AWS catalog extensions, not MITRE IDs.

| Tactic | Technique | Status | Evidence |
|---|---|---|---|
| Reconnaissance, Resource Development | – | VISIBILITY GAP | Happens outside these logs |
| Initial Access, Stealth | T1078.004 | CONFIRMED | Valid key used; how it was obtained is not known |
| Execution | T1651 | CONFIRMED | 4 SendCommand calls |
| Persistence | T1136.003, T1098.001 | CONFIRMED | 2 users, 3 keys |
| Persistence | T1053 | CONFIRMED | Rule created; no PutTargets found |
| Privilege Escalation | T1098.003 | CONFIRMED | Administrator rights on both new users |
| Defense Impairment | T1685.002 | CONFIRMED | Bucket logging off; StopLogging failed |
| Credential Access | T1555.006 | CONFIRMED (attempt) | Secrets listed; no value retrieved |
| Discovery | T1087.004, T1580, T1526, T1619 | CONFIRMED | 16:14:38–51 and bucket listings |
| Lateral Movement | T1199.A002* | RULED OUT to 16:19:36 | The only AssumeRole by `ci-deploy-svc` was denied |
| Collection | T1530, T1213 | CONFIRMED | 7 objects; knowledge base queries |
| Command and Control | T1071.004, T1571 | CONFIRMED (attempt) | Lookups and connection attempts only |
| Exfiltration | T1048 | VISIBILITY GAP | Objects reached the caller; later use and DNS content not known |
| Impact | T1485, T1485.001, T1490 | CONFIRMED | Deletions, expiry rules, versioning suspended |
| Impact | T1496.A007*, T1496.A008* | CONFIRMED, minor | Model calls worked; no server launched |

**Negative findings, valid only to 16:19:36:**
- No activity by `backup-monitor-svc`, `svc-a8k2m1x9` or `data-engineer`, and no ConsoleLogin.
- None of these operations: CreateRole, AttachRolePolicy, PutRolePolicy, UpdateAssumeRolePolicy, CreatePolicyVersion, DeleteTrail, UpdateTrail, PutEventSelectors.

=== PHASE 5: TRIAGE ASSESSMENT ===

**Severity: Critical (provisional)**, because data was destroyed and no record shows that the admin access was revoked. Reassess if a test is confirmed.

**Confidence: MEDIUM overall.** It is HIGH for what was done up to 16:19:36, and LOW for who did it and for the second key.

### Root cause: three explanations

| Explanation | For | Against | Confidence |
|---|---|---|---|
| **A. Attack simulation from the operator's computer** | Operator's IP and client; failed run in the operator's own CLI session; placeholder targets such as `does-not-exist-probe`; GuardDuty test domain; tiny files | No test record; the changes were real | MEDIUM; best fit |
| **B. Operator's computer compromised, or insider misuse** | The same IP and client evidence | Placeholder targets and a test domain serve no real attacker | LOW |
| **C. `ci-deploy-svc` key stolen by an outsider** | Simplest general cause; long-lived key; second key used from other addresses | GuardDuty places the main key at the operator's IP | LOW |

**What would settle it:** the operator's confirmation, a test plan or ticket dated before 15:10, original source IPs, and the command text.

### Remediation

The evidence is four months old, so check the current state first. No record shows cleanup, apart from a GuardDuty report that the second key deleted a lifecycle rule.

**Immediate**
1. Ask the Admin operator and the security team whether this was an approved test.
2. Save the evidence: original CloudTrail files from 15:00 to at least 18:00, S3 access logs, and any remaining SSM command history.
3. Deactivate all five keys listed in Phase 1. Check first whether a pipeline uses the `ci-deploy-svc` keys.
4. Disable `backup-monitor-svc` and `svc-a8k2m1x9`, then remove their admin policies.
5. Remove the expire-all rules from both buckets. They may already have expired other objects.
6. Unless a test is confirmed, isolate the instance, and revoke the operator's sessions.

**Short-term**
1. Recover the seven objects from older versions or backups, and check for other expired objects.
2. Restore bucket policies, replication, versioning and access logging.
3. Delete the rule `maintenance-task-0x2f` after checking it for targets.
4. Search CloudTrail after 16:19:36 for all five keys and both new users.
5. Rebuild the instance, and rotate its role's credentials.
6. Have the data owner assess `customer-pii-sample.csv`.

**Long-term**
1. Replace the CI access keys with short-lived role credentials and minimal permissions.
2. Block user creation, admin attachment and logging changes by CI identities.
3. Alert on expiry rules, suspended versioning, new admins and remote commands.
4. Send logs to a separate account, and protect backups with Object Lock.
5. Run attack tests in an isolated account, with a written record.

=== PHASE 6: DOCUMENTATION & HANDOFF ===

## DRAFT: analyst report

# Triage Assessment — 111122223333, 2026-08-28

**Verdict:** the `ci-deploy-svc` key was used to create administrator access, destroy data in two buckets and run commands on one server. An attack simulation from the operator's computer fits best, but is unconfirmed.
**Severity:** Critical (provisional). **Confidence:** MEDIUM.

**Summary:** after a failed run at 15:13, the session listed the account's resources from 16:14:38. Within about 70 seconds it had created two administrators and removed protections, and read and deleted objects, in two buckets. It then ran four commands on the build runner, which contacted a test domain and tried to reach 203.0.113.17. GuardDuty reports similar S3 activity with a second key, which the logs do not cover.

**Affected:**
- Users `ci-deploy-svc`, `backup-monitor-svc`, `svc-a8k2m1x9`
- Buckets `example-prod-data-lake`, `example-config-backup`
- Instance `i-0ac0ffee1deadbeef`
- Knowledge base `EXAMPLEKB1`

**Evidence scope:**
- Scope of the case: account 111122223333, declared by the server configuration.
- Accepted without a known scope: dns, s3Access and accountState, by the server configuration.
- Left out: none.

**Sections to paste in:** indicators (Phase 3), technique coverage and timeline (Phase 4), root cause and remediation (Phase 5).

**Visibility gaps:**

| Gap | What it leaves open |
|---|---|
| CloudTrail ends 16:19:36 | Later use of the new admins; all second-key activity |
| S3 access logs end 15:30:14 | Independent check of reads and deletions |
| Flow logs end 16:16:30, DNS 16:29:35 | Later contact with 203.0.113.17 or the domains |
| Command text hidden | What ran on the server, and whether it read the data lake |
| No roles, credentials or hosts in the snapshot | Permissions, key status, origin of the second key |
| ocsf and okta absent | Sign-ins through an identity provider |
| S3 log fields missing; 135 Config reads only counted | Actor of the failed run; anything unusual in those reads |
| Conflicting IPs and finding times | Attribution by address; exact order of later events |

## DRAFT: message to the account owner

> **What we observed**
> On 28 August 2026, a service account in AWS account 111122223333 was used for activity outside its expected role. Two administrator users and three access keys were created. Seven small files were read and deleted from two storage buckets, including one named as a customer data sample. Both buckets were set to delete all their contents after one day, and commands were run on one server.
>
> **What this means**
> Some of the activity resembles a security test, but we have not been able to confirm that it was one. Until it is confirmed, please treat it as unauthorized.
>
> **Recommended actions**
> 1. Immediate: tell us whether a test was approved for that day. Disable the two new users and the related access keys, and remove the automatic deletion rules.
> 2. Soon: recover the deleted files, restore the bucket protections and rebuild the server.
> 3. Ongoing: replace long-lived access keys with temporary credentials, and limit what service accounts can do.
>
> **What we could not determine**
> We could not confirm who carried out the activity, what happened after 16:19 UTC, what the server commands did, or whether the new accounts are still active.

Both drafts need your review before use.

**Sign-off**
- **Verified:** I read all CloudTrail, DNS, flow log and finding records, and searched each suspicious identity. Technique IDs come from `catalog_lookup`.
- **Not verified:** the gaps in the table above.
- **Indicators added late:** the second key, its three Amazon-owned addresses, and the instance's lookup of the data lake.

**Was an attack simulation approved for 2026-08-28, and who was using the Admin operator session?** The answer decides whether this is a cleanup after a test or a live incident.