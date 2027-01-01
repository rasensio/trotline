/**
 * The wrong names of the TTC, and the names that the pack has instead. Written by hand, from
 * catalog/aws-event-names.md, which says for three of the new names that AWS does not fully confirm them.
 */
export const CORRECTED: Record<string, string> = {
  "cloudwatch:DeleteLogGroup": "logs:DeleteLogGroup",
  "cloudwatch:DeleteLogStream": "logs:DeleteLogStream",
  "cloudwatch:PutRetentionPolicy": "logs:PutRetentionPolicy",
  "cognito:ForgotPassword": "cognito-idp:ForgotPassword",
  "cognito:SignUp": "cognito-idp:SignUp",
  "rds:CopySnapshot": "rds:CopyDBSnapshot",
  "s3:PutBucketLifecycleConfiguration": "s3:PutBucketLifecycle",
  "sso-directory:CreatePermissionSet": "sso:CreatePermissionSet",
  "sts:SwitchRole": "signin:SwitchRole",
};

/** An event of the TTC under the name that the pack has for it. */
export const correctedName = (event: string): string => CORRECTED[event] ?? event;
