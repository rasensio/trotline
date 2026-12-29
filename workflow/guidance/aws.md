# Advice for AWS sources

This is advice for reading the AWS sources of a case. It changes no rule of the workflow: where they
differ, the workflow holds. Use it for AWS evidence only.

## What each source records

| Source | AWS product | What it records | What it does not record |
|---|---|---|---|
| `cloudTrail` | AWS CloudTrail | Sign-ins and calls to AWS APIs (management events), and data events where they were turned on | What happens inside a host or a database. Regions and times that were not exported |
| `findings` | Amazon GuardDuty | Automated detections | Anything from a region or time without an active detector |
| `dns` | Amazon Route 53 Resolver query logs | DNS queries that a VPC sent to its Resolver | Queries to another DNS server, and those that were answered from the cache |
| `flowLogs` | Amazon VPC Flow Logs | Connections by address, port, bytes, and ACCEPT or REJECT | The content of the traffic. Networks without a flow log |
| `s3Access` | Amazon S3 server access logs | Requests for objects, by bucket, key, remote IP and HTTP status | Buckets where this logging is off. Delivery is best effort, so single requests can be missing |
| `accountState` | A snapshot of IAM, Amazon EC2 and Amazon S3 | Users, access keys, roles, instances and buckets at one moment | What was created and deleted before it, and what changed after it |

- **Data events exist only where a trail was set up to capture them**, for example for S3 objects, Lambda
  functions or Bedrock knowledge bases. Without them, CloudTrail does not show who read an object. Say
  for which buckets they are missing: "S3 data events not enabled on 3 of 5 buckets".
- **S3 server access logs can fill a part of that gap.** They and the data events can both record one
  request.
- **Calls to global services**, such as IAM, are usually recorded in `us-east-1`, wherever the caller was.
  So do not limit a search for them to the region of the incident.
- **GuardDuty and CloudTrail can give different times for one event.** A finding has the time of the
  detection, and often covers several events.
- **After `StopLogging`, `DeleteTrail`, `UpdateTrail` or `PutEventSelectors`,** the trail can lack events.
  Mark that moment in the timeline as the start of a visibility gap.

## Correlate the sources

CloudTrail is the primary source for an AWS case. Start from it, and use the others to confirm, extend or
bound what it shows:

- `list_findings`: GuardDuty detections for the same user, access key or instance.
- `dns_search`: Route 53 Resolver lookups of command-and-control or exfiltration domains.
- `network_search`: VPC Flow Logs for connections to or from a suspect instance.
- `data_access_search`: S3 server access logs for single objects.

## Fields of a CloudTrail record

`get_original` returns the whole record:

- `requestParameters` holds what a call asked for, such as the name of the new user or the attached policy.
- `responseElements` holds what the call returned. It is often empty for a call that only reads.
- `userIdentity` says who called. For an assumed role, it also names the role and when the session began.
- `errorCode`, such as `AccessDenied`, marks a call that failed.

## Calls to search for

The filter for the operation needs the exact name of the call. A ruled-out tactic names the calls that you
searched, for example:

> "Persistence RULED OUT — searched CreateUser, CreateAccessKey, CreateRole, PutRolePolicy in window: 0 results."

| Question | Calls |
|---|---|
| Was a user or a way to sign in added? | `CreateUser`, `CreateAccessKey`, `UpdateAccessKey`, `CreateLoginProfile`, `UpdateLoginProfile`, `AddUserToGroup`, `DeactivateMFADevice` |
| Was a role added, or who can use it changed? | `CreateRole`, `UpdateAssumeRolePolicy` |
| Were permissions raised? | `AttachUserPolicy`, `PutUserPolicy`, `AttachRolePolicy`, `PutRolePolicy`, `AttachGroupPolicy`, `PutGroupPolicy`, `CreatePolicyVersion`, `SetDefaultPolicyVersion` |
| Did someone find out who they are, or look around? | `GetCallerIdentity`, `ListUsers`, `ListRoles`, `ListAccounts`, `ListBuckets`, `DescribeInstances` |
| Was a role of another account used? | `AssumeRole`. Look for denied attempts too |
| Was logging turned off? | `StopLogging`, `DeleteTrail`, `UpdateTrail`, `PutEventSelectors` |
| Did someone sign in to the console? | `ConsoleLogin` |

These are examples, not a full list. `evidence_aggregate` by operation shows which calls the evidence holds.

## Reading values

- **Addresses.** An address owned by AWS can be a service that acts for the account, or an instance that
  anyone rents. It is not proof of legitimate use. Some calls that AWS makes itself show the name of a
  service, such as `cloudtrail.amazonaws.com`, in place of an address.
- **User agents.** `aws-cli/2.x` is the AWS CLI, `Boto3` and `Botocore` are the AWS SDK for Python, and
  `aws-sdk-*` are other SDKs. A browser or a console name means the AWS console. The caller chooses this
  text, so it can be forged.
- **Regions** look like `us-east-1`. A region that the account does not normally use is a sign to follow.
- **Access keys.** An ID that starts with `AKIA` is a long-term key, and one that starts with `ASIA` is
  temporary.

## Technique catalog

`catalog_lookup` holds the Threat Technique Catalog for AWS (TTC), with techniques of MITRE ATT&CK. It takes
an event as `service:Call`, for example `iam:CreateUser`.
