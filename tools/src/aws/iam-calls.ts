/**
 * The IAM calls that change a user or a role, with the activity of each. They are the two
 * lists in docs/ocsf-aws-mapping.md, and a test compares them.
 *
 * The numbers are from events/iam/user_management.json and role_management.json of the OCSF
 * source at 2d20903.
 */

import type { RoleManagement, UserManagement } from "../ocsf/types.js";

export type UserActivity = Pick<UserManagement, "activity_id" | "type_uid">;
export type RoleActivity = Pick<RoleManagement, "activity_id" | "type_uid">;

const user = {
  create: { activity_id: 1, type_uid: 300701 },
  update: { activity_id: 2, type_uid: 300702 },
  delete: { activity_id: 3, type_uid: 300703 },
  passwordChange: { activity_id: 8, type_uid: 300708 },
  passwordReset: { activity_id: 9, type_uid: 300709 },
  attachPolicies: { activity_id: 10, type_uid: 300710 },
  detachPolicies: { activity_id: 11, type_uid: 300711 },
  enableMfa: { activity_id: 12, type_uid: 300712 },
  disableMfa: { activity_id: 13, type_uid: 300713 },
  addCredentials: { activity_id: 18, type_uid: 300718 },
  removeCredentials: { activity_id: 19, type_uid: 300719 },
} satisfies Record<string, UserActivity>;

const role = {
  create: { activity_id: 1, type_uid: 300801 },
  update: { activity_id: 2, type_uid: 300802 },
  delete: { activity_id: 3, type_uid: 300803 },
  attachPolicies: { activity_id: 8, type_uid: 300808 },
  detachPolicies: { activity_id: 9, type_uid: 300809 },
} satisfies Record<string, RoleActivity>;

export const USER_CALLS = new Map<string, UserActivity>([
  ["CreateUser", user.create],
  ["UpdateUser", user.update],
  ["TagUser", user.update],
  ["UntagUser", user.update],
  ["DeleteUser", user.delete],
  ["ChangePassword", user.passwordChange],
  ["UpdateLoginProfile", user.passwordReset],
  ["CreateLoginProfile", user.update],
  ["DeleteLoginProfile", user.update],
  ["CreateAccessKey", user.addCredentials],
  ["DeleteAccessKey", user.removeCredentials],
  ["UpdateAccessKey", user.update],
  ["CreateServiceSpecificCredential", user.addCredentials],
  ["UploadSigningCertificate", user.addCredentials],
  ["UploadSSHPublicKey", user.addCredentials],
  ["DeleteServiceSpecificCredential", user.removeCredentials],
  ["DeleteSigningCertificate", user.removeCredentials],
  ["DeleteSSHPublicKey", user.removeCredentials],
  ["UpdateServiceSpecificCredential", user.update],
  ["ResetServiceSpecificCredential", user.update],
  ["UpdateSigningCertificate", user.update],
  ["UpdateSSHPublicKey", user.update],
  ["EnableMFADevice", user.enableMfa],
  ["DeactivateMFADevice", user.disableMfa],
  ["ResyncMFADevice", user.update],
  ["AttachUserPolicy", user.attachPolicies],
  ["PutUserPolicy", user.attachPolicies],
  ["DetachUserPolicy", user.detachPolicies],
  ["DeleteUserPolicy", user.detachPolicies],
  ["PutUserPermissionsBoundary", user.update],
  ["DeleteUserPermissionsBoundary", user.update],
  ["AddUserToGroup", user.update],
  ["RemoveUserFromGroup", user.update],
]);

export const ROLE_CALLS = new Map<string, RoleActivity>([
  ["CreateRole", role.create],
  ["CreateServiceLinkedRole", role.create],
  ["UpdateRole", role.update],
  ["UpdateRoleDescription", role.update],
  ["TagRole", role.update],
  ["UntagRole", role.update],
  ["DeleteRole", role.delete],
  ["DeleteServiceLinkedRole", role.delete],
  ["UpdateAssumeRolePolicy", role.update],
  ["AttachRolePolicy", role.attachPolicies],
  ["PutRolePolicy", role.attachPolicies],
  ["DetachRolePolicy", role.detachPolicies],
  ["DeleteRolePolicy", role.detachPolicies],
  ["PutRolePermissionsBoundary", role.update],
  ["DeleteRolePermissionsBoundary", role.update],
]);

/** The user calls that act on the caller when they name no user, as AWS documents them. */
export const ACTS_ON_CALLER = new Set([
  "ChangePassword",
  "CreateAccessKey",
  "UpdateAccessKey",
  "DeleteAccessKey",
  "CreateLoginProfile",
  "DeleteLoginProfile",
  "DeactivateMFADevice",
  "UploadSigningCertificate",
  "UpdateSigningCertificate",
  "DeleteSigningCertificate",
  "UpdateServiceSpecificCredential",
  "ResetServiceSpecificCredential",
  "DeleteServiceSpecificCredential",
]);
