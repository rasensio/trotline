=== PHASE 1: CASE INTAKE ===

I'll list the evidence sources first, then check the scopes of each source before any analysis.

The volume is small enough to read every principal's activity in full.

=== PHASE 1: CASE INTAKE ===

**Bottom line:** On 2026-08-28, someone using an access key of `ci-deploy-svc` created two administrator users. They also turned off access logging on two buckets, read and deleted seven objects, and ran root commands on a build server.

The evidence links this run to the workstation behind the `Admin` operator session, and much of it looks like a security test. Nothing in the evidence shows that it was authorized, so **treat it as a real incident until the operator confirms it**.

**Problem statement:** Find out what caused the GuardDuty findings of 2026-08-28 in account 111122223333, which is the only declared scope (set in the server configuration).

### Coverage report

| Source | State | Scopes | Events | Time range (2026-08-28 UTC) | Compared with the incident |
|---|---|---|---|---|---|
| cloudTrail | available | 111122223333, in scope | 114 | 15:13:33–16:19:36 | covers in part |
| findings | available | 111122223333, in scope | 16 | 16:12:30–17:55:30 | covers in part |
| dns | available | unknown, accepted by server configuration | 129 | 16:00:09–16:29:35 | covers in part |
| flowLogs | available | 111122223333, in scope | 193 | 15:45:23–16:16:30 | covers in part |
| s3Access | available | unknown, accepted by server configuration | 167 | 15:08:39–15:30:14 | does not cover the main run |
| accountState | available | unknown, accepted by server configuration | 10 records | no time range | cannot tell |
| ocsf | absent | – | not known | not known | cannot tell |
| okta | absent | – | not known | not known | cannot tell |

No source reported records that failed to parse or lacked a usable time. The dataset appears sanitized (documentation IP ranges, example names), which is expected.

!! CRITICAL DATA MISSING
   - **CloudTrail after 16:19:36:** later use of the keys and new users cannot be checked.
   - **CloudTrail for key `AKIAEXAMPLE05DK4QGOZ`:** it appears in nine findings but in no log here.
   - **The `AssumeRole` calls behind the app-backend sessions:** their absence shows that the export is incomplete.
   - **SSM command text and output:** the root commands cannot be read.
   - **S3 access logs after 15:30:14 and flow logs after about 16:16:56:** object access and network traffic cannot be checked after those times.
   - **Snapshot types `credential`, `role` and `host`, and the snapshot time:** current key status is unknown.
   - **Missing S3 log fields:** source IP (135 records), user agent (135) and actor (17).

### IOC inventory
- **Keys:** `AKIAEXAMPLE0XEHO7VH5` (main run), `AKIAEXAMPLE05DK4QGOZ` (findings only), and three created keys: `AKIAEXAMPLE0U7ZRPMMJ`, `AKIAEXAMPLE06HJWX27Z`, `AKIAEXAMPLE0763G7AHV`
- **Principals:** `ci-deploy-svc`, `backup-monitor-svc`, `svc-a8k2m1x9`, `Admin` (operator sessions)
- **IPs:** 198.51.100.42, 198.51.100.44, 203.0.113.17, 72.176.233.129, 52.94.133.137, 52.94.133.141, 72.21.198.65
- **CLI session IDs:** `sid/6df6d8af0728`, `sid/9a5010f5e83c`
- **Host and domains:** `i-0ac0ffee1deadbeef`, `guarddutyc2activityb.com`, `cdn-sync.example.net`

**Phase summary:** The evidence covers the main run well, but stops right after it. Three sources do not state their account and are used only because the server configuration accepts them.

**Sign-off:** Sources and scopes verified with `list_sources` and the evidence tools. Skipped: questions to you, because you asked for a run without pauses. IOCs created: all of the above.

=== PHASE 2: ENVIRONMENT BASELINE ===

