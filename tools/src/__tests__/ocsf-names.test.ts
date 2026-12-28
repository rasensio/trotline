import { describe, expect, it } from "vitest";
import type { OcsfEvent } from "../ocsf/types.js";
import { apiActivity, authentication, datastoreActivity, userManagement } from "./ocsf/examples.js";
import { NO_NAME, namesIn } from "./ocsf/names.js";
import { storedSchema } from "./ocsf/validate.js";

/** An event that the types would refuse, as a faulty converter could make it. */
const faulty = (event: OcsfEvent, fields: object) => ({ ...event, ...fields }) as OcsfEvent;

describe("the names of the numbers in an event", () => {
  it("lists every number with a list of allowed values, except the category and the type", () => {
    expect(namesIn(authentication)).toEqual({
      class_uid: "Authentication",
      activity_id: "Logon",
      severity_id: "Unknown",
      status_id: "Failure",
    });
  });

  it("follows lists and nested objects", () => {
    const event = faulty(authentication, {
      auth_factors: [{ factor_type_id: 7 }, { factor_type_id: 1 }],
      user: { name: "alex", type_id: 2, account: { type_id: 10 } },
    });
    expect(namesIn(event)).toMatchObject({
      "auth_factors[0].factor_type_id": "OTP",
      "auth_factors[1].factor_type_id": "SMS",
      "user.type_id": "Admin",
      "user.account.type_id": "AWS Account",
    });
  });

  it("looks a number up in the class of the event", () => {
    expect(namesIn({ ...apiActivity, activity_id: 2 }).activity_id).toBe("Read");
    expect(namesIn({ ...datastoreActivity, activity_id: 2 }).activity_id).toBe("Update");
  });

  it("tells a lock from an unlock, which are both valid (20261228-ocsf-value-names/AC-7)", () => {
    expect(namesIn({ ...userManagement, activity_id: 6 }).activity_id).toBe("Lock");
    expect(namesIn({ ...userManagement, activity_id: 7 }).activity_id).toBe("Unlock");
  });

  it("skips a field that the schema does not know", () => {
    expect(namesIn(faulty(authentication, { novel_id: 1, constructor: 1 }))).toEqual(namesIn(authentication));
  });

  it("says so when the copy has no name for a number (20261228-ocsf-value-names/AC-8)", () => {
    const schema = structuredClone(storedSchema());
    delete schema.classes[3002].attributes.activity_id.names!["1"];
    expect(namesIn(authentication, schema).activity_id).toBe(NO_NAME);
    expect(namesIn(faulty(authentication, { activity_id: 1234 })).activity_id).toBe(NO_NAME);

    delete schema.classes[3002].attributes.status_id.names;
    expect(namesIn(authentication, schema).status_id).toBe(NO_NAME);
  });

  it.each([1, "constructor", undefined])("says so when the class is %s (20261228-ocsf-value-names/AC-8)", (class_uid) => {
    expect(namesIn(faulty(authentication, { class_uid }))).toEqual({ class_uid: NO_NAME });
  });

  it("uses a text that is no official name", () => {
    const { classes, objects } = storedSchema();
    const names = [...Object.values(classes), ...Object.values(objects)].flatMap(({ attributes }) =>
      Object.values(attributes).flatMap((attribute) => Object.values(attribute.names ?? {})),
    );
    expect(names).toContain("Logon");
    expect(names).not.toContain(NO_NAME);
  });
});
