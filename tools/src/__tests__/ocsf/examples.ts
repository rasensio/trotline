/**
 * One valid event of each class. All names, accounts and addresses are made up or come
 * from the ranges reserved for documentation.
 */

import type {
  ApiActivity,
  Authentication,
  DatastoreActivity,
  DetectionFinding,
  DnsActivity,
  Metadata,
  NetworkActivity,
  RoleManagement,
  UserManagement,
} from "../../ocsf/types.js";
import { OCSF_VERSION } from "../../ocsf/version.js";

const TIME = Date.parse("2026-01-15T10:00:00Z");

const metadata = (...profiles: string[]): Metadata => ({
  version: OCSF_VERSION,
  product: { name: "Example Log", vendor_name: "Example Vendor" },
  profiles,
});

const cloud = { provider: "Example Cloud", region: "example-region-1", account: { uid: "111122223333" } };

export const apiActivity: ApiActivity = {
  class_uid: 6003,
  category_uid: 6,
  activity_id: 1,
  type_uid: 600301,
  time: TIME,
  severity_id: 1,
  metadata: metadata("cloud"),
  cloud,
  api: { operation: "CreateServer", service: { name: "servers.example.com" } },
  actor: { user: { uid: "user/alex", credential_uid: "EXAMPLE-KEY-1" } },
  src_endpoint: { ip: "192.0.2.10" },
  http_request: { user_agent: "example-cli/1.0" },
  resources: [{ name: "server-1", type: "server" }],
  status_id: 1,
  unmapped: { anything: [null, { goes: true }] },
};

export const authentication: Authentication = {
  class_uid: 3002,
  category_uid: 3,
  activity_id: 1,
  type_uid: 300201,
  time: TIME,
  severity_id: 0,
  metadata: metadata("cloud", "datetime"),
  time_dt: "2026-01-15T10:00:00Z",
  cloud,
  user: { name: "alex" },
  service: { name: "signin.example.com" },
  src_endpoint: { ip: "2001:db8::10" },
  is_mfa: false,
  status_id: 2,
  status_detail: "Failed authentication",
};

export const userManagement: UserManagement = {
  class_uid: 3007,
  category_uid: 3,
  activity_id: 1,
  type_uid: 300701,
  time: TIME,
  severity_id: 0,
  metadata: metadata("cloud"),
  cloud,
  api: { operation: "CreateUser" },
  actor: { user: { uid: "user/alex" } },
  user: { name: "new-user" },
  src_endpoint: { ip: "192.0.2.10" },
};

export const roleManagement: RoleManagement = {
  class_uid: 3008,
  category_uid: 3,
  activity_id: 3,
  type_uid: 300803,
  time: TIME,
  severity_id: 0,
  metadata: metadata("cloud"),
  cloud,
  api: { operation: "DeleteRole" },
  actor: { user: { uid: "user/alex" } },
  iam_role: { name: "example-role" },
};

export const detectionFinding: DetectionFinding = {
  class_uid: 2004,
  category_uid: 2,
  activity_id: 1,
  type_uid: 200401,
  time: TIME,
  severity_id: 4,
  metadata: metadata("cloud"),
  cloud,
  finding_info: { uid: "finding-1", title: "Unusual sign-in", types: ["UnusualSignIn"], created_time: TIME },
  resources: [{ name: "server-1", type: "server" }],
  is_alert: true,
};

export const dnsActivity: DnsActivity = {
  class_uid: 4003,
  category_uid: 4,
  activity_id: 6,
  type_uid: 400306,
  time: TIME,
  severity_id: 0,
  metadata: metadata("cloud"),
  cloud,
  query: { hostname: "www.example.com", type: "A" },
  rcode_id: 0,
  rcode: "NoError",
  src_endpoint: { ip: "192.0.2.10", instance_uid: "server-1" },
};

export const networkActivity: NetworkActivity = {
  class_uid: 4001,
  category_uid: 4,
  activity_id: 6,
  type_uid: 400106,
  time: TIME,
  severity_id: 0,
  metadata: metadata("cloud", "host", "security_control"),
  cloud,
  device: { type_id: 0, interface_uid: "interface-1" },
  action_id: 1,
  src_endpoint: { ip: "192.0.2.10", port: 40000 },
  dst_endpoint: { ip: "198.51.100.20", port: 443 },
  connection_info: { direction_id: 0, protocol_num: 6 },
  traffic: { packets: 5, bytes: 300 },
};

export const datastoreActivity: DatastoreActivity = {
  class_uid: 6005,
  category_uid: 6,
  activity_id: 1,
  type_uid: 600501,
  time: TIME,
  severity_id: 0,
  metadata: metadata("cloud"),
  cloud,
  actor: { user: { uid: "user/alex" } },
  api: { operation: "GetObject" },
  src_endpoint: { ip: "192.0.2.10" },
  databucket: { name: "example-bucket", type_id: 99, file: { name: "report.csv", path: "2026/report.csv", type_id: 1 } },
  http_response: { code: 200, length: 1024 },
};

export const examples = [
  apiActivity,
  authentication,
  userManagement,
  roleManagement,
  detectionFinding,
  dnsActivity,
  networkActivity,
  datastoreActivity,
];