| Identity or resource | What the evidence shows as normal |
|---|---|
| `ci-deploy-svc` | Created 2026-08-19. No earlier activity in the evidence, and GuardDuty had not seen it in the account before. **No baseline established.** |
| `data-engineer` | Created 2026-08-19. No activity in the evidence. |
| `backup-monitor-svc`, `svc-a8k2m1x9` | Did not exist before this run. Both are in the snapshot. |
| `Admin` operator session | 72.176.233.129 (Spectrum, Cedar Park, US), AWS CLI on macOS. Changed bucket logging status and uploaded `build/manifest.json` at 15:10–15:12. |
| `i-0ac0ffee1deadbeef` | Build server, 10.0.3.14. Routine traffic to AWS services, NTP and the GuardDuty and SSM agents. |
| `AWSServiceRoleForConfig` | 135 read-only S3 configuration reads, consistent with AWS Config. |
| `example-prod-data-lake` | Tagged Confidential and not public. |
| `example-config-backup` | Not public. |

**IP classification**
- 72.176.233.129 is a US consumer ISP address.
- The 52.94.133.x and 72.21.198.65 addresses belong to Amazon ("Amazon Office" / Amazon.com). That does not prove legitimate use.
- The 198.51.100.x and 203.0.113.17 addresses are documentation ranges, so they say nothing about location.

**Phase summary:** There is no history for `ci-deploy-svc`, so "abnormal" rests on what it did, not on a comparison. The `Admin` operator has a recognizable workstation pattern, which matters in Phase 3.

**Sign-off:** Users and buckets verified with `inventory_search`, and all 16 findings with `list_findings`. Roles, credentials and hosts returned nothing, which is a visibility gap. No new IOCs.

=== PHASE 3: INDICATOR ANALYSIS ===

"Confirmed-unauthorized" here means outside any role a CI identity should have, with no authorization in the evidence. An authorized test would change that label.

| Indicator | Type | Benign value (baseline) | Observed value | Classification | Evidence |
|---|---|---|---|---|---|
| `AKIAEXAMPLE0XEHO7VH5` | access-key | none established | 107 CloudTrail events, 16:10:34–16:19:36 | confirmed-unauthorized | Created admins, deleted data |
| `AKIAEXAMPLE05DK4QGOZ` | access-key | none established | Same kinds of S3 change, in nine findings | suspicious | No logs to verify |
| Three created keys | access-key | did not exist | Created 16:14:55–16:15:00 | confirmed-unauthorized | Created by the main key |
| `backup-monitor-svc`, `svc-a8k2m1x9` | principal | did not exist | New users with AdministratorAccess | confirmed-unauthorized | CloudTrail and snapshot agree |
| `Admin` operator session | principal | Own workstation | Shares a CLI session ID with the earlier failed run | suspicious | S3 access log |
| 198.51.100.42, 198.51.100.44, 203.0.113.17 | source-ip | none established | Source of the main run in CloudTrail | suspicious | Other sources give a different IP |
| 72.176.233.129 | source-ip | `Admin` workstation | Also used with the `ci-deploy-svc` key | suspicious | GuardDuty and S3 access log |
| 52.94.133.137, 52.94.133.141, 72.21.198.65 | source-ip | none established | Used with the second key | suspicious | GuardDuty only |
| AWS CLI on macOS, `app/kiro-ide` | user-agent | CI normally runs on a server | Interactive desktop tooling | suspicious | Can be forged |
| `sid/9a5010f5e83c` | user-agent | `Admin` session | Also in 17 requests with invalid keys | suspicious | S3 access log, 15:13–15:14 |
| `sid/6df6d8af0728` | user-agent | none established | Main run, plus app-backend calls | suspicious | CloudTrail and GuardDuty |
| Create admins, disable logging, delete | api-pattern | Deployment work | Full attack sequence in about five minutes | confirmed-unauthorized | CloudTrail |
| `guarddutyc2activityb.com` | api-pattern | none | One lookup by `dig`, as root, through SSM | suspicious | To my knowledge, AWS's own GuardDuty test domain |
| `cdn-sync.example.net` | api-pattern | none | 20 random-looking subdomains at 16:16:23 | suspicious | Resembles DNS tunnelling |

