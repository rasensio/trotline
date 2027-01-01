/**
 * The event types of the Okta System Log that are converted, with the OCSF class and activity of
 * each. docs/ocsf-okta-mapping.md has the same table, and a test compares them.
 *
 * The names are from https://developer.okta.com/docs/okta-event-types.csv, read on 2027-01-01.
 * The numbers are from the OCSF source at 2d20903.
 */

import type { ApiActivity, AuthFactor, Authentication, RoleManagement, UserManagement } from "../ocsf/types.js";

type KindOf<E extends Authentication | UserManagement | RoleManagement | ApiActivity> = Pick<E, "class_uid" | "activity_id" | "activity_name" | "type_uid">;

/** `factor` is the factor that the event type itself names. */
export type SignInKind = KindOf<Authentication> & { factor?: AuthFactor["factor_type_id"] };
export type UserKind = KindOf<UserManagement>;
export type RoleKind = KindOf<RoleManagement>;
export type ApiKind = KindOf<ApiActivity>;
export type Kind = SignInKind | UserKind | RoleKind | ApiKind;

/** A step that is no new session is never a Logon, which would count one sign-in several times. */
const signIn = {
  logon: { class_uid: 3002, activity_id: 1, type_uid: 300201 },
  logoff: { class_uid: 3002, activity_id: 2, type_uid: 300202 },
} satisfies Record<string, SignInKind>;
const otherSignIn = (activity_name: string): SignInKind => ({ class_uid: 3002, activity_id: 99, activity_name, type_uid: 300299 });

const user = {
  create: { class_uid: 3007, activity_id: 1, type_uid: 300701 },
  update: { class_uid: 3007, activity_id: 2, type_uid: 300702 },
  delete: { class_uid: 3007, activity_id: 3, type_uid: 300703 },
  enable: { class_uid: 3007, activity_id: 4, type_uid: 300704 },
  disable: { class_uid: 3007, activity_id: 5, type_uid: 300705 },
  lock: { class_uid: 3007, activity_id: 6, type_uid: 300706 },
  unlock: { class_uid: 3007, activity_id: 7, type_uid: 300707 },
  passwordChange: { class_uid: 3007, activity_id: 8, type_uid: 300708 },
  passwordReset: { class_uid: 3007, activity_id: 9, type_uid: 300709 },
  enableMfa: { class_uid: 3007, activity_id: 12, type_uid: 300712 },
  disableMfa: { class_uid: 3007, activity_id: 13, type_uid: 300713 },
  assignPrivileges: { class_uid: 3007, activity_id: 14, type_uid: 300714 },
  removePrivileges: { class_uid: 3007, activity_id: 15, type_uid: 300715 },
  addCredentials: { class_uid: 3007, activity_id: 18, type_uid: 300718 },
  removeCredentials: { class_uid: 3007, activity_id: 19, type_uid: 300719 },
} satisfies Record<string, UserKind>;

const role = {
  create: { class_uid: 3008, activity_id: 1, type_uid: 300801 },
  update: { class_uid: 3008, activity_id: 2, type_uid: 300802 },
  delete: { class_uid: 3008, activity_id: 3, type_uid: 300803 },
} satisfies Record<string, RoleKind>;
const otherRole = (activity_name: string): RoleKind => ({ class_uid: 3008, activity_id: 99, activity_name, type_uid: 300899 });

const app = {
  create: { class_uid: 6003, activity_id: 1, type_uid: 600301 },
  update: { class_uid: 6003, activity_id: 3, type_uid: 600303 },
  deactivate: { class_uid: 6003, activity_id: 99, activity_name: "Deactivate", type_uid: 600399 },
} satisfies Record<string, ApiKind>;

const PUSH_NOTIFICATION = 5;

export const EVENT_TYPES: ReadonlyMap<string, Kind> = new Map<string, Kind>([
  ["user.session.start", signIn.logon],
  ["user.session.end", signIn.logoff],
  ["user.session.access_admin_app", otherSignIn("Admin app access")],
  ["user.authentication.auth", otherSignIn("User authentication")],
  ["user.authentication.sso", signIn.logon],

  // Okta writes it for a first factor too.
  ["user.authentication.auth_via_mfa", otherSignIn("Factor verification")],
  ["user.mfa.okta_verify.deny_push", { ...otherSignIn("Push rejected"), factor: PUSH_NOTIFICATION }],
  ["user.mfa.attempt_bypass", otherSignIn("Factor bypass attempt")],
  ["user.mfa.factor.activate", user.enableMfa],
  ["user.mfa.factor.update", user.update],
  ["user.mfa.factor.deactivate", user.disableMfa],
  ["user.mfa.factor.reset_all", user.disableMfa],

  ["user.lifecycle.create", user.create],
  ["user.lifecycle.activate", user.enable],
  ["user.lifecycle.deactivate", user.disable],
  ["user.lifecycle.suspend", user.disable],
  ["user.lifecycle.unsuspend", user.enable],
  ["user.lifecycle.delete.initiated", { class_uid: 3007, activity_id: 99, activity_name: "Deletion started", type_uid: 300799 }],
  ["user.lifecycle.delete.completed", user.delete],
  ["user.account.lock", user.lock],
  ["user.account.unlock", user.unlock],
  ["user.account.unlock_by_admin", user.unlock],
  ["user.account.update_profile", user.update],
  ["group.user_membership.add", user.update],
  ["group.user_membership.remove", user.update],

  ["user.account.reset_password", user.passwordReset],
  ["user.account.update_password", user.passwordChange],
  ["system.api_token.create", user.addCredentials],
  ["system.api_token.revoke", user.removeCredentials],

  ["user.account.privilege.grant", user.assignPrivileges],
  ["user.account.privilege.revoke", user.removePrivileges],
  ["group.privilege.grant", otherRole("Privileges granted to a group")],
  ["group.privilege.revoke", otherRole("Privileges revoked from a group")],
  ["iam.role.create", role.create],
  ["iam.role.update", role.update],
  ["iam.role.delete", role.delete],
  ["iam.resourceset.bindings.add", otherRole("Role assigned")],
  ["iam.resourceset.bindings.delete", otherRole("Role assignment removed")],

  ["application.lifecycle.create", app.create],
  ["application.lifecycle.update", app.update],
  ["application.lifecycle.deactivate", app.deactivate],
  ["application.user_membership.add", user.update],
  ["application.user_membership.remove", user.update],
  ["app.oauth2.client.lifecycle.create", app.create],
]);
