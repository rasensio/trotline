import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  ApiActivity,
  Authentication,
  DatastoreActivity,
  DetectionFinding,
  DnsActivity,
  NetworkActivity,
  RoleManagement,
  UserManagement,
} from "../ocsf/types.js";
import { OCSF_VERSION } from "../ocsf/version.js";
import type { OcsfSchema } from "./ocsf/build-schema.js";
import * as examples from "./ocsf/examples.js";
import { generateTypes } from "./ocsf/generate-types.js";

const SRC = fileURLToPath(new URL("..", import.meta.url));
const SCHEMA = fileURLToPath(new URL("../../../third_party/ocsf/schema.json", import.meta.url));

const schema = JSON.parse(readFileSync(SCHEMA, "utf8")) as OcsfSchema;
const types = readFileSync(join(SRC, "ocsf/types.ts"), "utf8");

describe("OCSF version (20261227-ocsf-types-and-validation/AC-2)", () => {
  it("is written in one file under tools/src", () => {
    const files = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".ts"));
    const naming = files.filter((file) => readFileSync(join(SRC, file), "utf8").includes(OCSF_VERSION));
    expect(naming).toEqual([join("ocsf", "version.ts")]);
  });

  it("is the version of the schema copy", () => {
    expect(schema.version).toBe(OCSF_VERSION);
  });

  it("is the only version an event accepts", () => {
    // @ts-expect-error another version is refused
    const version: typeof examples.apiActivity.metadata.version = "1.0.0";
    expect(version).not.toBe(OCSF_VERSION);
  });
});

describe("OCSF event types", () => {
  it("are what the schema copy generates, without edits by hand (20261227-ocsf-types-and-validation/AC-1)", () => {
    expect(types).toBe(generateTypes(schema));
  });

  it("do not use the deprecated classes (20261227-ocsf-types-and-validation/AC-3)", () => {
    expect(types).toContain("class_uid: 3007;");
    expect(types).not.toMatch(/\b300[15]\b|AccountChange|UserAccess\b/);
  });

  // The build compiles this file. When a type stops requiring the field, the marker above
  // the assignment is unused, and that is a build error.
  it("fail the build when a required field is missing (20261227-ocsf-types-and-validation/AC-1)", () => {
    const { api, ...withoutApi } = examples.apiActivity;
    // @ts-expect-error api is required
    const apiActivity: ApiActivity = withoutApi;

    const { user, ...withoutUser } = examples.authentication;
    // @ts-expect-error user is required
    const authentication: Authentication = withoutUser;

    const { user: target, ...withoutTarget } = examples.userManagement;
    // @ts-expect-error user is required
    const userManagement: UserManagement = withoutTarget;

    const { iam_role, ...withoutRole } = examples.roleManagement;
    // @ts-expect-error iam_role is required
    const roleManagement: RoleManagement = withoutRole;

    const { finding_info, ...withoutFinding } = examples.detectionFinding;
    // @ts-expect-error finding_info is required
    const detectionFinding: DetectionFinding = withoutFinding;

    const { time, ...withoutTime } = examples.dnsActivity;
    // @ts-expect-error time is required
    const dnsActivity: DnsActivity = withoutTime;

    const { metadata, ...withoutMetadata } = examples.networkActivity;
    // @ts-expect-error metadata is required
    const networkActivity: NetworkActivity = withoutMetadata;

    const { src_endpoint, ...withoutSource } = examples.datastoreActivity;
    // @ts-expect-error src_endpoint is required
    const datastoreActivity: DatastoreActivity = withoutSource;

    const events = [
      apiActivity, authentication, userManagement, roleManagement,
      detectionFinding, dnsActivity, networkActivity, datastoreActivity,
    ];
    expect(new Set(events.map((event) => event.class_uid)).size).toBe(8);
  });

  it("require every field the class requires outside a profile (20261227-ocsf-types-and-validation/AC-1)", () => {
    for (const [uid, { attributes }] of Object.entries(schema.classes)) {
      const required = Object.keys(attributes).filter(
        (name) => attributes[name].requirement === "required" && !attributes[name].profile,
      );
      const body = types.split("export interface ").find((part) => part.includes(`  class_uid: ${uid};`))!;
      expect([...body.matchAll(/^  (\w+):/gm)].map((match) => match[1]), uid).toEqual(required);
    }
  });
});