### The link to the operator workstation
1. At 15:13–15:14, 17 requests came from 72.176.233.129 with the `Admin` session's ID. They tried the same destructive steps on the same two buckets, and all failed with an invalid key.
2. About an hour later, the same steps succeeded with the `ci-deploy-svc` key.
3. GuardDuty places that key and its session ID `sid/6df6d8af0728` at 72.176.233.129, not at the IPs in CloudTrail.
4. For one identical request (ID `VS3MYR9YXPKFD9GK`), CloudTrail and the S3 log also give different IPs. I therefore give the CloudTrail IPs little weight.

**Phase summary:** The actions are clearly outside a CI role. Three sources link them to the operator's workstation, but that does not show who was at the keyboard.

**Sign-off:** Every Phase 1 IOC has a verdict, from `evidence_search`, `list_findings`, `dns_search` and `get_original`. No IOC was skipped.

=== PHASE 4: SCOPE DETERMINATION ===

### Timeline (2026-08-28 UTC)
Routine AWS Config, build-server and agent traffic ran throughout and is left out here. Rows cover groups of calls.

| Time | Principal | Source IP | Event | Region | Result | Tactic | Notes |
|---|---|---|---|---|---|---|---|
| 15:10–15:12 | Admin | 72.176.233.129 | Bucket logging changes, upload of `build/manifest.json` | us-east-1 | success | – | Operator setup |
| 15:13–15:14 | invalid key | 72.176.233.129 | 17 S3 requests, including the destructive sequence | us-east-1 | denied | Impact (attempt) | Same session ID as Admin |
| 16:10:34 | ci-deploy-svc | see Phase 3 | GetCallerIdentity | us-east-1 | success | Discovery | First use of the key in the evidence |
| 16:14:37–51 | ci-deploy-svc | see Phase 3 | List users, roles, keys, buckets, instances, models | 4 regions | success | Discovery | Scripted pace |
| 16:14:52–54 | ci-deploy-svc | 198.51.100.44 | DescribeOrganization, ListAccounts, AssumeRole into 123456789012, CreateLoginProfile for "root" | us-east-1 | denied | Discovery, Lateral Movement, Persistence | All four failed |
| 16:14:55 | ci-deploy-svc | see Phase 3 | CreateAccessKey for itself | us-east-1 | success | Persistence | `…0U7ZRPMMJ` |
| 16:14:56–16:15:02 | ci-deploy-svc | see Phase 3 | CreateUser ×2, CreateAccessKey ×2, AttachUserPolicy ×2, PutUserPolicy | us-east-1 | success | Persistence, Privilege Escalation | Two administrators |
| 16:15:03 | ci-deploy-svc | see Phase 3 | PutRule `maintenance-task-0x2f` | us-east-1 | success | Persistence | Daily, but no target seen |
| 16:15:04 | ci-deploy-svc | see Phase 3 | ListSecrets | us-east-1 | success | Credential Access | |
| 16:15:05 | ci-deploy-svc | see Phase 3 | GetSecretValue `does-not-exist-probe` | us-east-1 | denied | Credential Access | No secret read |
| 16:15:06–09 | ci-deploy-svc | see Phase 3 | RunInstances ×3 | us-west-2, eu-west-1, ap-southeast-1 | denied | Impact | Invalid AMI ID |
| 16:15:10 | ci-deploy-svc | see Phase 3 | StopLogging `app-audit-trail-decoy` | us-east-1 | denied | Defense Impairment | Trail not found |
| 16:15:21–36 | ci-deploy-svc | see Phase 3 | `example-prod-data-lake`: strip settings, logging off, 1-day expiry, read and delete 4 objects | us-east-1 | success | Defense Impairment, Collection, Impact | **S3 logging gap begins at 16:15:25** |
| 16:15:37–49 | ci-deploy-svc | see Phase 3 | `example-config-backup`: same steps, 3 objects | us-east-1 | success | same | Logging off at 16:15:40 |
| 16:16:08–16 | ci-deploy-svc | see Phase 3 | Knowledge base Retrieve; DeleteGuardrail | us-east-1 | success; denied | Collection; Defense Impairment | |
| 16:16:17–39 | ci-deploy-svc | 198.51.100.42 in the record read | SendCommand ×4 to the build server | us-east-1 | success | Execution | Command text hidden |
| 16:16:23 | build server | 10.0.3.14 | Lookups of the C2 test domain and 20 subdomains | us-east-1 | – | Command and Control | Follows the SSM commands |
| 16:16:30–56 | build server | 10.0.3.14 | Connections to 203.0.113.17, ports 443 and 4444 | us-east-1 | allowed | Command and Control | 180 bytes each, no reply recorded |
| 16:18:39–16:19:36 | ci-deploy-svc | 198.51.100.42 in the records read | 13 InvokeModel, 2 Converse, knowledge base queries | 4 regions | mixed | Impact | Very few tokens. **CloudTrail ends here** |

