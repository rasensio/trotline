# AWS event names, compared with CloudTrail

The links in [`packs/aws.json`](./packs/aws.json) come from the Threat Technique Catalog for AWS (TTC).
Some events have a name there that CloudTrail does not record, and a lookup never finds those. So each of
the 130 names was compared with the AWS documentation on 2027-01-01. A wrong name is corrected in the
pack. A name that is not confirmed stays as it is.

| Result | Names |
|---|---|
| right | 60 |
| wrong | 9 |
| not confirmed | 61 |

## How they were compared

An event name is the service and the call, such as `logs:DeleteLogGroup`. The service is the first part of
`eventSource` in a CloudTrail record, and the call is its `eventName`.

- **Right:** an AWS page shows the name as CloudTrail records it: in a record, in a filter or query for
  events, as the name of an event, or in a list of the events or calls that are recorded. Such a list does
  not count for a call when AWS gives another name for its event. Where the page does not show the service,
  the page under [Services](#services) does. Letter case does not matter, because a lookup ignores it.
- **Wrong:** AWS uses another name for the event, or the service has no such call, and no AWS page shows or
  describes the name in the TTC as recorded.
- **Not confirmed:** no page shows the name. That does not mean that it is wrong.

A statement that all calls of a service are recorded does not confirm a name. Neither does an API
reference, or a sentence such as "calls to DeleteCluster generate entries in the log files", because it
does not say under which name: `PutBucketLifecycleConfiguration` is a call of S3, and CloudTrail records it
as `PutBucketLifecycle`. For three wrong names, AWS does not fully confirm the correct one either:
`cognito-idp:SignUp`, `rds:CopyDBSnapshot` and `signin:SwitchRole`. Their rows say what is missing.

First the CloudTrail page of each service was read. Then the text of about 16,900 pages of AWS guides was
searched for every name near `eventName` or "CloudTrail". Among them are the guides of most of these services,
and those of CloudTrail, CloudWatch, EventBridge, Security Hub, Audit Manager, Control Tower, Athena,
Detective and AWS Managed Services. Only some pages of the Bedrock guide were read. A web search of
`docs.aws.amazon.com` was made for some of the names that were still missing. A page can have
changed since then.

## Names

"CloudTrail records" is empty for a name that is not confirmed. For a wrong name, it holds the corrected
name that the pack has now. For three of these, that is the probable name: their rows say "Not confirmed".

| Event in the TTC | Result | CloudTrail records | Source, or what was looked for |
|---|---|---|---|
| `account:EnableRegion` | not confirmed |  | [Account Management in CloudTrail](https://docs.aws.amazon.com/accounts/latest/reference/monitoring-cloudtrail.html) says that all calls of the service are recorded, but does not show this name |
| `account:GetRegionOptStatus` | not confirmed |  | [Account Management in CloudTrail](https://docs.aws.amazon.com/accounts/latest/reference/monitoring-cloudtrail.html) says that all calls of the service are recorded, but does not show this name |
| `apigateway:CreateDeployment` | not confirmed |  | [API Gateway in CloudTrail](https://docs.aws.amazon.com/apigateway/latest/developerguide/cloudtrail.html) says that all actions of the service but two are recorded, but does not show this name |
| `apigateway:CreateResource` | not confirmed |  | [API Gateway in CloudTrail](https://docs.aws.amazon.com/apigateway/latest/developerguide/cloudtrail.html) says that all actions of the service but two are recorded, but does not show this name |
| `apigateway:CreateRestApi` | not confirmed |  | [API Gateway in CloudTrail](https://docs.aws.amazon.com/apigateway/latest/developerguide/cloudtrail.html) says that all actions of the service but two are recorded, but does not show this name |
| `apigateway:PutIntegration` | not confirmed |  | [API Gateway in CloudTrail](https://docs.aws.amazon.com/apigateway/latest/developerguide/cloudtrail.html) says that all actions of the service but two are recorded, but does not show this name |
| `bedrock:Converse` | right | `bedrock:Converse` | [Bedrock in CloudTrail](https://docs.aws.amazon.com/bedrock/latest/userguide/logging-using-cloudtrail.html) lists it among the calls that are recorded as management events |
| `bedrock:ConverseStream` | right | `bedrock:ConverseStream` | [Bedrock in CloudTrail](https://docs.aws.amazon.com/bedrock/latest/userguide/logging-using-cloudtrail.html) has a record with this `eventName` |
| `bedrock:InvokeModel` | right | `bedrock:InvokeModel` | [Bedrock in CloudTrail](https://docs.aws.amazon.com/bedrock/latest/userguide/logging-using-cloudtrail.html) has a record with this `eventName` |
| `bedrock:InvokeModelWithResponseStream` | right | `bedrock:InvokeModelWithResponseStream` | [Bedrock in CloudTrail](https://docs.aws.amazon.com/bedrock/latest/userguide/logging-using-cloudtrail.html) lists it among the calls that are recorded as management events |
| `cloudshell:CreateEnvironment` | right | `cloudshell:createEnvironment` | [CloudShell in CloudTrail](https://docs.aws.amazon.com/cloudshell/latest/userguide/logging-and-monitoring.html) lists it as an event name, with a small first letter |
| `cloudshell:CreateSession` | right | `cloudshell:createSession` | [CloudShell in CloudTrail](https://docs.aws.amazon.com/cloudshell/latest/userguide/logging-and-monitoring.html) lists it as an event name, with a small first letter |
| `cloudtrail:DeleteTrail` | right | `cloudtrail:DeleteTrail` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `cloudtrail:PutEventSelectors` | not confirmed |  | [CloudTrail, management events](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/logging-management-events-with-cloudtrail.html) names the call, but not the event |
| `cloudtrail:StopLogging` | right | `cloudtrail:StopLogging` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `cloudtrail:UpdateTrail` | right | `cloudtrail:UpdateTrail` | [CloudTrail, log file examples](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-log-file-examples.html) has a record with this `eventName` |
| `cloudwatch:DeleteLogGroup` | wrong | `logs:DeleteLogGroup` | [CloudWatch Logs in CloudTrail](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/logging_cw_api_calls_cwl.html) lists the call, and its example record of `CreateExportTask` has the source `logs.amazonaws.com` |
| `cloudwatch:DeleteLogStream` | wrong | `logs:DeleteLogStream` | [CloudWatch Logs in CloudTrail](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/logging_cw_api_calls_cwl.html) lists the call, and its example record of `CreateExportTask` has the source `logs.amazonaws.com` |
| `cloudwatch:PutRetentionPolicy` | wrong | `logs:PutRetentionPolicy` | [CloudWatch Logs in CloudTrail](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/logging_cw_api_calls_cwl.html) lists the call, and its example record of `CreateExportTask` has the source `logs.amazonaws.com` |
| `cognito-idp:GetTokensFromRefreshToken` | not confirmed |  | [Cognito in CloudTrail](https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-info-in-cloudtrail.html) says that all actions of user pools are recorded, but does not show this name |
| `cognito:ForgotPassword` | wrong | `cognito-idp:ForgotPassword` | [Cognito in CloudTrail](https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-info-in-cloudtrail.html) has a query for this source and `eventName` |
| `cognito:SignUp` | wrong | `cognito-idp:SignUp` | [Cognito, example events](https://docs.aws.amazon.com/cognito/latest/developerguide/understanding-amazon-cognito-entries.html) has records of user pools with the source `cognito-idp.amazonaws.com`. Not confirmed: that a direct call is recorded as `SignUp`. The page shows only `Signup_GET` and `Signup_POST`, of the hosted page |
| `ec2-instance-connect:SendSSHPublicKey` | right | `ec2-instance-connect:SendSSHPublicKey` | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) has a record with this `eventName` |
| `ec2:AttachVolume` | not confirmed |  | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `ec2:AuthorizeSecurityGroupEgress` | right | `ec2:AuthorizeSecurityGroupEgress` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `ec2:AuthorizeSecurityGroupIngress` | right | `ec2:AuthorizeSecurityGroupIngress` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `ec2:CreateKeyPair` | right | `ec2:CreateKeyPair` | [CloudTrail, log file examples](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-log-file-examples.html) has a record with this `eventName` |
| `ec2:CreateNetworkAcl` | right | `ec2:CreateNetworkAcl` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `ec2:CreateNetworkAclEntry` | right | `ec2:CreateNetworkAclEntry` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `ec2:CreateSecurityGroup` | right | `ec2:CreateSecurityGroup` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `ec2:CreateSnapshot` | not confirmed |  | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `ec2:DeleteNetworkAcl` | right | `ec2:DeleteNetworkAcl` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `ec2:DeleteRouteTable` | right | `ec2:DeleteRouteTable` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `ec2:DeleteSecurityGroup` | right | `ec2:DeleteSecurityGroup` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `ec2:DeleteSnapshot` | not confirmed |  | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `ec2:DeleteSubnet` | not confirmed |  | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `ec2:DeregisterImage` | not confirmed |  | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `ec2:ImportKeyPair` | not confirmed |  | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `ec2:ModifyInstanceAttribute` | not confirmed |  | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `ec2:ModifySecurityGroupRules` | not confirmed |  | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `ec2:RequestSpotFleet` | not confirmed |  | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `ec2:RunInstances` | right | `ec2:RunInstances` | [CloudTrail, events with the AWS CLI](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events-cli.html) looks up events whose name is this one |
| `ec2:StopInstances` | right | `ec2:StopInstances` | [CloudTrail, log file examples](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-log-file-examples.html) has a record with this `eventName` |
| `ec2:TerminateInstances` | right | `ec2:TerminateInstances` | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) has a record with this `eventName` |
| `ecs:CreateCluster` | right | `ecs:CreateCluster` | [ECS in CloudTrail](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/logging-using-cloudtrail.html) has a record with this `eventName` |
| `ecs:CreateService` | right | `ecs:CreateService` | [CloudTrail Processing Library](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/use-the-cloudtrail-processing-library.html) has a part of a record with this `eventName`, for a cluster and a number of tasks |
| `ecs:DeleteService` | not confirmed |  | [ECS in CloudTrail](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/logging-using-cloudtrail.html) says that all control plane operations of the service are recorded, but does not show this name |
| `ecs:RegisterTaskDefinition` | not confirmed |  | [ECS in CloudTrail](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/logging-using-cloudtrail.html) says that all control plane operations of the service are recorded, but does not show this name |
| `ecs:StartTask` | not confirmed |  | [ECS in CloudTrail](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/logging-using-cloudtrail.html) says that all control plane operations of the service are recorded, but does not show this name |
| `ecs:UpdateService` | not confirmed |  | [ECS in CloudTrail](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/logging-using-cloudtrail.html) says that all control plane operations of the service are recorded, but does not show this name |
| `eks:CreateCluster` | right | `eks:CreateCluster` | [EKS, log file entries](https://docs.aws.amazon.com/eks/latest/userguide/understanding-service-name-entries.html) has a record with this `eventName` |
| `eks:DeleteCluster` | not confirmed |  | [EKS in CloudTrail](https://docs.aws.amazon.com/eks/latest/userguide/service-name-info-in-cloudtrail.html) says that calls to it are recorded, but shows no record with this `eventName` |
| `eks:DeleteNodegroup` | not confirmed |  | [EKS in CloudTrail](https://docs.aws.amazon.com/eks/latest/userguide/service-name-info-in-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `eks:UpdateClusterConfig` | not confirmed |  | [EKS in CloudTrail](https://docs.aws.amazon.com/eks/latest/userguide/service-name-info-in-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `guardduty:DeleteDetector` | not confirmed |  | [GuardDuty in CloudTrail](https://docs.aws.amazon.com/guardduty/latest/ug/logging-using-cloudtrail.html) says that all calls of the service are recorded, but does not show this name |
| `guardduty:DeleteMembers` | not confirmed |  | [GuardDuty in CloudTrail](https://docs.aws.amazon.com/guardduty/latest/ug/logging-using-cloudtrail.html) says that all calls of the service are recorded, but does not show this name |
| `guardduty:DisableOrganizationAdminAccount` | not confirmed |  | [GuardDuty in CloudTrail](https://docs.aws.amazon.com/guardduty/latest/ug/logging-using-cloudtrail.html) says that all calls of the service are recorded, but does not show this name |
| `guardduty:UpdateDetector` | not confirmed |  | [GuardDuty in CloudTrail](https://docs.aws.amazon.com/guardduty/latest/ug/logging-using-cloudtrail.html) says that all calls of the service are recorded, but does not show this name |
| `iam:AttachRolePolicy` | right | `iam:AttachRolePolicy` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `iam:CreateAccessKey` | right | `iam:CreateAccessKey` | [Audit Manager, concepts](https://docs.aws.amazon.com/audit-manager/latest/userguide/concepts.html) gives it as an example of the name of a CloudTrail event |
| `iam:CreateLoginProfile` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `iam:CreateOpenIDConnectProvider` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `iam:CreateRole` | right | `iam:CreateRole` | [CloudTrail, log file examples](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-log-file-examples.html) has a record with this `eventName` |
| `iam:CreateSAMLProvider` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `iam:CreateUser` | right | `iam:CreateUser` | [CloudTrail, log file examples](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-log-file-examples.html) has a record with this `eventName` |
| `iam:DeleteRole` | right | `iam:DeleteRole` | [AMS Accelerate, event router](https://docs.aws.amazon.com/managedservices/latest/accelerate-guide/how-event-router-works.html) has an EventBridge rule for IAM with this `eventName` |
| `iam:DeleteSAMLProvider` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `iam:DeleteUser` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `iam:GetRole` | right | `iam:GetRole` | [EventBridge, read-only management events](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-service-event-cloudtrail-management.html) names the IAM `GetRole` events among the management events that CloudTrail delivers |
| `iam:GetUser` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `iam:ListRoles` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `iam:ListUsers` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `iam:PutRolePolicy` | right | `iam:PutRolePolicy` | [Security Hub, CloudWatch controls](https://docs.aws.amazon.com/securityhub/latest/userguide/cloudwatch-controls.html) has a filter on this `eventName` |
| `iam:UpdateAccessKey` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `iam:UpdateAssumeRolePolicy` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `iam:UpdateLoginProfile` | not confirmed |  | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) says that all actions of the service are recorded, but does not show this name |
| `identitystore:ListUsers` | right | `identitystore:ListUsers` | [Identity Center in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html) lists it among the events with the source `identitystore.amazonaws.com` |
| `lambda:Invoke` | right | `lambda:Invoke` | [Lambda in CloudTrail](https://docs.aws.amazon.com/lambda/latest/dg/logging-using-cloudtrail.html) lists it as the call that is recorded as a data event |
| `organizations:CreateAccount` | right | `organizations:CreateAccount` | [Organizations in CloudTrail](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_cloudtrail-integration.html) has a record with this `eventName` |
| `organizations:InviteAccountToOrganization` | right | `organizations:InviteAccountToOrganization` | [Organizations in CloudTrail](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_cloudtrail-integration.html) has a record with this `eventName` |
| `organizations:LeaveOrganization` | not confirmed |  | [Organizations in CloudTrail](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_cloudtrail-integration.html) says that an account that leaves is recorded in the trail of that account, but not under which name. [Organizations API, LeaveOrganization](https://docs.aws.amazon.com/organizations/latest/APIReference/API_LeaveOrganization.html) says that the management account gets the event `AccountDepartedOrganization`, and does not name the event in the account that leaves |
| `rds:CopySnapshot` | wrong | `rds:CopyDBSnapshot` | [RDS API, actions](https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_Operations.html) has no `CopySnapshot`, and [RDS API, CopyDBSnapshot](https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_CopyDBSnapshot.html) is the call that copies a snapshot. Not confirmed: no page read shows it in a CloudTrail record |
| `rds:DeleteDBCluster` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `rds:DeleteDBClusterSnapshot` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `rds:DeleteDBInstance` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `rds:DeleteDBParameterGroup` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `rds:DeleteDBSnapshot` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `rds:DescribeDBClusters` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `rds:DescribeDBClusterSnapshots` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `rds:DescribeDBInstances` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `rds:DescribeDBSnapshots` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `rds:ModifyDBCluster` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `rds:ModifyDBInstance` | not confirmed |  | [RDS in CloudTrail](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/logging-using-cloudtrail.html) says that all actions of the service are recorded, but does not show this name |
| `route53:ChangeResourceRecordSets` | right | `route53:ChangeResourceRecordSets` | [Route 53 in CloudTrail](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/logging-using-cloudtrail.html) has a record with this `eventName` |
| `route53:CreateHostedZone` | not confirmed |  | [Route 53 in CloudTrail](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/logging-using-cloudtrail.html) says that calls to it are recorded, but shows no record with this `eventName` |
| `route53domains:RegisterDomain` | not confirmed |  | [Route 53 in CloudTrail](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/logging-using-cloudtrail.html) says that calls to it are recorded, and that names of domain registration actions start with a small letter in CloudTrail, but shows no record with this `eventName` |
| `route53domains:TransferDomainToAnotherAwsAccount` | not confirmed |  | [Route 53 in CloudTrail](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/logging-using-cloudtrail.html) says that names of domain registration actions start with a small letter in CloudTrail, but does not name this call |
| `s3:CopyObject` | right | `s3:CopyObject` | [S3 in CloudTrail](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html) lists it among the calls that are recorded as data events |
| `s3:DeleteBucket` | right | `s3:DeleteBucket` | [S3 in CloudTrail](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html) lists it among the event names of bucket-level actions |
| `s3:DeleteObject` | right | `s3:DeleteObject` | [S3 in CloudTrail](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html) lists it among the calls that are recorded as data events |
| `s3:DeleteObjects` | right | `s3:DeleteObjects` | [S3 in CloudTrail](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html) lists it among the calls that are recorded as data events |
| `s3:GetObject` | right | `s3:GetObject` | [S3 in CloudTrail](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html) lists it among the calls that are recorded as data events |
| `s3:ListBuckets` | right | `s3:ListBuckets` | [S3 in CloudTrail](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html) lists it among the event names of bucket-level actions |
| `s3:ListObjects` | right | `s3:ListObjects` | [S3 in CloudTrail](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html) lists it among the calls that are recorded as data events |
| `s3:PutBucketLifecycleConfiguration` | wrong | `s3:PutBucketLifecycle` | [S3 in CloudTrail](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html): "PutBucketLifecycleConfiguration is PutBucketLifecycle" |
| `s3:PutBucketVersioning` | right | `s3:PutBucketVersioning` | [S3 in CloudTrail](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html) lists it among the event names of bucket-level actions |
| `servicequotas:RequestServiceQuotaIncrease` | right | `servicequotas:RequestServiceQuotaIncrease` | [Service Quotas in CloudTrail](https://docs.aws.amazon.com/servicequotas/latest/userguide/logging-using-cloudtrail.html) has a record with this `eventName` |
| `ses:SendEmail` | right | `ses:SendEmail` | [SES in CloudTrail](https://docs.aws.amazon.com/ses/latest/dg/logging-using-cloudtrail.html) lists it among the calls that are recorded as data events |
| `ses:SendRawEmail` | right | `ses:SendRawEmail` | [SES in CloudTrail](https://docs.aws.amazon.com/ses/latest/dg/logging-using-cloudtrail.html) lists it among the calls that are recorded as data events |
| `signin:ConsoleLogin` | right | `signin:ConsoleLogin` | [CloudTrail, console sign-in events](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-event-reference-aws-console-sign-in-events.html) has a record with this `eventName` |
| `signin:SwitchRole` | not confirmed |  | [CloudTrail, record contents](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-event-reference-record-contents.html) uses the word `SwitchRole` for a kind of sign-in to the console, but does not show it as an `eventName` |
| `sns:Publish` | right | `sns:Publish` | [SNS in CloudTrail](https://docs.aws.amazon.com/sns/latest/dg/logging-using-cloudtrail.html) has a record with this `eventName` |
| `ssm:SendCommand` | not confirmed |  | [Systems Manager in CloudTrail](https://docs.aws.amazon.com/systems-manager/latest/userguide/monitoring-cloudtrail-logs.html) says that calls to it are recorded, but shows no record with this `eventName` |
| `ssm:StartSession` | right | `ssm:StartSession` | [AMS Accelerate, change record](https://docs.aws.amazon.com/managedservices/latest/accelerate-guide/acc-change-record.html) has a query for Session Manager sessions with this `eventname` |
| `sso-directory:AddMemberToGroup` | not confirmed |  | [Identity Center in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html) says that the console can record events with the source `sso-directory.amazonaws.com`, but does not list them. It lists `CreateGroupMembership` of the public API under `identitystore.amazonaws.com` |
| `sso-directory:CreateGroup` | not confirmed |  | [Identity Center in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html) says that the console can record events with the source `sso-directory.amazonaws.com`, but does not list them. It lists `CreateGroup` of the public API under `identitystore.amazonaws.com`. [Identity Center, SCIM in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/scim-logging-using-cloudtrail.html) has a record with this `eventName` from another source, `identitystore-scim.amazonaws.com` |
| `sso-directory:CreatePermissionSet` | wrong | `sso:CreatePermissionSet` | [Identity Center in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html) lists it among the events with the source `sso.amazonaws.com`. It names `sso-directory.amazonaws.com` only for console operations of the Identity Store, which holds users and groups, and this call is not one of the Identity Store |
| `sso-directory:CreateUser` | not confirmed |  | [Identity Center in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html) says that the console can record events with the source `sso-directory.amazonaws.com`, but does not list them. It lists `CreateUser` of the public API under `identitystore.amazonaws.com`. [Identity Center, SCIM in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/scim-logging-using-cloudtrail.html) has a record with this `eventName` from another source, `identitystore-scim.amazonaws.com` |
| `sso:AttachManagedPolicyToPermissionSet` | right | `sso:AttachManagedPolicyToPermissionSet` | [Identity Center in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html) lists it among the events with the source `sso.amazonaws.com` |
| `sso:CreateAccountAssignment` | right | `sso:CreateAccountAssignment` | [Identity Center in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html) lists it among the events with the source `sso.amazonaws.com` |
| `sso:CreateInstance` | right | `sso:CreateInstance` | [Identity Center in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html) lists it among the events with the source `sso.amazonaws.com` |
| `sso:Federate` | right | `sso:Federate` | [Identity Center in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html) lists it among the events with the source `sso.amazonaws.com` |
| `sso:StartSSO` | not confirmed |  | [Identity Center in CloudTrail](https://docs.aws.amazon.com/singlesignon/latest/userguide/sso-info-in-cloudtrail.html) lists the events with the source `sso.amazonaws.com` of the public API without this one, and says that the console can record others |
| `sts:AssumeRole` | right | `sts:AssumeRole` | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) has a record with this `eventName` |
| `sts:AssumeRoleWithSAML` | right | `sts:AssumeRoleWithSAML` | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) has a record with this `eventName` |
| `sts:AssumeRoleWithWebIdentity` | right | `sts:AssumeRoleWithWebIdentity` | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) has a record with this `eventName` |
| `sts:GetFederationToken` | right | `sts:GetFederationToken` | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) lists it in a table of how CloudTrail records each call that gives temporary credentials |
| `sts:GetSessionToken` | right | `sts:GetSessionToken` | [IAM and STS in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html) lists it in a table of how CloudTrail records each call that gives temporary credentials |
| `sts:SwitchRole` | wrong | `signin:SwitchRole` | [STS API, actions](https://docs.aws.amazon.com/STS/latest/APIReference/API_Operations.html) has no such call, so the service is wrong. `signin:SwitchRole` is the probable name: the TTC itself uses it for `T1538`, and [CloudTrail, record contents](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-event-reference-record-contents.html) counts `SwitchRole` as a kind of sign-in to the console. Not confirmed: no page read shows it as an `eventName` |
| `support:ResolveCase` | not confirmed |  | [Support in CloudTrail](https://docs.aws.amazon.com/awssupport/latest/user/logging-using-cloudtrail.html) says that calls to it are recorded, but shows no record with this `eventName` |

## Services

Each service in the pack, with a page that shows its `eventSource`:

| Service | `eventSource` | Source |
|---|---|---|
| `account` | `account.amazonaws.com` | [EventBridge, `account`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-account.html) |
| `apigateway` | `apigateway.amazonaws.com` | [EventBridge, `apigateway`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-apigateway.html) |
| `bedrock` | `bedrock.amazonaws.com` | [EventBridge, `bedrock`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-bedrock.html) |
| `cloudshell` | `cloudshell.amazonaws.com` | [EventBridge, `cloudshell`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-cloudshell.html) |
| `cloudtrail` | `cloudtrail.amazonaws.com` | [EventBridge, `cloudtrail`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-cloudtrail.html) |
| `cognito-idp` | `cognito-idp.amazonaws.com` | [EventBridge, `cognito-idp`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-cognito-idp.html) |
| `ec2` | `ec2.amazonaws.com` | [EventBridge, `ec2`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-ec2.html) |
| `ec2-instance-connect` | `ec2-instance-connect.amazonaws.com` | [EC2 in CloudTrail](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitor-with-cloudtrail.html) |
| `ecs` | `ecs.amazonaws.com` | [EventBridge, `ecs`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-ecs.html) |
| `eks` | `eks.amazonaws.com` | [EventBridge, `eks`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-eks.html) |
| `guardduty` | `guardduty.amazonaws.com` | [EventBridge, `guardduty`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-guardduty.html) |
| `iam` | `iam.amazonaws.com` | [EventBridge, `iam`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-iam.html) |
| `identitystore` | `identitystore.amazonaws.com` | [EventBridge, `identitystore`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-identitystore.html) |
| `lambda` | `lambda.amazonaws.com` | [Lambda in CloudTrail](https://docs.aws.amazon.com/lambda/latest/dg/logging-using-cloudtrail.html) |
| `logs` | `logs.amazonaws.com` | [EventBridge, `logs`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-logs.html) |
| `organizations` | `organizations.amazonaws.com` | [EventBridge, `organizations`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-organizations.html) |
| `rds` | `rds.amazonaws.com` | [EventBridge, `rds`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-rds.html) |
| `route53` | `route53.amazonaws.com` | [EventBridge, `route53`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-route53.html) |
| `route53domains` | `route53domains.amazonaws.com` | [EventBridge, `route53domains`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-route53domains.html) |
| `s3` | `s3.amazonaws.com` | [EventBridge, `s3`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-s3.html) |
| `servicequotas` | `servicequotas.amazonaws.com` | [EventBridge, `servicequotas`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-servicequotas.html) |
| `ses` | `ses.amazonaws.com` | [EventBridge, `ses`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-ses.html) |
| `signin` | `signin.amazonaws.com` | [EventBridge, `signin`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-signin.html) |
| `sns` | `sns.amazonaws.com` | [EventBridge, `sns`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-sns.html) |
| `ssm` | `ssm.amazonaws.com` | [EventBridge, `ssm`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-ssm.html) |
| `sso` | `sso.amazonaws.com` | [EventBridge, `sso`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-sso.html) |
| `sso-directory` | `sso-directory.amazonaws.com` | [EventBridge, `sso-directory`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-sso-directory.html) |
| `sts` | `sts.amazonaws.com` | [EventBridge, `sts`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-sts.html) |
| `support` | `support.amazonaws.com` | [EventBridge, `support`](https://docs.aws.amazon.com/eventbridge/latest/ref/events-ref-support.html) |