GuardDuty times are not placed in the timeline. The 16 findings are spaced at equal intervals of 6 min 52 s, and the first one predates the CloudTrail calls it describes. So **the evidence does not show whether the second key was used before or after the main run.**

### Technique coverage
IDs marked † are AWS catalog extensions, not official MITRE IDs. IDs marked ‡ are my own mapping, because the catalog does not map that event.

| Tactic | Technique | Status | Evidence |
|---|---|---|---|
| Reconnaissance, Resource Development | – | VISIBILITY GAP | Happens outside these logs |
| Initial Access | T1078.004 | CONFIRMED (use of a valid key) | How the key was obtained is unknown |
| Execution | T1651 | CONFIRMED | Four SSM commands |
| Persistence | T1136.003, T1098.001, T1053‡ | CONFIRMED | Two users, three keys, one scheduled rule without a known target |
| Privilege Escalation | T1098.003‡ | CONFIRMED | AdministratorAccess ×2, inline allow-all policy |
| Stealth | – | VISIBILITY GAP | Not assessed separately. Service-like user names are the only sign. |
| Defense Impairment | T1685.002 (bucket logging‡) | CONFIRMED | Logging off on two buckets. Stopping the trail failed. |
| Credential Access | T1555.006‡ | ATTEMPTED | Secrets listed; the only read failed |
| Discovery | T1087.004, T1619.A001† | CONFIRMED | 16:14:37–51 |
| Lateral Movement | T1199.A002† | RULED OUT in the CloudTrail window | The only AssumeRole recorded was denied |
| Collection | T1530.A001†, T1213‡ | CONFIRMED | Seven objects, 452 bytes in total, and knowledge base queries |
| Command and Control | T1071.004, T1571‡ | CONFIRMED attempts | No reply traffic, so no working channel shown |
| Exfiltration | T1048‡ | VISIBILITY GAP | The caller received the seven objects. Onward transfer cannot be checked. |
| Impact | T1485.001, T1485.A003†, T1496.A007†, T1496.A008† | CONFIRMED | Deletions, expiry rules and model use. Launching instances failed. |

### Negative findings (valid only within the log windows)
- **New users and `data-engineer`:** no events.
- **Operations not present:** ConsoleLogin, PutTargets, CreateRole, UpdateAssumeRolePolicy, DeleteTrail, UpdateTrail, PutEventSelectors.
- **Never successful:** AssumeRole, RunInstances, StopLogging, GetSecretValue.
- **Rejected network flows:** all 80 are single packets that look like internet scanning, before the main run.

### Blast radius
- Two buckets, seven objects, one server, three IAM users and one EventBridge rule.
- One item stays unexplained: the server sent 181,862 bytes to 100.55.129.238:443 at 16:14:26–56. This was before the SSM commands, and the address had also been contacted at 15:52, so it may be routine.

**Phase summary:** The confirmed damage is small, but the access gained was full administrator access. Nothing in the evidence shows that it was removed.

**Sign-off:** All 107 events of the key were read in compact form, and the decisive ones in the original. All DNS records, rejected flows and findings were read. Techniques come from `catalog_lookup`. Skipped: the originals of some repeated calls. New lead, not an IOC: 100.55.129.238.

=== PHASE 5: TRIAGE ASSESSMENT ===

### Root cause

| Hypothesis | For | Against | Confidence |
|---|---|---|---|
| **A. Security test run by the operator** | Shared session ID and workstation IP; names such as `decoy`, `does-not-exist-probe` and `nonexistent-guardrail`; all-zero AMI ID; GuardDuty test domain; tiny sample files | No record of authorization; real administrators created; no cleanup seen | MEDIUM |
| **B. Insider, or a compromised operator workstation** | Same technical link as A | The test-like names and harmless failures fit poorly | LOW |
| **C. Leaked key used by an outsider** | Valid long-term key; different IPs in CloudTrail | Shared session ID and GuardDuty's IP, although a user agent can be forged | LOW |

I checked a leaked credential first, as the simplest cause. It cannot be excluded, but it explains the operator link poorly. There is no sign of an exploited misconfiguration or a supply-chain compromise.

**What would settle it:** the operator's confirmation, a test or change record, and CloudTrail for the second key and for the time after 16:19:36.

### Severity and confidence
- **Severity: Critical.** Data was destroyed in a bucket tagged Confidential, and administrator access may still be open. If the operator proves that this was an approved test and cleanup is verified, it can be downgraded.
- **Confidence: HIGH** for what was done: CloudTrail is supported by the snapshot for the new users, and by GuardDuty, DNS and flow logs for other parts.
- **Confidence: MEDIUM** for the link to the workstation, and **LOW** for who did it and whether it was approved.

**Phase summary:** What happened is clear; why it happened is not. One answer from the `Admin` operator could change the case from an incident to an exercise that was not cleaned up.

**Sign-off:** Tactics, root cause, severity and narrative were checked against Phase 4. Two items stay open: the 100.55.129.238 traffic and the second key. Neither can be resolved with this evidence, so I did not loop back. No new IOCs.

=== PHASE 6: DOCUMENTATION & HANDOFF ===

# DRAFT – Triage Assessment: GuardDuty findings of 2026-08-28, account 111122223333

## Verdict
A key of `ci-deploy-svc` was used to gain lasting administrator access, disable logging, read and delete data, and run commands on a build server. It was probably run from the `Admin` operator's workstation, possibly as a test. Authorization is not shown.

**Severity:** Critical, pending confirmation of a test
**Confidence:** HIGH for the actions, LOW for identity and intent

## Summary
- After an earlier attempt with invalid keys, the key was used from 16:10:34 to 16:19:36 UTC.
- It explored the account, then created two administrators and three keys.
- It stripped the protection settings of two buckets, set all their objects to expire after one day, and read and deleted seven small files.
- It then ran four commands on the build server, which contacted suspicious domains and an external address.
- Attempts to reach another account, read a secret, launch servers and stop the audit trail failed.

## Affected accounts and resources
- **Identities:** `ci-deploy-svc`, `backup-monitor-svc`, `svc-a8k2m1x9`; `Admin` needs review
- **Buckets:** `example-prod-data-lake`, `example-config-backup`
- **Other:** `i-0ac0ffee1deadbeef`, EventBridge rule `maintenance-task-0x2f`, knowledge base `EXAMPLEKB1`

## Evidence scope
- **Scope of the case:** account 111122223333, declared by the server configuration
- **Accepted without a known scope:** dns, s3Access and accountState, all accepted by the server configuration
- **Left out:** none

## Indicators, technique coverage, timeline and root cause
Use the tables in Phases 3, 4 and 5. They are part of this draft.

## Visibility gaps

| Gap | What it leaves open |
|---|---|
| CloudTrail ends at 16:19:36 and is incomplete | Use of the new administrators, cleanup, further damage |
| No logs for the second key | When and by whom it was used |
| SSM command text and output | What ran as root on the server |
| S3 access logs end at 15:30:14; bucket logging was then turned off | Other object access |
| Flow logs end at about 16:16:56, DNS logs at 16:29:35 | Later connections from the server |
| No key, role or host records; snapshot time unknown | Whether the keys are still active |
| S3 log fields missing (source IP, user agent, actor) | Who made some of the earlier requests |
| ocsf and okta absent | Sign-ins through an identity provider |
| Source IPs and times differ between sources | Exact origin and order of some events |

## Remediation
This happened about four months ago, so first check what has already been cleaned up.

### Immediate (stop active access)
1. Ask the `Admin` operator whether this was an approved test. Do not wait for the answer before steps 2–4.
2. Deactivate all three `ci-deploy-svc` keys: `AKIAEXAMPLE0XEHO7VH5`, `AKIAEXAMPLE0U7ZRPMMJ`, `AKIAEXAMPLE05DK4QGOZ`.
3. Deactivate the keys of `backup-monitor-svc` and `svc-a8k2m1x9`, and remove their administrator policies. Delete the users once evidence is saved.
4. Remove the `expire-all-0x2f` lifecycle rule from both buckets. It may already have expired other objects.
5. Isolate the build server and take a disk snapshot before rebuilding it.

### Short-term (close the gap)
1. Export CloudTrail from the trail's bucket for 2026-08-28 until today, for all five keys and both new users. The console's event history keeps only 90 days.
2. Recover the deleted objects from older versions. This works only if versioning was on before 16:15; I could not verify that.
3. Restore bucket policies, logging, versioning and any replication from a known-good configuration.
4. Delete the rule `maintenance-task-0x2f` after checking it for targets.
5. Review the `Admin` sessions and the workstation behind 72.176.233.129.
6. Identify the owner of 100.55.129.238.

### Long-term (prevent recurrence)
1. Replace long-term CI keys with short-lived role credentials.
2. Limit the CI identity to deployment actions, without IAM, SSM or bucket-configuration rights.
3. Use service control policies to block disabling logs and creating administrators outside an approved process.
4. Send logs to a separate account, and log object access on sensitive buckets.
5. Require a written record, tagged resources and verified cleanup for every security test.

---

# DRAFT – Message to the account owner

**What we observed**
On 28 August 2026, between 16:10 and 16:20 UTC, we observed unexpected activity in account 111122223333 using the credentials of the service user `ci-deploy-svc`. Two new users with administrator rights were created. Access logging was turned off for two storage buckets, and seven small files were read and deleted. Commands were also run on one build server.

**What this means**
These actions are not typical for a deployment account. Some details resemble a security test, but we have not seen confirmation that one was approved. Until then, we recommend treating the activity as unauthorized.

**Recommended actions**
1. **Immediate:** Tell us whether a test was planned for that day. Disable the access keys of `ci-deploy-svc`, `backup-monitor-svc` and `svc-a8k2m1x9`, and remove the one-day expiry rule from `example-prod-data-lake` and `example-config-backup`.
2. **Soon:** Restore the deleted files and bucket settings, and rebuild the affected server.
3. **Ongoing:** Use short-lived credentials with limited rights for deployments, and record every security test.

**What we could not determine**
We could not confirm who carried out the activity, which commands ran on the server, or whether the new users were used later. The records available to us end shortly after the activity.

---

**Phase summary:** The assessment and the owner message are ready for your review; neither is final. The most useful next steps are the operator's answer and the CloudTrail export after 16:19:36.

**Sign-off:** Both drafts are based on the Phase 1–5 results, with no new evidence calls and no new IOCs. Nothing in the account was changed.